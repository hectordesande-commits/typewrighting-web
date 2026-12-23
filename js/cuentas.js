/* =========================================================
   CUENTAS OPCIONALES Y SINCRONIZACIÓN (Supabase)
   - Sin cuenta, todo funciona igual: el progreso vive en el navegador.
   - Con cuenta (email + contraseña o Google), el perfil se copia en
     la tabla "progreso" de Supabase y se mezcla con el de otros
     dispositivos. Sin conexión se sigue guardando en local y se sube
     al volver la conexión.
   - La librería de Supabase (js/vendor/supabase.js, 220 KB) solo se
     descarga si el usuario tiene sesión o abre "Entrar".
   - Se activa rellenando js/config.js.
   ========================================================= */
const NUBE_ACTIVA = !!(typeof CONFIG !== "undefined" && CONFIG.supabaseUrl && CONFIG.supabaseKey);
const CLAVE_SESION = "typewrighting-sesion";
const URL_BASE = location.origin + (vistaDeRuta() !== null ? "/" : location.pathname); // la vuelta de Supabase siempre a la portada; luego se recupera la página
let sb = null, cargandoLib = null, sesion = null;
let syncEstado = "ok", syncUltima = 0, syncEnCurso = false, syncOtraVez = false, syncT = null, cambios = 0;

/* ---------- Perfiles locales ---------- */
const idCuenta = uid => "u_" + uid;
function idInvitado() {
  let id = Object.keys(BD.perfiles).find(k => !/^[uc]_/.test(k));
  if (!id) { id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); BD.perfiles[id] = Almacen.perfilVacio("Invitado"); }
  return id;
}
const tieneProgreso = p => !!p && (p.tests.length > 0 || nivelesHechos(p) > 0 || Object.keys(p.records).length > 0 || Object.keys(p.juegos).length > 0);
function invitadoVacio(antes) { const v = Almacen.perfilVacio("Invitado"); v.prefs = antes && antes.prefs || {}; return v; }
function resumenProgreso(p) {
  const n = nivelesHechos(p), t = p.tests.length, partes = [];
  if (n) partes.push(`${n} ${n === 1 ? "nivel superado" : "niveles superados"}`);
  if (t) partes.push(`${t} ${t === 1 ? "ejercicio" : "ejercicios"}`);
  return partes.join(" y ");
}

/* ---------- Mezcla de dos perfiles ----------
   sumar=false (sincronizar el mismo usuario entre dispositivos): nunca
   cuenta dos veces lo mismo; se queda con lo mejor de cada lado.
   sumar=true (pasar el progreso de invitado a la cuenta): suma tiempo
   y pulsaciones, porque son datos distintos. */
