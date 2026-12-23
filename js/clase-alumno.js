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
let clReintento = null, clSync = null, clEnCurso = false, clOtra = false, clFallo = false;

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
   "3" = la unidad 3 entera · "3-2" = un nivel · "t60" = una prueba de práctica de 60 s hecha después de asignarla */
const PRUEBA_REF = { t60: ["Prueba de 1 minuto", "/test-de-mecanografia-1-minuto"], t180: ["Prueba de 3 minutos", "/test-de-mecanografia-3-minutos"], t300: ["Prueba de 5 minutos", "/test-de-mecanografia-5-minutos"] };
const unidadRef = ref => /^\d+$/.test(ref) ? MUNDOS[+ref - 1] : null;
function nombreRef(ref) {
  if (PRUEBA_REF[ref]) return PRUEBA_REF[ref][0];
  const u = unidadRef(ref), l = u ? null : nivelPorId(ref);
  return u ? `Unidad ${u.id} completa: ${u.t}` : l ? `Unidad ${l.m}, ${l.jefe ? "examen" : `nivel ${l.s}`}: ${l.t}` : "Ejercicio retirado";
}
const hechoCurso = (curso3, id) => { const c = curso3 && curso3[id]; return !!(c && c.hecho === true); };
function refHecha(ref, curso3) {
  const u = unidadRef(ref);
  return u ? u.niveles.every(l => hechoCurso(curso3, l.id)) : hechoCurso(curso3, ref);
}
function urlRef(ref, p) {
  if (PRUEBA_REF[ref]) return PRUEBA_REF[ref][1];
  const u = unidadRef(ref);
  if (!u) return "/curso-mecanografia#nivel-" + ref;
  const sig = u.niveles.find(l => !hechoCurso(p.curso3, l.id));
  return "/curso-mecanografia" + (sig && sig.s > 1 ? "#nivel-" + sig.id : "#unidad-" + ref);
}
/* Estado de una tarea para un alumno (lo usan el alumno y el panel del profesor). Los datos del alumno
   llegan del servidor sin validar: aquí todo se convierte a número. */
