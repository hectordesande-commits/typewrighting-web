/* =========================================================
   PANEL DEL PROFESOR (/mis-clases)
   Direcciones: #<id de clase>/tareas · /alumnos · /actividad · /alumno/<id>
   Los datos vienen de cl_panel (supabase-clases.sql). Lo que guarda el navegador de un alumno no es
   de fiar: aquí todo pasa por num() o esc() antes de pintarse.
   ========================================================= */
const num = x => { const n = Number(x); return Number.isFinite(n) ? n : 0; };
const lista = x => Array.isArray(x) ? x.filter(t => t && typeof t === "object") : [];
const CL = { clases: null, panel: null, cuando: 0, form: null, abiertas: new Set() };
const ERR_CL = {
  sesion: "Tu sesión ha caducado. Vuelve a iniciar sesión.", clase: "No se ha encontrado la clase.", condiciones: "Para crear la clase tienes que aceptar las condiciones.",
  nombre: "Revisa el nombre: no puede estar vacío, ser demasiado largo ni contener una arroba.", repetido: "Ya hay un alumno con ese nombre en la clase.", probar: "No se ha podido entrar como alumno. Inténtalo de nuevo.",
  titulo: "Escribe un título de hasta 80 caracteres.", refs: "Elige al menos un nivel, una unidad, una prueba o un texto tuyo (máximo 80).", texto: "El texto tiene que tener entre 20 y 2.000 caracteres.", limite: "Has llegado al máximo permitido.",
  examen: "Revisa los números de la prueba: hay alguno vacío o fuera de los límites.", textoex: "El texto tiene que tener entre 200 y 12.000 caracteres.", intento: "Ese intento ya no existe."
};
async function rpcProfe(fn, args) {
  await esperarSesion();
  if (!sesion) throw new Error("sesion");
  const r = await rpcCl(fn, args, sesion.access_token);
  if (r && r.error) throw new Error(r.error);
  return r;
}
const errorCl = e => aviso(esc(ERR_CL[e.message] || "No se ha podido conectar. Inténtalo de nuevo en unos segundos."));
const haceDia = d => !d ? "Nunca" : hoy(new Date(d)) === hoy() ? "Hoy, " + new Date(d).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : fechaCorta(d);

RUTAS.clases = async () => {
  const el = $("clasesBody");
  if (!NUBE_ACTIVA || !BD.cuenta || BD.cuenta.caducada) {
    el.innerHTML = `<h1>Mis clases</h1><p class="lead">Accede con tu cuenta de profesor para crear clases, poner tareas y ver quién las ha hecho.</p>
      <div class="res-btns"><button class="btn big" data-cl="crear-cuenta">Crear cuenta de profesor</button><button class="btn big ghost" data-cl="acceder">Ya tengo cuenta</button></div>
      <p class="nota cl-sep">¿Eres alumno? <a href="/clase">Entra en tu clase con tu código</a>. ¿Quieres saber cómo funciona? <a href="/profesores">Mecanografía para profesores y escuelas</a>.</p>`;
    return;
  }
  const [id, vista = "tareas", al] = location.hash.slice(1).split("/");
  if (!id) return pintarLista(el);
  if (!CL.panel || CL.panel.id !== id) {
    CL.panel = null; CL.form = null; CL.abiertas.clear();
    el.innerHTML = `<p class="nota">Cargando la clase…</p>`;
    if (!await cargarPanel(id)) return;
  }
  pintarClase(vista, al);
};
async function cargarPanel(id) {
  try { CL.panel = await rpcProfe("cl_panel", { p_clase: id }); CL.cuando = Date.now(); return true; }
  catch (e) {
    if (e.message === "clase" || /HTTP 400/.test(e.message)) { location.hash = ""; aviso(ERR_CL.clase); }
    else if (!CL.panel) $("clasesBody").innerHTML = `<h1>Mis clases</h1><p>No se ha podido cargar la clase.</p><button class="btn" data-cl="reintentar">Reintentar</button>`;
    else errorCl(e);
    return false;
  }
}
async function recargar() { const id = CL.panel && CL.panel.id; if (id && await cargarPanel(id)) ir(); }

/* ---------- Lista de clases ---------- */
async function pintarLista(el) {
  CL.panel = null;
  if (!CL.clases) el.innerHTML = `<h1>Mis clases</h1><p class="nota">Cargando…</p>`;
  try { CL.clases = await rpcProfe("cl_mis_clases"); }
  catch (e) { el.innerHTML = `<h1>Mis clases</h1><p>${e.message === "sesion" ? ERR_CL.sesion : "No se han podido cargar tus clases."}</p><button class="btn" data-cl="${e.message === "sesion" ? "acceder" : "reintentar"}">${e.message === "sesion" ? "Iniciar sesión" : "Reintentar"}</button>`; return; }
  if (location.hash.length > 1) return;
  const C = CL.clases;
  if (C.length) marcarProfesor();
  el.innerHTML = `<h1>Mis clases</h1><p class="lead">${C.length ? "Elige una clase para ver sus tareas, sus alumnos y lo que han hecho." : "Crea tu primera clase. Después añades a los alumnos y les das su código."}</p>
    ${C.length ? `<div class="cl-lista">${C.map(c => `<a class="card" href="#${c.id}/tareas"><b>${esc(c.nombre)}</b><span>${pl(c.alumnos, "alumno")}</span></a>`).join("")}</div>` : ""}
    <details class="card cl-nueva"${C.length ? "" : " open"}><summary>Crear una clase</summary>
      <form class="form-cuenta" data-clf="clase" novalidate><label>Nombre de la clase<input name="nombre" maxlength="60" autocomplete="off" placeholder="Por ejemplo, 1.º ESO B"></label>
      <label class="comp-acepto"><input type="checkbox" name="acepto"><span>Acepto las <a href="/condiciones-centros" target="_blank">condiciones para centros</a> y confirmo que puedo usar esta herramienta con mis alumnos.</span></label>
      <div><button class="btn" type="submit">Crear clase</button></div></form></details>`;
}