function fusionar(a, b, sumar) {
  a = Object.assign(Almacen.perfilVacio(""), a || {}); b = Object.assign(Almacen.perfilVacio(""), b || {});
  if (!sumar && (a.reinicio || 0) !== (b.reinicio || 0)) {
    // Alguien pulsó "Borrar todo mi progreso": el lado anterior al borrado solo aporta lo que hizo después
    const [viejo, nuevo] = (a.reinicio || 0) < (b.reinicio || 0) ? [a, b] : [b, a];
    const tests = viejo.tests.filter(t => t.d > nuevo.reinicio);
    const resto = Object.assign(Almacen.perfilVacio(""), { tests, dias: tests.map(t => hoy(new Date(t.d))), prefs: viejo.prefs });
    if (viejo === a) a = resto; else b = resto;
  }
  const r = Object.assign(Almacen.perfilVacio(a.nombre || b.nombre, a.email || b.email), b, a);
  r.reinicio = sumar ? a.reinicio || 0 : Math.max(a.reinicio || 0, b.reinicio || 0);
  const vistos = new Map();
  [...b.tests, ...a.tests].forEach(t => vistos.set(`${t.d}|${t.tipo}`, t));
  r.tests = [...vistos.values()].sort((x, y) => x.d - y.d).slice(-400);
  r.dias = [...new Set([...a.dias, ...b.dias])].sort();
  const maxObj = (x, y) => { const o = Object.assign({}, y); for (const k in x) o[k] = Math.max(x[k] || 0, o[k] || 0); return o; };
  r.records = maxObj(a.records, b.records);
  r.juegos = maxObj(a.juegos, b.juegos);
  r.logros = {};
  for (const k of new Set([...Object.keys(a.logros), ...Object.keys(b.logros)])) r.logros[k] = Math.min(a.logros[k] || Infinity, b.logros[k] || Infinity);
  r.retos = Object.assign({}, b.retos);
  for (const k in a.retos) if (!r.retos[k] || a.retos[k].ppm > r.retos[k].ppm) r.retos[k] = a.retos[k];
  r.curso = Object.assign({}, b.curso, a.curso);
  // curso2 = curso anterior (se conserva para migrarlo); curso3 = curso actual por dedos
  const peso = c => (c.hecho ? 1e6 : 0) + (c.estrellas || 0) * 1e4 + (c.ronda || 0) * 100;
  for (const clave of ["curso2", "curso3"]) {
  const A = a[clave] || {}, B = b[clave] || {}, R = r[clave] = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const x = A[k], y = B[k];
    if (!x || !y) { R[k] = Object.assign({}, x || y); continue; }
    const top = peso(x) >= peso(y) ? x : y;
    R[k] = Object.assign({}, top, {
      hecho: !!(x.hecho || y.hecho), estrellas: Math.max(x.estrellas || 0, y.estrellas || 0),
      ppm: Math.max(x.ppm || 0, y.ppm || 0), acc: Math.max(x.acc || 0, y.acc || 0),
      intentos: sumar ? (x.intentos || 0) + (y.intentos || 0) : Math.max(x.intentos || 0, y.intentos || 0)
    });
    if (x.migrado && y.migrado) R[k].migrado = true; else delete R[k].migrado;
  }
  }
  r.desbloq = Math.max(a.desbloq || 1, b.desbloq || 1);
  r.desbloq2 = Math.max(a.desbloq2 || 0, b.desbloq2 || 0);
  r.desbloq3 = Math.max(a.desbloq3 || 0, b.desbloq3 || 0);
  r.tareasHechas = {}; // tareas de clase (clase-alumno.js): se unen las de los dos lados
  for (const o of [b.tareasHechas || {}, a.tareasHechas || {}]) for (const k in o) {
    const R = r.tareasHechas[k] = r.tareasHechas[k] || {};
    for (const ref in o[k]) if (!R[ref] || o[k][ref][1] > R[ref][1]) R[ref] = o[k][ref];
  }
  delete r.migrado2; // la mezcla puede traer avance antiguo de otro dispositivo: se vuelve a migrar
  r.nivelHecho = !!(a.nivelHecho || b.nivelHecho);
  r.teclas = {};
  for (const k of new Set([...Object.keys(a.teclas), ...Object.keys(b.teclas)])) {
    const x = a.teclas[k] || [0, 0], y = b.teclas[k] || [0, 0];
    r.teclas[k] = sumar ? [x[0] + y[0], x[1] + y[1]] : (x[0] >= y[0] ? x : y).slice();
  }
  r.tiempo = sumar ? (a.tiempo || 0) + (b.tiempo || 0) : Math.max(a.tiempo || 0, b.tiempo || 0);
  r.textos = [...new Map([...b.textos, ...a.textos].map(t => [JSON.stringify(t), t])).values()];
  r.certNombre = a.certNombre || b.certNombre || "";
  const fins = [a.cursoFin, b.cursoFin].filter(Boolean); // fecha de fin de curso: la primera
  if (fins.length) r.cursoFin = Math.min(...fins); else delete r.cursoFin;
  // Preferencias: las más recientes. Al pasar lo de invitado a la cuenta mandan las de la cuenta: si no, se perdería
  // el rol de profesor o la decisión de salir del ranking por haber cambiado el tema antes de iniciar sesión
  const conPrefs = p => !!p.prefs && Object.keys(p.prefs).length > 0;
  r.prefs = sumar ? (conPrefs(a) ? a.prefs : b.prefs || {}) : ((b.prefs && b.prefs.t) || 0) > ((a.prefs && a.prefs.t) || 0) ? b.prefs : a.prefs || {};
  return r;
}

/* ---------- Librería de Supabase (carga bajo demanda) ---------- */
function cargarLib() {
  if (sb) return Promise.resolve(sb);
  if (cargandoLib) return cargandoLib;
  cargandoLib = new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "js/vendor/supabase.js"; s.onload = ok;
    s.onerror = () => { s.remove(); cargandoLib = null; ko(new Error("No se pudo cargar")); };
    document.head.appendChild(s);
  }).then(() => {
    sb = supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, {
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: CLAVE_SESION }
    });
    // No llamar a Supabase dentro del aviso de cambio de sesión (lo bloquea): se hace en el siguiente ciclo
    sb.auth.onAuthStateChange((ev, s) => setTimeout(() => alCambiarSesion(ev, s), 0));
    return sb;
  });
  return cargandoLib;
}
const vieneDeEnlace = () => /[?&](code|error_description|error)=/.test(location.search);
function limpiarUrl() {
  if (!location.search) return;
  const antes = location.pathname + location.hash, vuelta = sessionStorage.getItem("tw-volver") || vueltaInvitacion() || antes;
  sessionStorage.removeItem("tw-volver");
  history.replaceState(null, "", vuelta.startsWith("/") ? vuelta : location.pathname + vuelta);
  if (vuelta !== antes) ir();
}

