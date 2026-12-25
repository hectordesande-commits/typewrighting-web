/* =========================================================
   MODO ALUMNO (clases de profesores)
   - El alumno entra con el código personal que le da su profesor: sin correo ni contraseña.
   - Mientras está dentro (BD.clase), el perfil activo es "c_<id>": se guarda en este navegador y en el
     servidor (funciones cl_entrar y cl_guardar, ver supabase-clases.sql), así que puede cambiar de ordenador.
   - Al salir se borra la copia de este navegador (ordenadores compartidos del aula).
   - En este modo no hay ranking, newsletter, avisos de crear cuenta ni estadísticas de visitas.
   Se carga en todas las páginas; el panel del profesor está en clases.js.
   ========================================================= */
const idAlumno = id => "c_" + id;
const enClase = () => !!BD.clase;
let clTerminadas = [], clReintento = null, clSync = null, clEnCurso = false, clOtra = false, clFallo = false;

async function rpcCl(fn, args, tok) {
  const h = { "Content-Type": "application/json", apikey: CONFIG.supabaseKey };
  if (tok) h.Authorization = "Bearer " + tok;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(CONFIG.supabaseUrl + "/rest/v1/rpc/" + fn, { method: "POST", headers: h, body: JSON.stringify(args || {}), signal: ctl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
const limpiarCodigo = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const verCodigo = c => String(c).replace(/^(.{4})(.+)$/, "$1-$2");
const fechaCorta = d => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const fechaLimite = l => fechaCorta(l + "T12:00:00");
const finDelDia = l => new Date(l + "T23:59:59").getTime();

/* ---------- Tareas: cada una es una lista de "refs" ----------
   "3" = la unidad 3 entera · "3-2" = un nivel · "base" = la primera lección (leccion-base.js) · "texto" = el texto que ha escrito el profesor · "t60" = una prueba de práctica de 60 s hecha después de asignarla */
const PRUEBA_REF = { t60: ["Prueba de 1 minuto", "/test-de-mecanografia-1-minuto"], t180: ["Prueba de 3 minutos", "/test-de-mecanografia-3-minutos"], t300: ["Prueba de 5 minutos", "/test-de-mecanografia-5-minutos"] };
const TEXTO_REF = "texto"; // el texto que escribe el profesor en la propia tarea (t.texto): se hace en /test-de-mecanografia?tarea=<id>
const EXAMEN_REF = "examen"; // prueba calificable (t.examen = la regla, t.intentos = los del alumno): se hace en /clase?examen=<id>, ver examen.js
const esPrueba = ref => !!PRUEBA_REF[ref] || ref === TEXTO_REF || ref === EXAMEN_REF;
const unidadRef = ref => /^\d+$/.test(ref) ? MUNDOS[+ref - 1] : null;
function nombreRef(ref) {
  if (PRUEBA_REF[ref]) return PRUEBA_REF[ref][0];
  if (ref === TEXTO_REF) return "Texto del profesor";
  if (ref === EXAMEN_REF) return "Prueba calificable";
  if (ref === "base") return "Primera lección: coloca los dedos";
  const u = unidadRef(ref), l = u ? null : nivelPorId(ref);
  return u ? `Unidad ${u.id} completa: ${u.t}` : l ? `Unidad ${l.m}, ${l.jefe ? "examen" : `nivel ${l.s}`}: ${l.t}` : "Ejercicio retirado";
}
const hechoCurso = (curso3, id) => { const c = curso3 && curso3[id]; return !!(c && c.hecho === true); };
function refHecha(ref, curso3) {
  const u = unidadRef(ref);
  return u ? u.niveles.every(l => hechoCurso(curso3, l.id)) : hechoCurso(curso3, ref);
}
function urlRef(ref, p, t) {
  if (ref === TEXTO_REF) return "/test-de-mecanografia?tarea=" + t.id;
  if (ref === EXAMEN_REF) return "/clase?examen=" + t.id;
  if (PRUEBA_REF[ref]) return PRUEBA_REF[ref][1];
  const u = unidadRef(ref);
  if (ref === "base") return "/curso-mecanografia#primera-leccion";
  if (!u) return "/curso-mecanografia#nivel-" + ref;
  const sig = u.niveles.find(l => !hechoCurso(p.curso3, l.id));
  return "/curso-mecanografia" + (sig && sig.s > 1 ? "#nivel-" + sig.id : "#unidad-" + ref);
}
/* Estado de una tarea para un alumno (lo usan el alumno y el panel del profesor). Los datos del alumno
   llegan del servidor sin validar: aquí todo se convierte a número. */
function estadoTarea(t, hechas, curso3, intentos = t.intentos) { // intentos: los de la prueba calificable; vienen del servidor, no del alumno
  const h = (hechas && hechas[t.id]) || {};
  const items = t.refs.map(ref => {
    if (ref === EXAMEN_REF) { const i = (Array.isArray(intentos) ? intentos : []).find(x => x && x.acabado); return { ref, ok: !!i, d: i ? Number(i.acabado) || 0 : 0, ppm: 0, acc: 0 }; }
    const x = Array.isArray(h[ref]) ? h[ref] : null, ok = !!x || !esPrueba(ref) && refHecha(ref, curso3);
    return { ref, ok, d: x ? Number(x[0]) || 0 : 0, ppm: x ? Number(x[1]) || 0 : 0, acc: x ? Number(x[2]) || 0 : 0 };
  });
  const n = items.filter(i => i.ok).length, hecha = n === items.length, fin = hecha ? Math.max(0, ...items.map(i => i.d)) : 0;
  const lim = t.limite ? finDelDia(t.limite) : 0;
  return { items, n, total: items.length, hecha, fin, tarde: !!lim && (hecha ? fin > lim : Date.now() > lim) };
}
/* Anota lo que se acaba de cumplir y desbloquea los niveles asignados. Devuelve las tareas recién terminadas. */
function revisarTareas(p) {
  const nuevas = [], T = BD.clase.tareas || [], H = p.tareasHechas = p.tareasHechas || {};
  migrarCurso(p); if (!p.desbloq3) p.desbloq3 = 1;
  T.forEach(t => {
    const antes = estadoTarea(t, H, null).hecha, h = H[t.id] = H[t.id] || {};
    t.refs.forEach(ref => {
      if (ref === EXAMEN_REF) return;
      if (esPrueba(ref)) {
        p.tests.forEach(x => {
          if ((ref === TEXTO_REF ? x.txt !== "p_t_" + t.id : x.tipo !== "practica" || x.modo !== ref) || x.d < t.creada || x.pausa || x.sinTildes || x.acc < 85) return;
          if (!h[ref] || x.ppm > h[ref][1]) h[ref] = [h[ref] ? h[ref][0] : x.d, x.ppm, x.acc]; // fecha de la primera, resultado de la mejor
        });
        return;
      }
      const u = unidadRef(ref), l = u ? u.niveles[0] : nivelPorId(ref);
      if (l) p.desbloq3 = Math.max(p.desbloq3, l.g); // lo que manda el profesor siempre se puede hacer y cuenta
      if (!h[ref] && refHecha(ref, p.curso3)) { const c = u ? {} : p.curso3[ref]; h[ref] = [Date.now(), c.ppm || 0, c.acc || 0]; }
    });
    if (!antes && estadoTarea(t, H, null).hecha) nuevas.push(t);
  });
  for (const id in H) if (!T.some(t => t.id === id)) delete H[id];
  return nuevas;
}
const tareasPendientes = () => enClase() ? (BD.clase.tareas || []).filter(t => !estadoTarea(t, P().tareasHechas, P().curso3).hecha).length : 0;

/* ---------- Entrar, guardar y salir ---------- */
const ERR_CLASE = {
  codigo: "Ese código no existe. Revísalo con tu profesor: son 8 letras y números.",
  limite: "Ha habido demasiados códigos equivocados desde esta conexión. Espera una hora o avisa a tu profesor."
};
function aplicarRespuesta(r) {
  if (typeof r.version === "number") BD.clase.version = r.version;
  if (Array.isArray(r.tareas)) BD.clase.tareas = r.tareas;
}
function mezclarAlumno(datos) {
  const id = BD.activo, act = BD.perfiles[id], fin = fusionar(act, datos, false);
  for (const k in fin) act[k] = fin[k];
  Object.assign(act, { nombre: BD.clase.nombre, email: "", invitado: false });
}
// prueba = id de la clase cuando es el profesor quien entra a verla como alumno (botón del panel)
async function entrarClase(codigo, prueba) {
  codigo = limpiarCodigo(codigo);
  if (codigo.length !== 8) return "El código tiene 8 letras y números.";
  let r;
  try { r = await rpcCl("cl_entrar", { p_codigo: codigo }); }
  catch (e) { return navigator.onLine ? "No se ha podido conectar. Inténtalo de nuevo en unos segundos." : "No hay conexión a internet."; }
  if (r.error) return ERR_CLASE[r.error] || "No se ha podido entrar en la clase.";
  if (BD.clase && BD.clase.id !== r.id) { if (BD.clase.pendiente) await subirClase(); quitarClase(); }
  const id = idAlumno(r.id);
  BD.clase = { codigo, id: r.id, nombre: r.nombre, clase: r.clase, version: r.version, tareas: r.tareas };
  if (prueba) BD.clase.prueba = prueba;
  BD.perfiles[id] = BD.perfiles[id] || Almacen.perfilVacio(r.nombre);
  BD.activo = id;
  mezclarAlumno(r.datos); revisarTareas(P());
  Almacen.guardar(BD); marcarModo(); aplicarPrefs(); pintarUsuario();
  subirClase();
  return "";
}
function quitarClase() {
  if (!BD.clase) return;
  delete BD.perfiles[idAlumno(BD.clase.id)];
  BD.clase = null; clearTimeout(clSync);
  BD.activo = BD.cuenta && BD.perfiles[idCuenta(BD.cuenta.uid)] ? idCuenta(BD.cuenta.uid) : idInvitado();
  Almacen.guardar(BD); marcarModo(); aplicarPrefs(); pintarUsuario();
}
async function salirClase() {
  if (BD.clase.pendiente) await subirClase();
  const panel = BD.clase && BD.clase.prueba;
  const salir = () => { quitarClase(); $("mAjustes").hidden = true; if (panel) location.href = "/mis-clases#" + panel; else if (vistaActual === "clase") ir(); else location.href = "/clase"; };
  if (BD.clase && BD.clase.pendiente) confirmar("No hay conexión y lo último que has hecho no se ha guardado en tu clase. Si sales ahora, se perderá. ¿Salir de todos modos?", salir);
  else salir();
}
/* Se llama desde alGuardar() cada vez que cambia el progreso en modo alumno */
function alGuardarClase() {
  const nuevas = revisarTareas(P());
  BD.clase.pendiente = true; Almacen.guardar(BD);
  clTerminadas.push(...nuevas); // las enseña finTarea() en la pantalla de resultado
  clearTimeout(clSync); clSync = setTimeout(subirClase, 800);
  pintarMenu();
}
async function subirClase() {
  if (!BD.clase) return;
  if (clEnCurso) { clOtra = true; return; }
  clEnCurso = true; const quien = BD.clase.id;
  try {
    for (let i = 0; i < 4; i++) {
      BD.clase.pendiente = false;
      const r = await rpcCl("cl_guardar", { p_codigo: BD.clase.codigo, p_version: BD.clase.version, p_datos: P() });
      if (!BD.clase || BD.clase.id !== quien) return;
      if (r.conflicto) { mezclarAlumno(r.datos); BD.clase.version = r.version; BD.clase.pendiente = true; continue; }
      if (r.error === "codigo") { codigoRetirado(); return; }
      if (r.error) throw new Error(r.error);
      aplicarRespuesta(r); break;
    }
    clFallo = false;
  } catch (e) { console.warn("Clase:", e); if (BD.clase) BD.clase.pendiente = true; clFallo = true; reintentarClase(); }
  finally {
    clEnCurso = false; Almacen.guardar(BD); pintarUsuario(); pintarGuardado();
    if (vistaActual === "clase") RUTAS.clase();
    if (clOtra) { clOtra = false; subirClase(); }
  }
}
/* Si un guardado falla, se repite solo entre 20 y 40 s después; al azar, para que no vuelva toda la clase a la vez */
function reintentarClase() {
  clearTimeout(clReintento);
  clReintento = setTimeout(() => { if (BD.clase && BD.clase.pendiente) subirClase(); }, 20000 + Math.random() * 20000);
}
/* Al abrir cada página: trae lo guardado en el servidor (otro ordenador, tareas nuevas) */
async function refrescarClase() {
  if (!BD.clase) return;
  if (BD.clase.pendiente) return subirClase();
  const quien = BD.clase.id;
  let r; try { r = await rpcCl("cl_entrar", { p_codigo: BD.clase.codigo }); } catch (e) { clFallo = true; pintarUsuario(); return; }
  if (!BD.clase || BD.clase.id !== quien) return;
  if (r.error === "codigo") { codigoRetirado(); return; }
  if (r.error) return;
  const p = P(), antes = p.tests.length + "|" + nivelesHechos(p) + "|" + p.desbloq3;
  clFallo = false; Object.assign(BD.clase, { nombre: r.nombre, clase: r.clase });
  if (!BD.clase.pendiente) { mezclarAlumno(r.datos); BD.clase.version = r.version; } // si ya ha escrito algo, lo mezclará subirClase
  BD.clase.tareas = r.tareas; revisarTareas(P());
  Almacen.guardar(BD); pintarUsuario();
  if (vistaActual === "clase") RUTAS.clase();
  else if (antes !== P().tests.length + "|" + nivelesHechos(P()) + "|" + P().desbloq3) refrescarVista();
}
function codigoRetirado() {
  quitarClase(); aviso("Tu código ya no es válido. Pide el nuevo a tu profesor."); refrescarVista();
}
window.addEventListener("online", () => { if (BD.clase && BD.clase.pendiente) subirClase(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && BD.clase && BD.clase.pendiente) subirClase(); });

/* ---------- Menú según quién ha entrado: visitante, profesor o alumno ---------- */
const esProfesor = () => { const p = BD.cuenta && BD.perfiles[idCuenta(BD.cuenta.uid)]; return !!(p && p.prefs && p.prefs.rol === "profesor"); };
function marcarProfesor() {
  if (!BD.cuenta || esProfesor()) return;
  const p = BD.perfiles[idCuenta(BD.cuenta.uid)];
  p.prefs = Object.assign({}, p.prefs, { rol: "profesor", t: Date.now() });
  BD.cuenta.pendiente = true; Almacen.guardar(BD); programarSync(1000); pintarMenu();
}
function marcarModo() { document.body.classList.toggle("en-clase", enClase()); pintarMenu(); pintarPrueba(); }
/* Franja fija mientras el profesor ve su clase como alumno */
function pintarPrueba() {
  let f = document.getElementById("clPrueba"); // $() devuelve un elemento suelto cuando no existe
  if (!enClase() || !BD.clase.prueba) { if (f) f.remove(); return; }
  if (!f) { f = document.createElement("div"); f.id = "clPrueba"; f.className = "cl-prueba"; document.body.prepend(f); }
  f.innerHTML = `<div class="wrap"><span>Estás viendo <b>${esc(BD.clase.clase)}</b> como alumno. Lo que hagas no cuenta en la clase.</span><span class="cl-prueba-acc"><button class="enlace" data-cl="de-cero">Empezar de cero</button><button class="btn peq" data-cl="salir">Volver al panel</button></span></div>`;
}
async function probarDeCero() {
  const id = BD.clase.prueba;
  try {
    await esperarSesion();
    if (!sesion) throw new Error("sesion");
    clearTimeout(clSync);
    const r = await rpcCl("cl_como_alumno", { p_clase: id, p_de_cero: true }, sesion.access_token);
    if (r.error) throw new Error(r.error);
    quitarClase();
    if (await entrarClase(r.codigo, id)) throw new Error("entrar");
    location.href = "/clase";
  } catch (e) { aviso(e.message === "sesion" ? "Tu sesión de profesor ha caducado. Vuelve al panel e inicia sesión." : "No se ha podido borrar la prueba. Inténtalo de nuevo."); }
}
function pintarMenu() {
  const a = $("navClase"), [txt, href, v] = enClase() ? ["Mi clase", "/clase", "clase"] : esProfesor() ? ["Mis clases", "/mis-clases", "clases"] : ["Profesores", "/profesores", "profesores"];
  const n = tareasPendientes(), on = v === vistaActual || v === "profesores" && document.body.dataset.profesores === "1";
  document.body.classList.toggle("con-rol", v !== "profesores");
  a.href = href; a.dataset.v = v; a.classList.toggle("on", on);
  if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  a.innerHTML = txt + (n ? ` <span class="nav-num"><span class="sr">, tareas pendientes: </span>${n}</span>` : "");
}

/* ---------- Pantalla final de un ejercicio: qué pasa con la tarea ----------
   La usan finEjercicio (curso.js) y finPractica (app.js). ref = nivel o prueba que se acaba de hacer;
   cuenta = si ha servido. Devuelve { arriba, abajo, btns }: si hay btns, sustituyen al botón principal. */
const enTarea = (t, ref) => t.refs.includes(ref) || !esPrueba(ref) && t.refs.includes(String(ref).split("-")[0]);
const porFecha = (a, b) => (a.limite || "9999").localeCompare(b.limite || "9999");
const pendientesDe = p => (BD.clase.tareas || []).filter(t => !estadoTarea(t, p.tareasHechas, p.curso3).hecha).sort(porFecha);
function siguienteDe(t, p) { // lo primero que falta de una tarea
  const i = estadoTarea(t, p.tareasHechas, p.curso3).items.find(x => !x.ok), u = unidadRef(i.ref);
  const l = u && u.niveles.find(x => !hechoCurso(p.curso3, x.id));
  return { url: urlRef(i.ref, p, t), txt: nombreRef(l ? l.id : i.ref) };
}
function textoGuardado() {
  if (!enClase()) return "";
  return clFallo ? "Sin conexión con la clase. Se guardará cuando vuelva internet: no cierres el navegador ni salgas de la clase."
    : BD.clase.pendiente || clEnCurso ? "Guardando en tu clase…" : BD.clase.prueba ? "Guardado. Es tu prueba: no sale en los resultados de la clase." : "Guardado: tu profesor ya lo ve.";
}
function pintarGuardado() { document.querySelectorAll("[data-guardado]").forEach(x => { x.textContent = textoGuardado(); }); }
const cajaHecha = (tit, txt) => `<div class="tarea-fin"><span class="tarea-fin-ok" aria-hidden="true">✓</span><div><h2>${tit}</h2><p>${txt}</p><p class="nota" data-guardado>${textoGuardado()}</p></div></div>`;
const etiquetaTarea = ref => { const t = enClase() && pendientesDe(P()).find(x => enTarea(x, ref)); return t ? ` · Tarea: ${t.titulo}` : ""; };
function finTarea(ref, cuenta, idTarea) { // idTarea: solo con el texto del profesor, que es de una tarea concreta
  const nuevas = clTerminadas; clTerminadas = [];
  if (!enClase() || !(BD.clase.tareas || []).length) return null;
  const p = P(), pend = pendientesDe(p), intro = " <kbd>Intro</kbd>", mias = `<a class="btn ghost" href="/clase">Ver mis tareas</a>`;
  if (nuevas.length) {
    const nom = nuevas.map(t => `«${esc(t.titulo)}»`).join(" y ");
    if (!pend.length) {
      const act = nivelActual(p);
      return { arriba: cajaHecha("Has terminado todas tus tareas", `Has completado ${nom} y no te queda nada pendiente. Si sigues practicando, ya es por tu cuenta: no es tarea.`), abajo: "",
        btns: `<a class="btn" href="/clase">Volver a mi clase${intro}</a><a class="btn ghost" href="/curso-mecanografia${enlaceNivel(act, p)}">Seguir el curso por mi cuenta</a>` };
    }
    return { arriba: cajaHecha(nuevas.length > 1 ? "Tareas terminadas" : "Tarea terminada", `Has completado ${nom}. Te ${pend.length === 1 ? "queda 1 tarea" : `quedan ${pend.length} tareas`}.`), abajo: "",
      btns: `<a class="btn" href="${siguienteDe(pend[0], p).url}">Empezar la siguiente: ${esc(pend[0].titulo)}${intro}</a>${mias}` };
  }
  const t = pend.find(x => idTarea ? x.id === idTarea : enTarea(x, ref));
  if (t) {
    const e = estadoTarea(t, p.tareasHechas, p.curso3), s = siguienteDe(t, p), u = unidadRef(t.refs.find(r => r === String(ref).split("-")[0]) || "");
    const av = u && !esPrueba(ref) ? ` Llevas ${u.niveles.filter(l => hechoCurso(p.curso3, l.id)).length} de ${u.niveles.length} niveles de la unidad ${u.id}.` : "";
    const abajo = `<div class="tarea-va"><p><b>Tarea: ${esc(t.titulo)}</b> · ${e.n} de ${e.total} ${e.total === 1 ? "ejercicio hecho" : "ejercicios hechos"}.${av}</p><span class="barra"><i style="width:${e.n / e.total * 100}%"></i></span>
      ${cuenta ? "" : `<p>${esPrueba(ref) ? "Esta prueba no cuenta para la tarea: hace falta un 85 % de precisión como mínimo, con tildes y sin pausas." : "Este nivel todavía no cuenta: tienes que superarlo."}</p>`}</div>`;
    return { arriba: "", abajo, btns: cuenta ? `<a class="btn" href="${s.url}">Siguiente de la tarea: ${esc(s.txt)}${intro}</a>${mias}` : "" };
  }
  return { arriba: "", btns: "", abajo: pend.length
    ? `<div class="tarea-va"><p><b>Este ejercicio no es de tus tareas pendientes.</b> Te ${pend.length === 1 ? "queda 1" : `quedan ${pend.length}`}: <a href="/clase">ver mis tareas</a>.</p></div>`
    : `<div class="tarea-va"><p><b>No tienes tareas pendientes.</b> Esto lo haces por tu cuenta. <a href="/clase">Volver a mi clase</a></p></div>` };
}

/* ---------- Página del alumno (/clase) ---------- */
function formCodigo(id) {
  return `<form class="form-cuenta form-codigo" data-codigo novalidate><label for="${id}">Tu código de alumno</label>
    <input id="${id}" name="codigo" class="inp-codigo" maxlength="11" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" aria-describedby="${id}M">
    <p class="cuenta-msg error" id="${id}M" role="alert" hidden></p><button class="btn" type="submit">Entrar en mi clase</button></form>`;
}
document.addEventListener("submit", async e => {
  const f = e.target.closest("form[data-codigo]"); if (!f) return;
  e.preventDefault();
  const b = f.querySelector("button"), m = f.querySelector(".cuenta-msg"); b.disabled = true; m.hidden = true;
  const err = await entrarClase(f.codigo.value);
  b.disabled = false;
  if (err) { m.textContent = err; m.hidden = false; f.codigo.focus(); return; }
  if (vistaActual === "clase") { $("mCuenta").hidden = true; ir(); } else location.href = "/clase";
});
function tareaAlumno(t) {
  const p = P(), e = estadoTarea(t, p.tareasHechas, p.curso3);
  const plazo = !t.limite ? "Sin fecha de entrega" : `Entrega: ${fechaLimite(t.limite)}`;
  return `<article class="card tarea${e.hecha ? " hecha" : ""}"><div class="card-cab"><div><h3>${esc(t.titulo)}</h3>
      <p class="nota">${plazo}${e.tarde ? ` · <b class="tarde">${e.hecha ? "terminada fuera de plazo" : "fuera de plazo"}</b>` : ""}</p></div>
      <span class="estado ${e.hecha ? "ok" : ""}">${e.hecha ? "Terminada" : `${e.n} de ${e.total}`}</span></div>
    ${t.nota ? `<p class="tarea-nota">${esc(t.nota)}</p>` : ""}
    <ul class="tarea-items">${e.items.map(i => {
      const u = unidadRef(i.ref), av = u && !i.ok ? ` · ${u.niveles.filter(l => hechoCurso(p.curso3, l.id)).length} de ${u.niveles.length} niveles` : "";
      return `<li class="${i.ok ? "ok" : ""}"><span class="marca-ok" aria-hidden="true">${i.ok ? "✓" : ""}</span><a href="${urlRef(i.ref, p, t)}">${esc(nombreRef(i.ref))}</a><small>${i.ref === EXAMEN_REF ? resumenIntentos(t) : i.ok ? "Hecho" + (i.ppm ? ` · ${i.ppm} ppm` : "") : "Pendiente" + av}</small></li>`;
    }).join("")}</ul></article>`;
}
RUTAS.clase = () => {
  const el = $("claseBody");
  if (exEnCurso) return; // examen.js: se está escribiendo una prueba calificable
  if (enClase() && exId()) { if (!el.querySelector(".ex-res")) pintarExamen(el); return; }
  if (!enClase()) {
    if (el.querySelector("form")) return;
    el.innerHTML = `<h1>Entra en tu clase</h1><p class="lead">Escribe el código que te ha dado tu profesor. No necesitas correo ni contraseña.</p>
      <div class="card clase-entrar">${formCodigo("clCod")}</div>
      <p class="nota">El código es personal: no lo compartas. ¿Eres profesor? <a href="/profesores">Crea tu clase gratis</a>.</p>`;
    $("clCod").focus({ preventScroll: true });
    return;
  }
  const p = P(), T = BD.clase.tareas || [], est = t => estadoTarea(t, p.tareasHechas, p.curso3).hecha;
  const pend = T.filter(t => !est(t)).sort(porFecha), hechas = T.filter(est), act = nivelActual(p);
  const prac = p.tests.filter(t => t.tipo === "practica");
  el.innerHTML = `<div class="cabecera"><div><p class="miga">${esc(BD.clase.clase)}</p><h1>Hola, ${esc(BD.clase.nombre)}</h1></div>
      ${BD.clase.prueba ? "" : `<button class="btn ghost" data-cl="salir">Salir de la clase</button>`}</div>
    ${BD.clase.pendiente && clFallo ? `<p class="aviso-libre">Sin conexión con la clase. Puedes seguir: se guardará cuando vuelva internet.</p>` : ""}
    ${pend.length ? `<h2>Tareas pendientes (${pend.length})</h2>${hechas.length ? `<p class="nota">Ya has terminado ${hechas.length} de ${T.length}.</p>` : ""}${pend.map(tareaAlumno).join("")}`
      : T.length ? cajaHecha("Has terminado todas tus tareas", `${T.length === 1 ? "La única tarea de tu clase está hecha" : `Las ${T.length} tareas de tu clase están hechas`}. No tienes que hacer nada más hasta que tu profesor ponga otra.`)
      : `<h2>Todavía no hay tareas</h2><p class="vacio-txt">Cuando tu profesor ponga una, aparecerá aquí.</p>`}
    <h2 class="cl-sep">Por tu cuenta</h2><p class="nota">Esto no es tarea: puedes hacerlo si quieres seguir practicando.</p>
    <div class="res-btns cl-atajos"><a class="btn ghost" href="/curso-mecanografia${enlaceNivel(act, p)}">Continuar el curso: unidad ${act.m}, ${act.jefe ? "examen" : "nivel " + act.s}</a><a class="btn ghost" href="/test-de-mecanografia">Hacer una prueba</a><a class="btn ghost" href="/juegos-de-mecanografia">Juegos</a></div>
    <div class="tiles cl-tiles">${[[`${nivelesHechos(p)}/${NIVELES.length}`, "niveles del curso"], [Math.max(0, ...prac.map(t => t.ppm)) || "–", "mejor velocidad (ppm)"], [fmtTiempo(p.tiempo), "de práctica"]].map(([b, s]) => `<div class="tile"><b>${esc(b)}</b><span>${s}</span></div>`).join("")}</div>
    ${hechas.length ? `<details class="cl-hechas"${pend.length ? "" : " open"}><summary>Tareas terminadas (${hechas.length})</summary>${hechas.map(tareaAlumno).join("")}</details>` : ""}
    <p class="nota">${BD.clase.prueba ? "Esto es lo que lee cada alumno: " : ""}Tu profesor ve tus tareas, tus resultados y las letras en las que más te equivocas. Si usas un ordenador compartido, pulsa «Salir de la clase» al terminar.</p>`;
};
document.addEventListener("click", e => {
  if (!enClase()) return;
  if (e.target.closest("[data-cl=salir]")) salirClase();
  if (e.target.closest("[data-cl=de-cero]")) confirmar("¿Empezar de cero? Se borrará solo lo que has hecho tú como alumno de prueba.", probarDeCero);
});
marcarModo();