/* ---------- Una clase ---------- */
const alumnosDe = () => CL.panel.alumnos;
const intentosDe = (t, a) => a.intentos && Array.isArray(a.intentos[t.id]) ? a.intentos[t.id] : [];
const estadoDe = (t, a) => estadoTarea(t, a.hechas, a.curso3, intentosDe(t, a));
const nivelesDe = a => NIVELES.filter(l => hechoCurso(a.curso3, l.id)).length;
const practicasDe = a => lista(a.tests).filter(t => t.tipo === "practica");
function pintarClase(vista, al) {
  const c = CL.panel, a = vista === "alumno" && c.alumnos.find(x => x.id === al);
  if (!["tareas", "alumnos", "actividad"].includes(vista) && !a) vista = "tareas";
  const tab = (v, t) => `<a href="#${c.id}/${v}" class="${v === (a ? "alumnos" : vista) ? "on" : ""}"${v === (a ? "alumnos" : vista) ? ' aria-current="page"' : ""}>${t}</a>`;
  $("clasesBody").innerHTML = `<a class="volver" href="#">← Mis clases</a>
    <div class="cabecera"><div><h1>${esc(c.nombre)}</h1><p class="nota">${pl(c.alumnos.length, "alumno")} · datos de las ${new Date(CL.cuando).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })} <button class="enlace" data-cl="actualizar">Actualizar</button></p></div>
      <div class="cl-acc"><button class="btn ghost peq" data-cl="como-alumno">Ver como alumno</button><button class="enlace" data-cl="renombrar">Cambiar nombre</button><button class="enlace peligro-txt" data-cl="borrar-clase">Eliminar clase</button></div></div>
    <nav class="cl-tabs" aria-label="Secciones de la clase">${tab("tareas", "Tareas")}${tab("alumnos", "Alumnos")}${tab("actividad", "Actividad")}</nav>
    <div>${a ? vistaAlumno(a) : vista === "alumnos" ? vistaAlumnos() : vista === "actividad" ? vistaActividad() : vistaTareas()}</div>`;
}

/* La tarea de la guía /guia-profesores, lista para revisar y poner. Si se cambia aquí, cambiar la guía. */
const MAX_TEXTO_TAREA = 2000;
const PRIMERA_SESION = { titulo: "Primera sesión: coloca los dedos", nota: "Haz primero la lección y después los niveles, en orden. Usa el dedo que se indica en cada tecla, sin mirar el teclado y sin prisa.", refs: ["base", "1-1", "1-2", "1-3"] };
/* Tareas: lista con el recuento y, al abrir una, quién la ha hecho */
function vistaTareas() {
  const c = CL.panel;
  if (!c.alumnos.length && !CL.form) return `<div class="card"><h2>Primero, añade a tus alumnos</h2><p>Con un alias o un número de lista basta: la web crea un código para cada uno. Con ese código entran, ven las tareas y su progreso queda guardado.</p><a class="btn" href="#${c.id}/alumnos">Añadir alumnos</a></div>`;
  if (CL.form) return CL.form.examen ? formExamen(CL.form) : formTarea(CL.form);
  return `<div class="cl-barra"><button class="btn" data-cl="nueva-tarea">Nueva tarea</button>${c.examenes ? `<button class="btn ghost" data-cl="nuevo-examen">Nueva prueba calificable</button>` : ""}</div>
    ${c.tareas.length ? c.tareas.map(t => {
      if (t.examen) return tarjetaExamen(t);
      const E = c.alumnos.map(a => [a, estadoDe(t, a)]), n = E.filter(([, e]) => e.hecha).length;
      const rango = e => e.hecha ? 2 : e.n ? 1 : 0;
      E.sort((x, y) => rango(x[1]) - rango(y[1]) || x[1].n - y[1].n);
      return `<details class="card cl-tarea" data-t="${t.id}"${CL.abiertas.has(t.id) ? " open" : ""}><summary><span><b>${esc(t.titulo)}</b><small>${t.limite ? `Entrega: ${fechaLimite(t.limite)}` : "Sin fecha de entrega"} · ${t.refs.length === 1 ? esc(nombreRef(t.refs[0])) : `${t.refs.length} ejercicios`}</small></span>
        <span class="cl-cuenta"><b>${n} de ${c.alumnos.length}</b> la han hecho<span class="barra"><i style="width:${c.alumnos.length ? n / c.alumnos.length * 100 : 0}%"></i></span></span></summary>
        ${t.nota ? `<p class="tarea-nota">${esc(t.nota)}</p>` : ""}
        ${t.refs.length > 1 ? `<ul class="cl-refs">${t.refs.map(r => `<li>${esc(nombreRef(r))} <small>· ${c.alumnos.filter(a => estadoDe(t, a).items.find(i => i.ref === r).ok).length} de ${c.alumnos.length}</small></li>`).join("")}</ul>` : ""}
        ${t.texto ? `<details class="cl-refs"><summary>Ver tu texto</summary><p>${esc(t.texto)}</p></details>` : ""}
        <table class="stack"><thead><tr><th>Alumno</th><th>Estado</th><th>Terminada</th><th class="n">Hecho</th></tr></thead><tbody>${E.map(([a, e]) => `<tr>
          <td><a href="#${c.id}/alumno/${a.id}">${esc(a.nombre)}</a></td>
          <td><span class="estado ${e.hecha ? "ok" : e.n ? "medio" : ""}">${e.hecha ? "Hecha" : e.n ? "Empezada" : "Sin hacer"}</span>${e.tarde ? ` <b class="tarde">fuera de plazo</b>` : ""}</td>
          <td>${e.hecha && e.fin ? haceDia(e.fin) : "–"}</td><td class="n" data-l="Hecho">${e.n} de ${e.total}</td></tr>`).join("")}</tbody></table>
        <div class="res-btns"><button class="btn ghost peq" data-cl="editar-tarea" data-id="${t.id}">Editar</button><button class="btn ghost peq" data-cl="borrar-tarea" data-id="${t.id}">Eliminar</button></div></details>`;
    }).join("") : `<p class="vacio-txt">Todavía no hay tareas. Puedes marcar unidades enteras, niveles sueltos y pruebas de velocidad, y a los alumnos les aparecerán al entrar.</p><p><button class="btn ghost" data-cl="tarea-ejemplo">Usar la primera sesión preparada</button> <a href="/guia-profesores">Ver la guía de la sesión</a></p>`}`;
}
function formTarea(t) {
  const R = new Set(t.refs || []), casilla = (ref, txt, cl = "") => `<label class="${cl}"><input type="checkbox" name="ref" value="${ref}"${R.has(ref) ? " checked" : ""}> <span>${txt}</span></label>`;
  return `<form class="card cl-form" data-clf="tarea" novalidate><h2>${t.id ? "Editar la tarea" : "Nueva tarea"}</h2>
    <div class="form-cuenta"><label>Título<input name="titulo" maxlength="80" autocomplete="off" value="${esc(t.titulo || "")}" placeholder="Por ejemplo, Semana 1: la fila guía"></label>
      <label>Instrucciones (opcional)<textarea name="nota" maxlength="500" rows="2">${esc(t.nota || "")}</textarea></label>
      <label class="cl-fecha">Fecha de entrega (opcional)<input type="date" name="limite" value="${esc(t.limite || "")}"></label></div>
    <fieldset><legend>Antes de empezar</legend><p class="nota">Qué es la mecanografía, cómo sentarse y qué dedo va en cada tecla, con ejercicios. Sin ella, muchos alumnos hacen el curso con los dos índices.</p>${casilla("base", "<b>Primera lección: coloca los dedos</b> <small>· unos 5 min</small>")}</fieldset>
    <fieldset><legend>Niveles del curso</legend><p class="nota">Lo que marques se desbloquea para la clase, aunque no haya llegado todavía.</p>
      ${MUNDOS.map(m => { const n = m.niveles.filter(l => R.has(l.id)).length; return `<details class="cl-unidad"${n || R.has(String(m.id)) ? " open" : ""}><summary>Unidad ${m.id}: ${esc(m.t)}</summary>
        ${casilla(m.id, `<b>Toda la unidad</b> (${m.niveles.length} niveles)`, "cl-toda")}${m.niveles.map(l => casilla(l.id, `${l.jefe ? "Examen" : `Nivel ${l.s}`}: ${esc(l.t)} <small>· unos ${minutosNivel(l)} min</small>`)).join("")}</details>`; }).join("")}</fieldset>
    <fieldset><legend>Pruebas de velocidad</legend><p class="nota">Cuentan las que se hagan después de poner la tarea, con un 85 % de precisión como mínimo.</p>${Object.entries(PRUEBA_REF).map(([k, v]) => casilla(k, v[0])).join("")}</fieldset>
    <fieldset><legend>Un texto tuyo</legend><p class="nota">Un dictado, vocabulario o un párrafo del tema que estéis dando. Lo escriben entero, con un 85 % de precisión como mínimo. No pongas datos de personas.</p>
      <div class="form-cuenta"><label>Texto (opcional, hasta 2.000 caracteres)<textarea name="texto" maxlength="${MAX_TEXTO_TAREA}" rows="5">${esc(t.texto || "")}</textarea></label></div></fieldset>
    <p class="cuenta-msg error" role="alert" hidden></p>
    <div class="res-btns"><button class="btn" type="submit">${t.id ? "Guardar cambios" : "Poner la tarea"}</button><button class="btn ghost" type="button" data-cl="cancelar-tarea">Cancelar</button></div></form>`;
}
/* ---------- Prueba calificable: la regla, los intentos y la nota (cálculos en examen.js) ----------
   Las plantillas son puntos de partida: las cifras de FP salen del título (200 y una falta por minuto) y de
   programaciones de institutos (120, 170 y 200 por evaluación en grado medio; 150 y 5 % en grado básico). */