async function alCambiarSesion(ev, s) {
  if (ev === "PASSWORD_RECOVERY") { sesion = s; limpiarUrl(); abrirCuenta("nueva"); return; }
  if (s && s.user) {
    sesion = s;
    if (!BD.cuenta || BD.cuenta.uid !== s.user.id) await entrar(s.user);
    else {
      if (BD.cuenta.caducada) { delete BD.cuenta.caducada; Almacen.guardar(BD); }
      if (ev === "INITIAL_SESSION" || ev === "SIGNED_IN") sincronizar();
    }
    if (vieneDeEnlace()) limpiarUrl();
    pintarUsuario();
    if (typeof sesionGrupos === "function" && ev === "SIGNED_IN") sesionGrupos();
    if (EN_SEMANAL) pintarSemanal();
    if (typeof sincronizarAliasRk === "function" && (ev === "SIGNED_IN" || ev === "INITIAL_SESSION")) sincronizarAliasRk(); // alias del ranking elegido al crear la cuenta
    if (typeof sincronizarNl === "function" && (ev === "SIGNED_IN" || ev === "INITIAL_SESSION")) sincronizarNl(); // newsletter (newsletter.js)
    return;
  }
  sesion = null;
  if (ev === "INITIAL_SESSION") {
    const p = new URLSearchParams(location.search);
    const nl = typeof enPaginaNl === "function" && enPaginaNl(); // enlace de la newsletter (newsletter.js)
    if (p.get("error_description")) nl ? estadoPaginaNl("<p><b>El enlace ha caducado o ya se usó.</b> Vuelve a escribir tu correo abajo y te enviaremos otro.</p>") : aviso(`No se ha podido iniciar sesión: ${esc(p.get("error_description"))}`);
    else if (p.get("code")) { if (nl) nlEnlaceSinSesion(); else { aviso("Tu correo está confirmado. Inicia sesión con tu correo electrónico y tu contraseña."); abrirCuenta("entrar"); } }
    if (vieneDeEnlace()) limpiarUrl();
    if (BD.cuenta && !BD.cuenta.caducada) { BD.cuenta.caducada = true; Almacen.guardar(BD); }
  }
  pintarUsuario();
}

/* ---------- Entrar: el progreso de invitado pasa a la cuenta ---------- */
async function entrar(user) {
  if (BD.cuenta && BD.cuenta.uid !== user.id) delete BD.perfiles[idCuenta(BD.cuenta.uid)];
  const id = idCuenta(user.id), inv = idInvitado();
  const nombre = (user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) || (user.email || "").split("@")[0];
  const perfil = BD.perfiles[id] || Almacen.perfilVacio(nombre, user.email);
  Object.assign(perfil, { nombre, email: user.email || "", invitado: false });
  if (!perfil.prefs || !perfil.prefs.t) perfil.prefs = Object.assign({}, BD.perfiles[inv].prefs, { t: 0 }); // conserva tema, teclado… en cuentas nuevas; si la cuenta ya tiene las suyas, ganan (t: 0)
  BD.perfiles[id] = perfil;
  BD.cuenta = { uid: user.id, email: user.email || "" };
  const migrar = tieneProgreso(BD.perfiles[inv]);
  if (migrar) BD.cuenta.migrar = inv;
  const texto = migrar ? resumenProgreso(BD.perfiles[inv]) : "";
  if (!BD.clase) BD.activo = id;
  Almacen.guardar(BD);
  if (!$("cuentaBody").querySelector("form[data-c=nueva]")) $("mCuenta").hidden = true; // no cerrar si está eligiendo contraseña nueva
  await sincronizar();
  aviso(`<span>✓</span><span><b>Has iniciado sesión como ${esc(user.email || nombre)}</b><br>${texto ? `Tu progreso (${esc(texto)}) se ha guardado en tu cuenta.` : "Tu progreso se guarda en tu cuenta."}</span>`);
  let pidio = false; try { pidio = sessionStorage.getItem("tw-rol") === "profesor"; sessionStorage.removeItem("tw-rol"); } catch (e) {}
  if ((pidio || (user.user_metadata || {}).rol === "profesor") && BD.cuenta) {
    const primera = !esProfesor(); marcarProfesor();
    if ((pidio || primera) && vistaActual !== "clases") { location.href = "/mis-clases"; return; }
  }
  aplicarPrefs(); refrescarVista();
}
/* Repinta la sección actual sin cortar un ejercicio en marcha */
function refrescarVista() {
  if (motor && motor.empezado && !motor.fin) return;
  if (typeof juego !== "undefined" && juego.activo) return;
  ir();
}