function estadoTarea(t, hechas, curso3) {
  const h = (hechas && hechas[t.id]) || {};
  const items = t.refs.map(ref => {
    const x = Array.isArray(h[ref]) ? h[ref] : null, ok = !!x || !PRUEBA_REF[ref] && refHecha(ref, curso3);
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
      if (PRUEBA_REF[ref]) {
        p.tests.forEach(x => {
          if (x.tipo !== "practica" || x.modo !== ref || x.d < t.creada || x.pausa || x.sinTildes || x.acc < 85) return;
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
async function entrarClase(codigo) {
  codigo = limpiarCodigo(codigo);
  if (codigo.length !== 8) return "El código tiene 8 letras y números.";
  let r;
  try { r = await rpcCl("cl_entrar", { p_codigo: codigo }); }
  catch (e) { return navigator.onLine ? "No se ha podido conectar. Inténtalo de nuevo en unos segundos." : "No hay conexión a internet."; }
  if (r.error) return ERR_CLASE[r.error] || "No se ha podido entrar en la clase.";
  if (BD.clase && BD.clase.id !== r.id) { if (BD.clase.pendiente) await subirClase(); quitarClase(); }
  const id = idAlumno(r.id);
  BD.clase = { codigo, id: r.id, nombre: r.nombre, clase: r.clase, version: r.version, tareas: r.tareas };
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
  const salir = () => { quitarClase(); $("mAjustes").hidden = true; if (vistaActual === "clase") ir(); else location.href = "/clase"; };
  if (BD.clase && BD.clase.pendiente) confirmar("No hay conexión y lo último que has hecho no se ha guardado en tu clase. Si sales ahora, se perderá. ¿Salir de todos modos?", salir);
  else salir();
}
/* Se llama desde alGuardar() cada vez que cambia el progreso en modo alumno */
function alGuardarClase() {
  const nuevas = revisarTareas(P());
  BD.clase.pendiente = true; Almacen.guardar(BD);
  if (nuevas.length) setTimeout(() => aviso(`<span>✓</span><span><b>Tarea terminada</b><br>${esc(nuevas.map(t => t.titulo).join(", "))}</span>`), 600);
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
    clEnCurso = false; Almacen.guardar(BD); pintarUsuario();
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
function marcarModo() { document.body.classList.toggle("en-clase", enClase()); pintarMenu(); }
function pintarMenu() {
  const a = $("navClase"), [txt, href, v] = enClase() ? ["Mi clase", "/clase", "clase"] : esProfesor() ? ["Mis clases", "/mis-clases", "clases"] : ["Profesores", "/profesores", "profesores"];
  const n = tareasPendientes(), on = v === vistaActual || v === "profesores" && document.body.dataset.profesores === "1";
  document.body.classList.toggle("con-rol", v !== "profesores");
  a.href = href; a.dataset.v = v; a.classList.toggle("on", on);
  if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  a.innerHTML = txt + (n ? ` <span class="nav-num"><span class="sr">, tareas pendientes: </span>${n}</span>` : "");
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
      return `<li class="${i.ok ? "ok" : ""}"><span class="marca-ok" aria-hidden="true">${i.ok ? "✓" : ""}</span><a href="${urlRef(i.ref, p)}">${esc(nombreRef(i.ref))}</a><small>${i.ok ? "Hecho" + (i.ppm ? ` · ${i.ppm} ppm` : "") : "Pendiente" + av}</small></li>`;
    }).join("")}</ul></article>`;
}
RUTAS.clase = () => {
  const el = $("claseBody");
  if (!enClase()) {
    if (el.querySelector("form")) return;
    el.innerHTML = `<h1>Entra en tu clase</h1><p class="lead">Escribe el código que te ha dado tu profesor. No necesitas correo ni contraseña.</p>
      <div class="card clase-entrar">${formCodigo("clCod")}</div>
      <p class="nota">El código es personal: no lo compartas. ¿Eres profesor? <a href="/profesores">Crea tu clase gratis</a>.</p>`;
    $("clCod").focus({ preventScroll: true });
    return;
  }
  const p = P(), T = BD.clase.tareas || [], est = t => estadoTarea(t, p.tareasHechas, p.curso3).hecha;
  const orden = (a, b) => (a.limite || "9999").localeCompare(b.limite || "9999");
  const pend = T.filter(t => !est(t)).sort(orden), hechas = T.filter(est), act = nivelActual(p);
  const prac = p.tests.filter(t => t.tipo === "practica");
  el.innerHTML = `<div class="cabecera"><div><p class="miga">${esc(BD.clase.clase)}</p><h1>Hola, ${esc(BD.clase.nombre)}</h1></div>
      <button class="btn ghost" data-cl="salir">Salir de la clase</button></div>
    ${BD.clase.pendiente && clFallo ? `<p class="aviso-libre">Sin conexión con la clase. Puedes seguir: se guardará cuando vuelva internet.</p>` : ""}
    <h2>${pend.length ? `Tareas pendientes (${pend.length})` : "No tienes tareas pendientes"}</h2>
    ${pend.map(tareaAlumno).join("") || `<p class="vacio-txt">Mientras tanto, puedes seguir el curso o hacer una prueba.</p>`}
    <h2 class="cl-sep">Sigue por tu cuenta</h2>
    <div class="res-btns cl-atajos"><a class="btn" href="/curso-mecanografia${enlaceNivel(act, p)}">Continuar el curso: unidad ${act.m}, ${act.jefe ? "examen" : "nivel " + act.s}</a><a class="btn ghost" href="/test-de-mecanografia">Hacer una prueba</a><a class="btn ghost" href="/juegos-de-mecanografia">Juegos</a></div>
    <div class="tiles cl-tiles">${[[`${nivelesHechos(p)}/${NIVELES.length}`, "niveles del curso"], [Math.max(0, ...prac.map(t => t.ppm)) || "–", "mejor velocidad (ppm)"], [fmtTiempo(p.tiempo), "de práctica"]].map(([b, s]) => `<div class="tile"><b>${esc(b)}</b><span>${s}</span></div>`).join("")}</div>
    ${hechas.length ? `<details class="cl-hechas"><summary>Tareas terminadas (${hechas.length})</summary>${hechas.map(tareaAlumno).join("")}</details>` : ""}
    <p class="nota">Tu profesor ve tus tareas, tus resultados y las letras en las que más te equivocas. Si usas un ordenador compartido, pulsa «Salir de la clase» al terminar.</p>`;
};
document.addEventListener("click", e => { if (e.target.closest("[data-cl=salir]") && enClase()) salirClase(); });
marcarModo();