const PLANTILLAS_EX = {
  ga1: ["Grado medio, 1.ª evaluación", { min: 120, faltas: 2, unidad: "pct" }], ga2: ["Grado medio, 2.ª evaluación", { min: 170, faltas: 1, unidad: "pct" }],
  ga3: ["Grado medio, 3.ª evaluación", { min: 200, faltas: 1, unidad: "min" }], gb: ["Grado básico", { min: 150, faltas: 5, unidad: "pct" }]
};
function formExamen(t) {
  const r = t.examen, sel = (n, ops) => `<select name="${n}">${ops.map(([v, x]) => `<option value="${v}"${String(r[n]) === String(v) ? " selected" : ""}>${x}</option>`).join("")}</select>`;
  const num = (n, min, max, paso = 1) => `<input type="number" name="${n}" min="${min}" max="${max}" step="${paso}" value="${esc(r[n])}" inputmode="decimal" required>`;
  return `<form class="card cl-form ex-form" data-clf="examen" novalidate><h2>${t.id ? "Editar la prueba calificable" : "Nueva prueba calificable"}</h2>
    <p class="nota">Una prueba con el tiempo contado, sin pausas y con intentos limitados. La nota se calcula con la regla que pongas aquí.</p>
    <div class="ex-plant" role="group" aria-label="Rellenar con una plantilla"><span>Rellenar con:</span>${Object.entries(PLANTILLAS_EX).map(([k, [n, p]]) => `<button type="button" class="btn ghost peq" data-cl="plantilla" data-id="${k}">${n} (${p.min})</button>`).join("")}</div>
    <div class="form-cuenta"><label>Título<input name="titulo" maxlength="80" autocomplete="off" value="${esc(t.titulo || "")}" placeholder="Por ejemplo, Mecanografía, 1.ª evaluación"></label>
      <label>Instrucciones (opcional)<textarea name="nota" maxlength="500" rows="2">${esc(t.nota || "")}</textarea></label>
      <label class="cl-fecha">Fecha de entrega (opcional)<input type="date" name="limite" value="${esc(t.limite || "")}"></label></div>
    <fieldset><legend>Para aprobar</legend><div class="ex-campos">
      <label>Duración${sel("dur", [[60, "1 minuto"], [180, "3 minutos"], [300, "5 minutos"], [600, "10 minutos"]])}</label>
      <label>Pulsaciones netas por minuto${num("min", 20, 600)}</label>
      <label>Máximo de faltas<span class="ex-dos">${num("faltas", 0, 50, .1)}${sel("unidad", [["min", "por minuto"], ["pct", "% de lo escrito"]])}</span></label>
      <label>Intentos${num("intentos", 1, 10)}</label>
      <label>Con varios intentos${sel("final", [["mejor", "cuenta la mejor nota"], ["media", "se hace la media"], ["ultimo", "cuenta el último"]])}</label></div></fieldset>
    <fieldset><legend>Cómo se calcula la nota</legend><p class="nota">Con el mínimo justo, un 5. Por debajo, la nota baja en proporción.</p><div class="ex-campos">
      <label>Puntos por cada 10 netas de más${num("sube", 0, 5, .05)}</label>
      <label>Nota máxima si se pasa de faltas${num("tope", 0, 10, .1)}</label>
      <label>Qué es una falta${sel("cuenta", [["palabra", "cada palabra que queda mal escrita"], ["tecla", "cada tecla equivocada, aunque se corrija"]])}</label>
      <label>Pulsaciones que resta cada falta${num("desc", 0, 50)}</label></div>
      <p class="nota">Las palabras mal escritas no suman pulsaciones. Si quieres restar algo más por cada falta, ponlo en el último campo.</p>
      <p class="ex-ejemplo" aria-live="polite"></p></fieldset>
    <fieldset><legend>Texto</legend>
      ${t.id ? `<label><input type="radio" name="origen" value="igual" checked> <span>Dejar los textos que ya tiene</span></label>` : ""}
      <label><input type="radio" name="origen" value="web"${t.id ? "" : " checked"}> <span>Textos de la web, uno distinto en cada intento</span></label>
      <label><input type="radio" name="origen" value="propio"> <span>Un texto mío, el mismo en todos los intentos</span></label>
      <div class="form-cuenta ex-propio" hidden><label>Tu texto (de 200 a 12.000 caracteres; para que no se acabe antes de tiempo, unos 300 por minuto de prueba)<textarea name="texto" maxlength="12000" rows="6"></textarea></label></div>
      <p class="nota">Los alumnos no ven el texto hasta que empiezan.</p></fieldset>
    <p class="cuenta-msg error" role="alert" hidden></p>
    <div class="res-btns"><button class="btn" type="submit">${t.id ? "Guardar cambios" : "Poner la prueba"}</button><button class="btn ghost" type="button" data-cl="cancelar-tarea">Cancelar</button></div></form>`;
}
function leerRegla(f) { // null si falta algún número o se sale de los límites del campo
  const N = ["dur", "min", "faltas", "sube", "tope", "desc", "intentos"], r = { unidad: f.unidad.value, cuenta: f.cuenta.value, final: f.final.value };
  for (const k of N) { if (f[k].value === "" || f[k].validity && (f[k].validity.rangeUnderflow || f[k].validity.rangeOverflow || f[k].validity.badInput)) return null; r[k] = Number(f[k].value); }
  return ["min", "desc", "intentos"].every(k => Number.isInteger(r[k])) ? r : null;
}
function pintarEjemplo(f) {
  const r = leerRegla(f), con = n => nES(notaExamen({ ...r, desc: 0 }, { segundos: 60, correctas: n, brutas: n, faltas: 0, teclas: 0 }).nota);
  f.querySelector(".ex-ejemplo").innerHTML = r ? `Con esta regla y sin pasarse de faltas: ${[r.min - 50, r.min, r.min + 50, r.min + 100].filter(n => n > 0).map(n => `${n} netas, un <b>${con(n)}</b>`).join(" · ")}.` : ERR_CL.examen;
  f.querySelector(".ex-propio").hidden = f.origen.value !== "propio";
}
/* Una fila por alumno, con la nota que cuenta */
function tarjetaExamen(t) {
  const c = CL.panel, r = t.examen, F = c.alumnos.map(a => [a, intentosDe(t, a)]).map(([a, I]) => [a, I, notaFinal(r, I)]), N = F.filter(x => x[2]);
  const apr = N.filter(x => x[2].nota >= 5).length, media = N.length ? N.reduce((s, x) => s + x[2].nota, 0) / N.length : 0;
  return `<details class="card cl-tarea" data-t="${t.id}"${CL.abiertas.has(t.id) ? " open" : ""}><summary><span><b>${esc(t.titulo)}</b><small>${t.limite ? `Entrega: ${fechaLimite(t.limite)}` : "Sin fecha de entrega"} · prueba calificable de ${pl(r.dur / 60, "minuto")}, ${r.min} netas</small></span>
      <span class="cl-cuenta"><b>${N.length} de ${c.alumnos.length}</b> la han hecho<span class="barra"><i style="width:${c.alumnos.length ? N.length / c.alumnos.length * 100 : 0}%"></i></span></span></summary>
    ${t.nota ? `<p class="tarea-nota">${esc(t.nota)}</p>` : ""}
    <p class="nota">${reglaTxt(r)} ${pl(r.intentos, "intento")}${r.intentos > 1 ? `: ${FINAL_TXT[r.final]}` : ""}.</p>
    ${N.length ? `<p>Aprueban <b>${apr} de ${N.length}</b> · nota media: <b>${nES(media)}</b></p>` : ""}
    <table class="stack"><thead><tr><th>Alumno</th><th class="n">Nota</th><th class="n">Netas por min</th><th class="n">Faltas</th><th class="n">Intentos</th></tr></thead><tbody>${F.map(([a, I, f]) => {
      const e = estadoDe(t, a);
      return `<tr><td><a href="#${c.id}/alumno/${a.id}">${esc(a.nombre)}</a>${e.tarde ? ` <b class="tarde">fuera de plazo</b>` : ""}</td><td class="n" data-l="Nota">${f ? `<span class="estado ${f.nota >= 5 ? "ok" : "medio"}">${nES(f.nota)}</span>` : "–"}</td>
        <td class="n" data-l="Netas">${f ? f.r.netas : "–"}</td><td class="n" data-l="Faltas">${f ? faltasTxt(r, f.r) : "–"}</td><td class="n" data-l="Intentos">${I.length} de ${r.intentos}</td></tr>`;
    }).join("")}</tbody></table>
    <p class="nota">Pulsa en un alumno para ver cada intento, leer lo que escribió o anularlo.</p>
    <div class="res-btns"><button class="btn ghost peq" data-cl="editar-tarea" data-id="${t.id}">Editar</button><button class="btn ghost peq" data-cl="borrar-tarea" data-id="${t.id}">Eliminar</button></div></details>`;
}
/* En la ficha del alumno: todos sus intentos */
function examenesDe(a) {
  const T = CL.panel.tareas.filter(t => t.examen && intentosDe(t, a).length); if (!T.length) return "";
  return `<h3 class="cl-sep">Pruebas calificables</h3>${T.map(t => {
    const r = t.examen, I = intentosDe(t, a), f = notaFinal(r, I);
    return `<div class="ex-alumno"><p><b>${esc(t.titulo)}</b>${f ? ` · nota: <b>${nES(f.nota)}</b>` : ""}</p><table class="stack"><thead><tr><th>Intento</th><th class="n">Nota</th><th class="n">Netas por min</th><th class="n">Faltas</th><th></th></tr></thead><tbody>${I.map(i => {
      const x = i.acabado ? notaExamen(r, i) : null, retraso = i.acabado ? Math.round((num(i.acabado) - num(i.empezado)) / 1000 - num(i.segundos)) : 0;
      return `<tr><td>${num(i.n)} · ${haceDia(num(i.empezado))}${retraso > 90 ? `<br><small class="tarde">llegó ${pl(Math.round(retraso / 60), "minuto")} más tarde de lo que duró</small>` : ""}</td><td class="n" data-l="Nota">${x ? nES(x.nota) : "Sin terminar"}</td><td class="n" data-l="Netas">${x ? x.netas : "–"}</td><td class="n" data-l="Faltas">${x ? faltasTxt(r, x) : "–"}</td>
        <td class="n">${x ? `<button class="enlace" data-cl="ver-intento" data-id="${esc(i.id)}">Ver lo que escribió</button> ` : ""}<button class="enlace peligro-txt" data-cl="anular-intento" data-id="${esc(i.id)}">Anular</button></td></tr>`;
    }).join("")}</tbody></table></div>`;
  }).join("")}<div id="exVer"></div>`;
}
function marcarUnidades(f) { // con "Toda la unidad" marcada, sus niveles sobran
  f.querySelectorAll(".cl-toda input").forEach(i => i.closest("details").querySelectorAll("input").forEach(x => { if (x !== i) { x.disabled = i.checked; if (i.checked) x.checked = false; } }));
}