/* ---------- Sincronización ---------- */
async function sincronizar() {
  if (!NUBE_ACTIVA || !BD.cuenta || !sesion) return;
  if (syncEnCurso) { syncOtraVez = true; return; }
  if (!navigator.onLine) { ponerEstado("offline"); return; }
  syncEnCurso = true; ponerEstado("sync");
  const uid = BD.cuenta.uid, id = idCuenta(uid), version = cambios;
  try {
    const { data, error } = await sb.from("progreso").select("datos").eq("user_id", uid).maybeSingle();
    if (error) throw error;
    let mezcla = data && data.datos ? fusionar(BD.perfiles[id], data.datos, false) : fusionar(BD.perfiles[id], null, false);
    const inv = BD.cuenta.migrar;
    if (inv && BD.perfiles[inv]) mezcla = fusionar(mezcla, BD.perfiles[inv], true);
    Object.assign(mezcla, { nombre: BD.perfiles[id].nombre, email: BD.cuenta.email, invitado: false });
    const { error: e2 } = await sb.from("progreso").upsert({ user_id: uid, datos: mezcla });
    if (e2) throw e2;
    if (!BD.cuenta || BD.cuenta.uid !== uid) return; // cerró sesión mientras tanto
    if (inv && BD.perfiles[inv]) { BD.perfiles[inv] = invitadoVacio(BD.perfiles[inv]); delete BD.cuenta.migrar; }
    // Lo que haya cambiado durante la espera se conserva: se vuelve a mezclar sobre el mismo objeto
    const actual = BD.perfiles[id], antesTests = actual.tests.length, antesNiv = nivelesHechos(actual);
    const final = fusionar(actual, mezcla, false);
    for (const k in final) actual[k] = final[k];
    delete BD.cuenta.pendiente; syncUltima = Date.now(); BD.cuenta.ultima = syncUltima;
    Almacen.guardar(BD); ponerEstado("ok");
    if (cambios !== version) syncOtraVez = true;
    if (actual.tests.length !== antesTests || nivelesHechos(actual) !== antesNiv) { aplicarPrefs(); refrescarVista(); }
  } catch (e) {
    console.warn("Sincronización:", e);
    if (BD.cuenta) { BD.cuenta.pendiente = true; Almacen.guardar(BD); }
    ponerEstado(navigator.onLine ? "error" : "offline");
  } finally {
    syncEnCurso = false;
    if (syncOtraVez) { syncOtraVez = false; programarSync(1500); }
  }
}
function programarSync(ms) { clearTimeout(syncT); syncT = setTimeout(sincronizar, ms); }
/* Se llama desde guardar() (app.js) cada vez que cambia algo */
function alGuardar() {
  if (BD.clase) { alGuardarClase(); return; } // alumno de una clase: se guarda en la clase
  cambios++;
  if (!BD.cuenta || !NUBE_ACTIVA) return;
  if (!BD.cuenta.pendiente) { BD.cuenta.pendiente = true; Almacen.guardar(BD); }
  programarSync(4000);
}
function ponerEstado(e) { syncEstado = e; pintarUsuario(); if (!$("mAjustes").hidden) pintarCuentaAjustes(); }
window.addEventListener("online", () => { if (BD.cuenta) { if (!sb) iniciarCuentas(); else sincronizar(); } });
window.addEventListener("offline", () => { if (BD.cuenta) ponerEstado("offline"); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && BD.cuenta && sesion && Date.now() - syncUltima > 60000) sincronizar();
});

/* ---------- Acciones de cuenta ---------- */
const ERRORES = {
  invalid_credentials: "El correo electrónico o la contraseña no son correctos.",
  email_not_confirmed: "Antes de iniciar sesión, abre el enlace que te hemos enviado por correo para confirmar la cuenta.",
  user_already_exists: "Ya existe una cuenta con ese correo electrónico. Intenta iniciar sesión.",
  email_exists: "Ya existe una cuenta con ese correo electrónico. Intenta iniciar sesión.",
  weak_password: "La contraseña es demasiado débil. Usa al menos 8 caracteres mezclando letras y números.",
  over_email_send_rate_limit: "Se han enviado demasiados correos. Espera unos minutos y vuelve a intentarlo.",
  over_request_rate_limit: "Demasiados intentos seguidos. Espera un minuto.",
  signup_disabled: "Ahora mismo no se pueden crear cuentas nuevas.",
  same_password: "La nueva contraseña tiene que ser distinta de la anterior.",
  email_address_invalid: "La dirección de correo electrónico no es válida.",
  email_address_not_authorized: "Ahora mismo no podemos enviar el correo de confirmación. Usa «Continuar con Google» o inténtalo de nuevo más tarde.",
  unexpected_failure: "No se ha podido enviar el correo de confirmación. Usa «Continuar con Google» o inténtalo de nuevo más tarde."
};
function textoError(e) {
  if (!navigator.onLine) return "No hay conexión a internet.";
  if (e && ERRORES[e.code]) return ERRORES[e.code];
  if (e && /invalid login/i.test(e.message || "")) return ERRORES.invalid_credentials;
  if (e && /not confirmed/i.test(e.message || "")) return ERRORES.email_not_confirmed;
  if (e && /not authorized|sending .*email/i.test(e.message || "")) return ERRORES.email_address_not_authorized;
  return "Se ha producido un error. Inténtalo de nuevo en unos instantes." + (e && e.message ? ` (${e.message})` : "");
}
async function conLib(fn) {
  try { await cargarLib(); } catch (e) { mensajeCuenta("No se ha podido conectar. Revisa tu conexión a internet.", true); return; }
  return fn();
}
async function accionCuenta(tipo, f) {
  const email = f.email ? f.email.value.trim() : "", pass = f.pass ? f.pass.value : "";
  const boton = f.querySelector("button[type=submit]");
  if ((tipo === "crear" || tipo === "nueva") && pass.length < 8) { mensajeCuenta("La contraseña debe tener al menos 8 caracteres.", true); return; }
  /* Ranking: casilla y alias del alta (se guardan en los datos del usuario; ranking.js los aplica al iniciar sesión) */
  const rkAcepto = !!(f.rkAcepto && f.rkAcepto.checked), rkAlias = f.rkAlias ? f.rkAlias.value.trim().replace(/\s+/g, " ") : "";
  const rolProf = rolCuenta === "profesor";
  if (tipo === "entrar" || tipo === "crear") try { rolProf ? sessionStorage.setItem("tw-rol", "profesor") : sessionStorage.removeItem("tw-rol"); } catch (e) {}
  const datosAlta = f.rkAlias ? { rk_acepto: rkAcepto, rk_alias: rkAcepto ? rkAlias : null } : {};
  if (rolProf) datosAlta.rol = "profesor";
  if (f.nlAcepto && f.nlAcepto.checked) datosAlta.newsletter = true; // la base de datos la da de alta al confirmar el correo (supabase-newsletter.sql)
  if (tipo === "crear" && rkAcepto && typeof motivoAlias === "function" && motivoAlias(rkAlias)) { mensajeCuenta(motivoAlias(rkAlias), true); return; }
  if (boton) { boton.disabled = true; boton.dataset.txt = boton.textContent; boton.textContent = "Espera, por favor…"; }
  mensajeCuenta("");
  await conLib(async () => {
    let r;
    if (tipo === "entrar") r = await sb.auth.signInWithPassword({ email, password: pass });
    if (tipo === "crear") r = await sb.auth.signUp({ email, password: pass, options: { emailRedirectTo: URL_BASE, data: datosAlta } });
    if (tipo === "olvido") r = await sb.auth.resetPasswordForEmail(email, { redirectTo: URL_BASE });
    if (tipo === "nueva") r = await sb.auth.updateUser({ password: pass });
    if (r.error) { mensajeCuenta(textoError(r.error), true); return; }
    if (tipo === "crear") medir("cuenta-creada", { via: "email" });
    if (tipo === "crear" && !r.data.session) pintarCuenta("enviado", email);
    if (tipo === "olvido") pintarCuenta("enviado-olvido", email);
    if (tipo === "nueva") { $("mCuenta").hidden = true; aviso("✓ Contraseña cambiada."); if (!BD.cuenta && sesion) entrar(sesion.user); }
  });
  if (boton && boton.isConnected) { boton.disabled = false; boton.textContent = boton.dataset.txt; }
}
async function entrarGoogle() {
  sessionStorage.setItem("tw-volver", rolCuenta === "profesor" ? "/mis-clases" : location.pathname + location.hash);
  if (rolCuenta === "profesor") sessionStorage.setItem("tw-rol", "profesor"); else sessionStorage.removeItem("tw-rol");
  if (typeof medir === "function") medir("google-pulsado");
  await conLib(async () => {
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: URL_BASE } });
    if (error) mensajeCuenta(textoError(error), true);
  });
}
function salirLocal() {
  if (BD.cuenta) delete BD.perfiles[idCuenta(BD.cuenta.uid)];
  BD.cuenta = null; sesion = null; if (!BD.clase) BD.activo = idInvitado();
  Almacen.guardar(BD); aplicarPrefs(); pintarUsuario(); $("mAjustes").hidden = true; ir();
  if (typeof pintarCajasNl === "function") { nlEstadoCache = undefined; pintarCajasNl(); }
}
async function cerrarSesion() {
  if (BD.cuenta && BD.cuenta.pendiente) await sincronizar();
  const pend = BD.cuenta && BD.cuenta.pendiente;
  confirmar(pend ? "Hay progreso pendiente de sincronizar porque no hay conexión. Si cierras sesión ahora, se perderá. ¿Cerrar sesión de todos modos?"
    : "Tu progreso está guardado en tu cuenta. En este navegador comenzarás de nuevo como invitado. ¿Cerrar sesión?", async () => {
    try { if (sb) await sb.auth.signOut({ scope: "local" }); } catch (e) {}
    salirLocal(); aviso("Has cerrado sesión.");
  });
}
function borrarCuenta() {
  confirmar("Se borrarán tu cuenta, todo tu progreso guardado en la nube y, si eres profesor, tus clases con los datos de tus alumnos. No se puede deshacer. ¿Borrar la cuenta?", async () => {
    await conLib(async () => {
      const { error } = await sb.rpc("borrar_mi_cuenta");
      if (error) { aviso(textoError(error)); return; }
      try { await sb.auth.signOut({ scope: "local" }); } catch (e) {}
      salirLocal(); aviso("Tu cuenta y tus datos se han borrado.");
    });
  });
}
function descargarDatos() {
  const datos = { exportado: new Date().toISOString(), web: "https://www.typewrighting.es", cuenta: BD.cuenta ? { email: BD.cuenta.email } : null, progreso: P() };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" }));
  a.download = `typewrighting-mis-datos-${hoy()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- Ventana de cuenta (entrar, crear, contraseña) ---------- */
/* Tres formas de entrar: para uno mismo (""), como profesor o como alumno de una clase (con código, sin cuenta) */
let rolCuenta = "";
function abrirCuenta(vista, origen, rol) {
  if (!NUBE_ACTIVA) return;
  rolCuenta = rol || "";
  if ((vista || "crear") === "crear" && typeof medir === "function") medir("cuenta-abierta", { origen: origen || "otro" });
  $("mAjustes").hidden = true;
  pintarCuenta(vista || "crear"); $("mCuenta").hidden = false;
  const i = $("cuentaBody").querySelector("input"); if (i) i.focus();
  cargarLib().catch(() => {}); // se adelanta la descarga mientras escribe
}
function mensajeCuenta(t, error) { const m = $("cuentaMsg"); if (m) { m.textContent = t; m.className = "cuenta-msg" + (error ? " error" : ""); m.hidden = !t; } }
function pintarCuenta(vista, email) {
  const b = $("cuentaBody"), inv = BD.perfiles[idInvitado()];
  const google = CONFIG.google ? `<button type="button" class="btn ghost btn-google" data-c="google"><svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continuar con Google</button><div class="separador"><span>o con tu correo</span></div>` : "";
  const campoEmail = `<label>Correo electrónico<input name="email" type="email" required autocomplete="email" value="${esc(email || "")}"></label>`;
  const msg = `<p class="cuenta-msg" id="cuentaMsg" hidden></p>`;
  const prof = rolCuenta === "profesor";
  const roles = `<div class="seg roles" role="group" aria-label="Cómo quieres entrar">${[["", "Para mí"], ["profesor", "Soy profesor"], ["alumno", "Soy alumno"]].map(([v, t]) => `<button type="button" data-rol="${v}" class="${v === rolCuenta ? "on" : ""}" aria-pressed="${v === rolCuenta}">${t}</button>`).join("")}</div>`;
  if (rolCuenta === "alumno" && (vista === "crear" || vista === "entrar")) {
    b.innerHTML = roles + `<h2>Entra en tu clase</h2><p class="nota">Con el código que te ha dado tu profesor. No necesitas correo ni contraseña.</p>${formCodigo("mCod")}`;
    return;
  }
  const vistas = {
    crear: `${roles}<h2>${prof ? "Crea tu cuenta de profesor" : "Guarda tu progreso"}</h2>
      ${prof ? `<ul class="cuenta-ventajas"><li>Crea varias clases y añade a tus alumnos sin pedirles el correo</li><li>Ponles niveles del curso y pruebas como tarea</li><li>Mira quién la ha hecho, cuándo y con qué resultado</li></ul>` : ""}<ul class="cuenta-ventajas"${prof ? " hidden" : ""}><li>${tieneProgreso(inv) ? `Lo que llevas hecho (${esc(resumenProgreso(inv))}) se pasa a la cuenta` : "Tus estadísticas, récords y niveles del curso, a salvo"}</li><li>Continúa en cualquier ordenador, tableta o móvil</li><li>Gratis y sin publicidad por correo</li></ul>
      ${google}<form class="form-cuenta" data-c="crear">${campoEmail}
      <label>Contraseña<input name="pass" type="password" required minlength="8" autocomplete="new-password" placeholder="Mínimo 8 caracteres"></label>
      ${!prof && typeof aliasSugerido === "function" ? `<div class="rk-alta"><label class="comp-acepto"><input type="checkbox" name="rkAcepto"> Quiero aparecer en el ranking online (tengo 14 años o más)</label>
      <div class="rk-alias-fila" hidden><input name="rkAlias" maxlength="20" autocomplete="off" spellcheck="false" aria-label="Alias para el ranking" value="${esc(aliasSugerido())}">
      <span class="letra-pequena">Este es tu alias. Tu mejor resultado en las pruebas de 1, 3 y 5 minutos se publicará con él. Puedes cambiarlo o salir en Ajustes.</span></div></div>` : ""}
      <label class="comp-acepto nl-alta"><input type="checkbox" name="nlAcepto"> Quiero recibir la newsletter (un correo al mes como máximo; puedo darme de baja cuando quiera)</label>${msg}
      <button class="btn" type="submit">Crear cuenta</button></form>
      <p class="letra-pequena">Al crear la cuenta aceptas el <a href="#aviso-legal" data-cerrar>aviso legal</a> y confirmas que has leído la <a href="#privacidad" data-cerrar>política de privacidad</a>. Si tienes menos de 14 años, necesitas permiso de tu madre, padre o tutor.</p>
      <p class="cambiar">¿Ya tienes cuenta? <button class="enlace" data-c="v-entrar">Iniciar sesión</button></p>`,
    entrar: `${roles}<h2>${prof ? "Acceso para profesores" : "Iniciar sesión"}</h2>
      ${google}<form class="form-cuenta" data-c="entrar">${campoEmail}
      <label>Contraseña<input name="pass" type="password" required autocomplete="current-password"></label>${msg}
      <button class="btn" type="submit">Iniciar sesión</button></form>
      <p class="cambiar"><button class="enlace" data-c="v-olvido">¿Has olvidado la contraseña?</button></p>
      <p class="cambiar">¿No tienes cuenta? <button class="enlace" data-c="v-crear">Crea una cuenta gratuita</button></p>`,
    olvido: `<h2>Recuperar la contraseña</h2>
      <p class="nota">Te enviaremos un enlace para elegir una nueva.</p>
      <form class="form-cuenta" data-c="olvido">${campoEmail}${msg}<button class="btn" type="submit">Enviar enlace</button></form>
      <p class="cambiar"><button class="enlace" data-c="v-entrar">Volver</button></p>`,
    nueva: `<h2>Elige una contraseña nueva</h2>
      <form class="form-cuenta" data-c="nueva"><label>Contraseña nueva<input name="pass" type="password" required minlength="8" autocomplete="new-password" placeholder="Mínimo 8 caracteres"></label>${msg}
      <button class="btn" type="submit">Guardar contraseña</button></form>`,
    enviado: `<h2>Revisa tu correo</h2>
      <p>Te hemos enviado un enlace a <b>${esc(email || "")}</b> para activar la cuenta. Ábrelo en este mismo navegador y accederás directamente.</p>
      <p class="nota">Llega de <b>Typewrighting</b> (administracion@typewrighting.es) con el asunto «Confirma tu correo en Typewrighting». Si no lo ves en unos minutos, revisa la carpeta de correo no deseado o de promociones. Mientras tanto, puedes seguir practicando: tu progreso no se pierde.</p>
      <div class="modal-btns"><button class="btn" data-cerrar>Entendido</button></div>`,
    "enviado-olvido": `<h2>Revisa tu correo</h2>
      <p>Si hay una cuenta con <b>${esc(email || "")}</b>, recibirás un enlace para elegir una contraseña nueva.</p>
      <div class="modal-btns"><button class="btn" data-cerrar>Entendido</button></div>`
  };
  b.innerHTML = vistas[vista] || vistas.crear;
}
$("cuentaBody").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target.closest("form"); if (f) accionCuenta(f.dataset.c, f);
});
$("cuentaBody").addEventListener("change", e => {
  if (e.target.name !== "rkAcepto") return;
  const fila = $("cuentaBody").querySelector(".rk-alias-fila"); if (fila) fila.hidden = !e.target.checked;
  if (e.target.checked && fila) fila.querySelector("input").focus();
});
$("cuentaBody").addEventListener("click", e => {
  const rb = e.target.closest("[data-rol]");
  if (rb) {
    const f = $("cuentaBody").querySelector("form"), v = f && f.dataset.c === "crear" || rb.dataset.rol === "profesor" && !(f && f.dataset.c === "entrar") ? "crear" : "entrar";
    rolCuenta = rb.dataset.rol; pintarCuenta(v); const i = $("cuentaBody").querySelector("input"); if (i) i.focus(); return;
  }
  const b = e.target.closest("[data-c]"); if (!b || b.tagName === "FORM") return;
  const c = b.dataset.c;
  if (c === "google") entrarGoogle();
  if (c.startsWith("v-")) {
    const email = $("cuentaBody").querySelector("input[name=email]");
    pintarCuenta(c.slice(2), email ? email.value : "");
    const i = $("cuentaBody").querySelector("input:not([value]), input[value='']") || $("cuentaBody").querySelector("input"); if (i) i.focus();
  }
});

/* ---------- Cabecera y sección "Tu cuenta" de Ajustes ---------- */
const TEXTO_ESTADO = { ok: "Sincronizado", sync: "Sincronizando…", offline: "Sin conexión: se guardará en tu cuenta al volver", error: "No se ha podido sincronizar; se reintentará" };
function pintarUsuario() {
  const b = $("userChip"); if (!b) return;
  if (!NUBE_ACTIVA) { b.hidden = true; return; }
  b.hidden = false;
  if (typeof pintarMenu === "function") pintarMenu();
  if (BD.clase) {
    b.className = "user";
    b.innerHTML = `<i>${esc(BD.clase.nombre[0].toUpperCase())}</i><span class="user-nombre">${esc(BD.clase.nombre)}</span>`;
    b.title = `${BD.clase.nombre} · ${BD.clase.clase}`; b.setAttribute("aria-label", "Mi clase: " + b.title); return;
  }
  if (BD.cuenta) {
    const est = BD.cuenta.caducada ? "error" : syncEstado;
    b.className = "user";
    b.innerHTML = `<i>${esc((BD.cuenta.email || "?")[0].toUpperCase())}</i><span class="sync-punto ${est}" aria-hidden="true"></span>`;
    b.title = BD.cuenta.caducada ? "Tu sesión ha caducado: vuelve a iniciar sesión" : `${BD.cuenta.email} · ${TEXTO_ESTADO[est]}`;
    b.setAttribute("aria-label", "Tu cuenta: " + b.title);
  } else {
    const hay = tieneProgreso(P());
    b.className = "btn ghost peq"; b.innerHTML = hay ? `Guardar <span class="ancho">progreso</span>` : "Acceder";
    b.dataset.vista = hay ? "crear" : "entrar";
    b.title = hay ? "Crea una cuenta gratuita para no perder tu progreso" : "Inicia sesión o crea una cuenta para guardar tu progreso"; b.removeAttribute("aria-label");
  }
}
function haceCuanto(t) {
  if (!t) return "";
  const s = (Date.now() - t) / 1000;
  return s < 60 ? "hace un momento" : s < 3600 ? `hace ${Math.round(s / 60)} min` : s < 86400 ? `hace ${Math.round(s / 3600)} h` : new Date(t).toLocaleDateString("es-ES");
}
function pintarCuentaAjustes() {
  const el = $("ajCuenta");
  if (BD.clase) { el.innerHTML = `<h3>Tu clase</h3><p class="nota">Has entrado como <b>${esc(BD.clase.nombre)}</b> en ${esc(BD.clase.clase)}. Tu progreso se guarda en la clase.</p><div class="aj-botones"><button class="btn ghost" data-cl="salir">Salir de la clase</button></div>`; return; }
  if (!NUBE_ACTIVA) { el.innerHTML = `<h3>Tu progreso</h3><p class="nota">Se guarda en este navegador. Si borras los datos de navegación, se pierde.</p><p><button class="enlace" data-ca="descargar">Descargar mis datos</button></p>`; return; }
  if (!BD.cuenta) {
    el.innerHTML = `<h3>Tu cuenta</h3><p class="nota">Ahora tu progreso solo está en este navegador. Con una cuenta gratis lo guardas en la nube y lo tienes en cualquier dispositivo.</p>
      <div class="aj-botones"><button class="btn" data-ca="crear">Crear cuenta</button><button class="btn ghost" data-ca="entrar">Iniciar sesión</button></div>`;
    return;
  }
  const est = BD.cuenta.caducada ? null : syncEstado;
  el.innerHTML = `<h3>Tu cuenta</h3>
    <p class="aj-email"><b>${esc(BD.cuenta.email)}</b><span class="sync-txt ${est || "error"}">${BD.cuenta.caducada ? "Tu sesión ha caducado. Vuelve a iniciar sesión para seguir guardando en la nube." : esc(TEXTO_ESTADO[est])}${est === "ok" && (syncUltima || BD.cuenta.ultima) ? " " + haceCuanto(syncUltima || BD.cuenta.ultima) : ""}</span></p>
    <div class="aj-botones">${BD.cuenta.caducada ? `<button class="btn" data-ca="entrar">Volver a iniciar sesión</button>` : `<button class="btn ghost" data-ca="sync">Sincronizar ahora</button>`}<button class="btn ghost" data-ca="salir">Cerrar sesión</button></div>
    <p class="aj-mini"><button class="enlace" data-ca="descargar">Descargar mis datos</button> · ${BD.cuenta.caducada ? "" : `<button class="enlace" data-ca="contrasena">Cambiar contraseña</button> · `}<button class="enlace peligro-txt" data-ca="borrar">Borrar mi cuenta</button></p>`;
}
$("ajCuenta").addEventListener("click", e => {
  const b = e.target.closest("[data-ca]"); if (!b) return;
  const a = b.dataset.ca;
  if (a === "crear" || a === "entrar") abrirCuenta(a, "ajustes");
  if (a === "sync") sincronizar();
  if (a === "salir") cerrarSesion();
  if (a === "borrar") borrarCuenta();
  if (a === "descargar") descargarDatos();
  if (a === "contrasena") abrirCuenta("nueva");
});
$("userChip").addEventListener("click", () => { if (BD.clase) location.href = "/clase"; else if (BD.cuenta) abrirAjustes(); else abrirCuenta($("userChip").dataset.vista || "entrar", "cabecera"); });

/* ---------- Franja "Guarda este resultado" bajo cada resultado (sin cuenta) ---------- */
function franjaGuardar(que) {
  if (!NUBE_ACTIVA || BD.cuenta || BD.clase) return "";
  return `<div class="guardar-franja"><p><b>${que} solo está guardado en este navegador.</b> Crea una cuenta gratuita para no perderlo y seguir desde cualquier dispositivo.</p>
    <div class="guardar-btns">${CONFIG.google ? `<button type="button" class="btn peq" data-guardar="google">Guardar con Google</button>` : ""}<button type="button" class="btn ghost peq" data-guardar="email">${CONFIG.google ? "Con mi correo" : "Crear una cuenta gratuita"}</button></div></div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-guardar]"); if (!b) return;
  if (b.dataset.guardar === "google") { if (typeof medir === "function") medir("cuenta-abierta", { origen: "resultado-google" }); entrarGoogle(); }
  else abrirCuenta("crear", "resultado");
});