/* Alumnos: todos, con su código y sus resultados */
function vistaAlumnos() {
  const c = CL.panel, A = c.alumnos, letras = {};
  A.forEach(a => Object.entries(a.teclas && typeof a.teclas === "object" ? a.teclas : {}).forEach(([k, v]) => {
    if (!/^[a-zñáéíóú]$/.test(k) || !Array.isArray(v)) return;
    const x = letras[k] = letras[k] || [0, 0]; x[0] += num(v[0]); x[1] += num(v[1]);
  }));
  const peores = Object.entries(letras).filter(([, [n, e]]) => n >= 50 && e / n > .04).sort((x, y) => y[1][1] / y[1][0] - x[1][1] / x[1][0]).slice(0, 5);
  return `${A.length ? `<div class="cl-barra"><button class="btn" data-cl="imprimir">Imprimir los códigos</button><button class="btn ghost" data-cl="copiar">Copiar la lista</button><button class="btn ghost" data-cl="csv">Descargar resultados (CSV)</button></div>
    <p class="nota cl-como">Los alumnos entran en <b>typewrighting.es/clase</b> con su código. Entrega a cada uno solo el suyo.</p>
    <table class="stack cl-alumnos"><thead><tr><th>Alumno</th><th>Código</th><th>Último acceso</th><th class="n">Tareas</th><th class="n">Niveles</th><th class="n">Mejor ppm</th><th class="n">Tiempo</th></tr></thead><tbody>${A.map(a => {
      const P = practicasDe(a);
      return `<tr><td><a href="#${c.id}/alumno/${a.id}">${esc(a.nombre)}</a></td><td><code class="mono">${esc(verCodigo(a.codigo))}</code></td><td>${haceDia(num(a.ultimo))}</td>
        <td class="n" data-l="Tareas">${c.tareas.filter(t => estadoDe(t, a).hecha).length} de ${c.tareas.length}</td><td class="n" data-l="Niveles">${nivelesDe(a)} de ${NIVELES.length}</td><td class="n" data-l="Mejor ppm">${P.length ? Math.max(...P.map(t => num(t.ppm))) : "–"}</td><td class="n" data-l="Tiempo">${num(a.tiempo) ? fmtTiempo(num(a.tiempo)) : "–"}</td></tr>`;
    }).join("")}</tbody></table>
    ${peores.length ? `<p>Letras en las que más se equivoca la clase: ${peores.map(([k, [n, e]]) => `<b>${esc(k.toUpperCase())}</b> (${Math.round(e / n * 100)} %)`).join(" · ")}</p>` : ""}` : ""}
    <details class="card cl-nueva"${A.length ? "" : " open"}><summary>Añadir alumnos</summary>
      <form class="form-cuenta" data-clf="alumnos" novalidate><label>Un alumno por línea (máximo 60 por clase)<textarea name="nombres" rows="6" placeholder="Alumno 01&#10;Alumno 02&#10;Alumno 03"></textarea></label>
      <div class="cl-numerar"><label>O crea una lista numerada de <input type="number" name="cuantos" min="1" max="60" value="25" inputmode="numeric"> alumnos</label><button class="btn ghost peq" type="button" data-cl="numerar">Rellenar la lista</button></div>
      <p class="nota"><b>Usa números o alias, no nombres y apellidos.</b> Apunta quién es cada uno en tu cuaderno, fuera de la web: así aquí no queda ningún nombre de un menor.</p>
      <div><button class="btn" type="submit">Añadir y crear sus códigos</button></div></form></details>`;
}
/* Actividad: qué se ha hecho y quién lo ha hecho */
function filaActividad(t, a) {
  const d = num(t.d), curso = t.tipo === "curso", l = curso ? nivelPorId(t.id) : null;
  const que = curso ? `${t.ok === true ? "Superó" : "Intentó"} ${l ? esc(nombreRef(l.id)) : "un nivel"}${t.libre ? " (práctica libre)" : ""}` : t.tipo === "propio" ? String(t.txt).startsWith("p_t_") ? "Escribió el texto de una tarea" : String(t.txt).startsWith("p_e_") ? "Hizo una prueba calificable" : "Prueba con un texto propio" : t.tipo === "practica" ? `Prueba de ${esc(NOMBRE_MODO[t.modo] || "práctica")}` : "Ejercicio";
  return `<tr><td>${haceDia(d)}${hoy(new Date(d)) === hoy() ? "" : " " + new Date(d).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</td>${a ? `<td><a href="#${CL.panel.id}/alumno/${a.id}">${esc(a.nombre)}</a></td>` : ""}<td>${que}</td><td class="n" data-l="ppm">${num(t.ppm)}</td><td class="n" data-l="Precisión">${num(t.acc)} %</td></tr>`;
}
const tablaActividad = (filas, conAlumno) => `<table class="stack cl-act"><thead><tr><th>Cuándo</th>${conAlumno ? "<th>Alumno</th>" : ""}<th>Qué ha hecho</th><th class="n">Ppm</th><th class="n">Precisión</th></tr></thead><tbody>${filas.join("")}</tbody></table>`;
const testsDe = a => lista(a.tests).filter(t => t.tipo !== "nivel" && num(t.d) > 0 && num(t.d) < 8e15);
function vistaActividad() {
  const T = alumnosDe().flatMap(a => testsDe(a).map(t => [t, a])).sort((x, y) => num(y[0].d) - num(x[0].d)).slice(0, 100);
  return T.length ? `<p class="nota">Los últimos ${T.length} ejercicios de la clase, del más reciente al más antiguo.</p>${tablaActividad(T.map(([t, a]) => filaActividad(t, a)), true)}`
    : `<p class="vacio-txt">Todavía no hay actividad. Aquí aparecerá cada ejercicio que termine un alumno, con su velocidad y su precisión.</p>`;
}
/* Ficha de un alumno */
function vistaAlumno(a) {
  const c = CL.panel, P = practicasDe(a), T = testsDe(a).reverse(), ult = P.slice(-5);
  const media = (L, k) => L.length ? Math.round(L.reduce((s, t) => s + num(t[k]), 0) / L.length) : 0;
  const malas = Object.entries(a.teclas && typeof a.teclas === "object" ? a.teclas : {}).filter(([k, v]) => /^[a-zñáéíóú]$/.test(k) && Array.isArray(v) && num(v[0]) >= 8 && num(v[1]) / num(v[0]) > .04)
    .sort((x, y) => num(y[1][1]) / num(y[1][0]) - num(x[1][1]) / num(x[1][0])).slice(0, 5);
  return `<div class="cabecera cl-ficha"><div><h2>${esc(a.nombre)}</h2><p class="nota">Código <code class="mono">${esc(verCodigo(a.codigo))}</code> · último acceso: ${haceDia(num(a.ultimo)).toLowerCase()}</p></div>
      <div class="cl-acc"><button class="enlace" data-cl="al-nombre" data-id="${a.id}">Cambiar nombre</button><button class="enlace" data-cl="al-codigo" data-id="${a.id}">Cambiar código</button><button class="enlace peligro-txt" data-cl="al-borrar" data-id="${a.id}">Eliminar</button></div></div>
    <div class="tiles">${[[`${nivelesDe(a)}/${NIVELES.length}`, "niveles del curso"], [P.length ? Math.max(...P.map(t => num(t.ppm))) : "–", "mejor velocidad (ppm)"], [ult.length ? media(ult, "ppm") : "–", "media de sus últimas 5 pruebas"], [T.length ? media(T, "acc") + "%" : "–", "precisión media"], [num(a.tiempo) ? fmtTiempo(num(a.tiempo)) : "–", "de práctica"]].map(([b, s]) => `<div class="tile"><b>${b}</b><span>${s}</span></div>`).join("")}</div>
    ${malas.length ? `<p>Letras en las que más se equivoca: ${malas.map(([k, v]) => `<b>${esc(k.toUpperCase())}</b> (${Math.round(num(v[1]) / num(v[0]) * 100)} %)`).join(" · ")}</p>` : ""}
    <h3>Tareas</h3>${c.tareas.length ? `<ul class="tarea-items">${c.tareas.map(t => { const e = estadoDe(t, a); return `<li class="${e.hecha ? "ok" : ""}"><span class="marca-ok" aria-hidden="true">${e.hecha ? "✓" : ""}</span><span>${esc(t.titulo)}</span><small>${e.hecha ? `Hecha${e.fin ? " · " + haceDia(e.fin) : ""}` : `${e.n} de ${e.total}`}${e.tarde ? " · fuera de plazo" : ""}</small></li>`; }).join("")}</ul>` : `<p class="vacio-txt">La clase no tiene tareas.</p>`}
    ${examenesDe(a)}<h3 class="cl-sep">Curso por unidades</h3><ul class="cl-unidades">${MUNDOS.map(m => { const n = m.niveles.filter(l => hechoCurso(a.curso3, l.id)).length; return `<li><span>${m.id}. ${esc(m.t)}</span><span class="barra"><i style="width:${n / m.niveles.length * 100}%"></i></span><small>${n} de ${m.niveles.length}</small></li>`; }).join("")}</ul>
    <h3 class="cl-sep">Lo último que ha hecho</h3>${T.length ? tablaActividad(T.slice(0, 40).map(t => filaActividad(t))) : `<p class="vacio-txt">Todavía no ha hecho ningún ejercicio.</p>`}`;
}