/* ---------- Sugerir la cuenta cuando ya hay algo que perder ---------- */
function sugerirCuenta() {
  if (!NUBE_ACTIVA || BD.cuenta || BD.clase) return;
  const p = P(), n = nivelesHechos(p), t = p.tests.length;
  if (n < 1 && t < 3) return;
  const s = BD.sugerencia || { veces: 0, ult: 0 };
  if (s.veces >= 3 || Date.now() - s.ult < 2 * 864e5) return;
  setTimeout(() => {
    const franja = document.querySelector(".guardar-franja");
    if (BD.cuenta || (franja && franja.offsetParent)) return; // ya se ve la franja del resultado: no se repite el aviso
    BD.sugerencia = { veces: s.veces + 1, ult: Date.now() }; Almacen.guardar(BD);
    $("sugCuentaTxt").textContent = `Llevas ${resumenProgreso(p)}, guardados solo en este navegador. Si borras los datos de navegación o cambias de dispositivo, se pierden.`;
    $("sugCuenta").hidden = false;
    if (typeof medir === "function") medir("cuenta-sugerida");
  }, 1500);
}
$("sugCuenta").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  $("sugCuenta").hidden = true;
  if (b.dataset.s === "si") abrirCuenta("crear", "aviso");
});

/* ---------- Arranque (desde iniciar() en app.js) ---------- */
function iniciarCuentas() {
  pintarUsuario();
  if (!NUBE_ACTIVA) return;
  if (BD.clase) refrescarClase();
  if (BD.cuenta) ponerEstado(BD.cuenta.pendiente ? (navigator.onLine ? "sync" : "offline") : "ok");
  if (BD.cuenta || vieneDeEnlace() || localStorage.getItem(CLAVE_SESION)) {
    cargarLib().catch(() => ponerEstado("offline"));
  }
}