/* ---------- Códigos y resultados fuera de la web ---------- */
function imprimirCodigos() {
  const c = CL.panel;
  $("clImprimir").innerHTML = alumnosDe().map(a => `<div class="papel"><b>${esc(a.nombre)}</b><small>${esc(c.nombre)}</small><span>typewrighting.es/clase</span><code>${esc(verCodigo(a.codigo))}</code></div>`).join("");
  document.body.classList.add("imprime-codigos"); // solo se imprimen los códigos (ver @media print en estilos.css)
  window.print(); document.body.classList.remove("imprime-codigos");
}
function descargarCsv() {
  const c = CL.panel, q = s => { s = String(s); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; // la comilla evita que Excel ejecute fórmulas
  const filas = [["Alumno", "Último acceso", "Tareas hechas", "Niveles superados", "Mejor ppm", "Precisión media (%)", "Minutos de práctica", ...c.tareas.flatMap(t => t.examen ? [`${t.titulo} (nota)`, `${t.titulo} (netas por min)`, `${t.titulo} (faltas por min)`] : [t.titulo])]];
  c.alumnos.forEach(a => {
    const P = practicasDe(a), T = testsDe(a);
    filas.push([a.nombre, a.ultimo ? hoy(new Date(num(a.ultimo))) : "", c.tareas.filter(t => estadoDe(t, a).hecha).length, nivelesDe(a), P.length ? Math.max(...P.map(t => num(t.ppm))) : "",
      T.length ? Math.round(T.reduce((s, t) => s + num(t.acc), 0) / T.length) : "", Math.round(num(a.tiempo) / 60),
      ...c.tareas.flatMap(t => {
        if (t.examen) { const f = notaFinal(t.examen, intentosDe(t, a)); return f ? [f.nota, f.r.netas, f.r.porMin].map(x => String(x).replace(".", ",")) : ["", "", ""]; } // coma decimal: Excel en español lo lee como número
        const e = estadoDe(t, a); return e.hecha ? "Hecha" + (e.tarde ? " fuera de plazo" : "") : `${e.n} de ${e.total}`; })]);
  });
  const x = document.createElement("a");
  x.href = URL.createObjectURL(new Blob(["\ufeff" + filas.map(f => f.map(q).join(";")).join("\r\n")], { type: "text/csv" })); // ; y BOM: Excel en español lo abre bien
  x.download = `resultados-${c.nombre.replace(/[^\wáéíóúñü]+/gi, "-")}-${hoy()}.csv`; x.click();
  setTimeout(() => URL.revokeObjectURL(x.href), 2000);
}

/* ---------- Pulsaciones y formularios ---------- */
function pedirNombre(titulo, valor, max, alGuardarlo) { // cambia el título por un campo, sin ventanas del navegador
  const h = $("clasesBody").querySelector(titulo); if (!h) return;
  h.innerHTML = `<form class="cl-renombrar"><input aria-label="Nombre nuevo" maxlength="${max}" value="${esc(valor)}"><button class="btn peq">Guardar</button></form>`;
  const f = h.firstChild; f.firstChild.focus(); f.firstChild.select();
  f.addEventListener("submit", async e => { e.preventDefault(); e.stopPropagation(); try { await alGuardarlo(f.firstChild.value); await recargar(); } catch (err) { errorCl(err); } });
}
$("clasesBody").addEventListener("click", async e => {
  const b = e.target.closest("[data-cl]"); if (!b) return;
  const q = b.dataset.cl, id = b.dataset.id, c = CL.panel;
  const hacer = async (fn, args, despues) => { try { await rpcProfe(fn, args); if (despues) despues(); else await recargar(); } catch (err) { errorCl(err); } };
  if (q === "crear-cuenta") abrirCuenta("crear", "profesores", "profesor");
  if (q === "acceder") abrirCuenta("entrar", "profesores", "profesor");
  if (q === "reintentar") ir();
  if (q === "actualizar") recargar();
  if (q === "nueva-tarea") { CL.form = c.tareas.length ? {} : { refs: ["base"] }; ir(); // en la primera tarea, la lección ya sale marcada
    $("clasesBody").querySelector("input[name=titulo]").focus(); }
  if (q === "nuevo-examen") { CL.form = { examen: { ...REGLA_FP } }; ir(); pintarEjemplo($("clasesBody").querySelector(".ex-form")); $("clasesBody").querySelector("input[name=titulo]").focus(); }
  if (q === "plantilla") {
    const f = b.closest("form"), [n, p] = PLANTILLAS_EX[id];
    f.min.value = p.min; f.faltas.value = p.faltas; f.unidad.value = p.unidad;
    if (!f.titulo.value || Object.values(PLANTILLAS_EX).some(x => f.titulo.value === `Mecanografía: ${x[0].toLowerCase()}`)) f.titulo.value = `Mecanografía: ${n.toLowerCase()}`;
    pintarEjemplo(f);
  }
  if (q === "ver-intento") {
    try { const r = await rpcProfe("cl_intento", { p_intento: id, p_accion: "ver" }); $("exVer").innerHTML = `<div class="card"><h4>Lo que escribió</h4>${verEscrito(r.texto, r.escrito)}</div>`; $("exVer").scrollIntoView({ block: "nearest" }); }
    catch (err) { errorCl(err); }
  }
  if (q === "anular-intento") confirmar("¿Anular este intento? Se borra y el alumno puede repetirlo. No se puede deshacer.", () => hacer("cl_intento", { p_intento: id, p_accion: "anular" }));
  if (q === "editar-tarea") { CL.form = c.tareas.find(t => t.id === id); ir(); const f = $("clasesBody").querySelector(".cl-form"); if (CL.form.examen) pintarEjemplo(f); else marcarUnidades(f); }
  if (q === "cancelar-tarea") { CL.form = null; ir(); }
  if (q === "borrar-tarea") confirmar("¿Eliminar esta tarea? Dejará de aparecer a los alumnos. Los niveles que ya han superado se conservan." + (c.tareas.find(t => t.id === id).examen ? " Al ser una prueba calificable, se borran también sus intentos y sus notas." : ""), () => hacer("cl_borrar_tarea", { p_tarea: id }));
  if (q === "tarea-ejemplo") { CL.form = { ...PRIMERA_SESION }; ir(); $("clasesBody").querySelector("input[name=titulo]").focus(); }
  if (q === "numerar") {
    const f = b.closest("form"), n = Math.min(60 - c.alumnos.length, Math.max(1, Math.round(num(f.cuantos.value)) || 1)), usados = new Set(c.alumnos.map(a => a.nombre.toLowerCase())), L = [];
    for (let i = 1; L.length < n; i++) { const x = `Alumno ${String(i).padStart(2, "0")}`; if (!usados.has(x.toLowerCase())) L.push(x); }
    f.nombres.value = L.join("\n"); f.nombres.focus();
  }
  if (q === "imprimir") imprimirCodigos();
  if (q === "csv") descargarCsv();
  if (q === "como-alumno") {
    b.disabled = true;
    try {
      const r = await rpcProfe("cl_como_alumno", { p_clase: c.id });
      if (await entrarClase(r.codigo, c.id)) throw new Error("probar");
      medir("clase-como-alumno"); location.href = "/clase";
    } catch (err) { b.disabled = false; errorCl(err); }
  }
  if (q === "copiar") {
    const t = `Entra en www.typewrighting.es/clase con tu código\n` + c.alumnos.map(a => `${a.nombre}\t${verCodigo(a.codigo)}`).join("\n");
    try { await navigator.clipboard.writeText(t); aviso("Lista copiada."); } catch (err) { aviso("El navegador no ha permitido copiar la lista."); }
  }
  if (q === "renombrar") pedirNombre("h1", c.nombre, 60, v => rpcProfe("cl_renombrar_clase", { p_clase: c.id, p_nombre: v }));
  if (q === "borrar-clase") confirmar(`¿Eliminar la clase «${c.nombre}»? Se borrarán sus alumnos, sus tareas y todos sus resultados. No se puede deshacer.`, () => hacer("cl_borrar_clase", { p_clase: c.id }, () => { CL.clases = null; location.hash = ""; aviso("Clase eliminada."); }));
  if (q === "al-nombre") pedirNombre(".cl-ficha h2", c.alumnos.find(a => a.id === id).nombre, 40, v => rpcProfe("cl_alumno", { p_alumno: id, p_accion: "nombre", p_nombre: v }));
  if (q === "al-codigo") confirmar("¿Crear un código nuevo para este alumno? El anterior dejará de funcionar. Su progreso se conserva.", () => hacer("cl_alumno", { p_alumno: id, p_accion: "codigo" }));
  if (q === "al-borrar") confirmar("¿Eliminar a este alumno de la clase? Se borrarán su código y todos sus resultados. No se puede deshacer.", () => hacer("cl_alumno", { p_alumno: id, p_accion: "borrar" }, () => { location.hash = `${c.id}/alumnos`; recargar(); }));
});
$("clasesBody").addEventListener("toggle", e => { const t = e.target.dataset && e.target.dataset.t; if (t) e.target.open ? CL.abiertas.add(t) : CL.abiertas.delete(t); }, true);
$("clasesBody").addEventListener("change", e => { const f = e.target.closest(".cl-form"); if (f && e.target.name === "ref") marcarUnidades(f); if (f && f.matches(".ex-form")) pintarEjemplo(f); });
$("clasesBody").addEventListener("input", e => { const f = e.target.closest(".ex-form"); if (f && e.target.type === "number") pintarEjemplo(f); });
$("clasesBody").addEventListener("submit", async e => {
  const f = e.target.closest("[data-clf]"); if (!f) return;
  e.preventDefault();
  const q = f.dataset.clf, b = f.querySelector("button[type=submit]"); b.disabled = true;
  try {
    if (q === "clase") {
      const r = await rpcProfe("cl_crear_clase", { p_nombre: f.nombre.value, p_acepto: f.acepto.checked });
      marcarProfesor(); medir("clase-creada"); CL.clases = null; location.hash = `${r.id}/alumnos`; return;
    }
    if (q === "alumnos") {
      const nombres = f.nombres.value.split("\n").map(x => x.trim()).filter(Boolean);
      if (!nombres.length) { aviso("Escribe al menos un nombre."); return; }
      const r = await rpcProfe("cl_anadir_alumnos", { p_clase: CL.panel.id, p_nombres: nombres });
      medir("alumnos-anadidos", { n: r.puestos }); await recargar();
      aviso(`${pl(r.puestos, "alumno añadido", "alumnos añadidos")}.${r.omitidos.length ? ` No se han añadido (repetidos, demasiado largos, con arroba o por encima de 60): ${esc(r.omitidos.slice(0, 5).join(", "))}${r.omitidos.length > 5 ? "…" : ""}` : ""}`);
      return;
    }
    if (q === "examen") {
      const m = f.querySelector(".cuenta-msg"), r = leerRegla(f), propio = f.origen.value === "propio" ? limpiarTexto(f.texto.value) : "", titulo = f.titulo.value.trim();
      const mal = !titulo ? ERR_CL.titulo : !r ? ERR_CL.examen : f.origen.value === "propio" && propio.length < 200 ? ERR_CL.textoex : "";
      m.textContent = mal; m.hidden = !mal; if (mal) return;
      const nueva = !CL.form.id;
      await rpcProfe("cl_examen", { p_clase: CL.panel.id, p_tarea: CL.form.id || null, p_titulo: titulo, p_nota: f.nota.value, p_examen: r, p_limite: f.limite.value || null,
        p_textos: f.origen.value === "igual" ? null : propio ? [propio] : textosExamen(r.dur, r.intentos) });
      if (nueva) medir("examen-creado", { min: r.min, dur: r.dur });
      CL.form = null; await recargar(); aviso(nueva ? "Prueba puesta. Ya les aparece a los alumnos." : "Cambios guardados.");
    }
    if (q === "tarea") {
      const refs = [...f.querySelectorAll("input[name=ref]:checked")].map(i => i.value), m = f.querySelector(".cuenta-msg");
      const texto = limpiarTexto(f.texto.value); if (texto) refs.push(TEXTO_REF); // el texto, sin comillas tipográficas ni rayas que no están en el teclado
      const titulo = f.titulo.value.trim() || (refs.length === 1 ? nombreRef(refs[0]).slice(0, 80) : "");
      const mal = !refs.length ? ERR_CL.refs : texto && texto.length < 20 ? ERR_CL.texto : !titulo ? ERR_CL.titulo : "";
      m.textContent = mal; m.hidden = !mal; if (mal) return;
      const nueva = !CL.form.id;
      await rpcProfe("cl_tarea", { p_clase: CL.panel.id, p_tarea: CL.form.id || null, p_titulo: titulo, p_nota: f.nota.value, p_refs: refs, p_limite: f.limite.value || null, p_texto: texto });
      if (nueva) medir("tarea-creada", { ejercicios: refs.length });
      CL.form = null; await recargar(); aviso(nueva ? "Tarea puesta. Ya les aparece a los alumnos." : "Cambios guardados.");
    }
  } catch (err) { errorCl(err); }
  finally { b.disabled = false; }
});
/* Con el panel a la vista se actualiza solo cada minuto, salvo si se está escribiendo o eligiendo algo */
setInterval(() => {
  if (vistaActual !== "clases" || !CL.panel || CL.form || document.hidden || hayModal() || Date.now() - CL.cuando < 55000) return;
  const a = document.activeElement;
  if ($("clasesBody").querySelector(".cl-renombrar") || a && /INPUT|TEXTAREA/.test(a.tagName) || $("clasesBody").querySelector(".cl-nueva[open]")) return;
  const y = scrollY; recargar().then(() => window.scrollTo(0, y));
}, 60000);
