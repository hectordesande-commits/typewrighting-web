/* =========================================================
   APLICACIÓN TECLEO (parte principal)
   Navegación, datos del usuario, curso, práctica y estadísticas.
   Las demás secciones están en extras.js y juegos.js.
   ========================================================= */
/* Cada página solo trae su propia sección, así que muchos elementos de otras secciones no existen.
   $ devuelve entonces un elemento suelto (fuera de la página) para que el código común no falle. */
const FANTASMAS = {};
const $ = id => document.getElementById(id) || FANTASMAS[id] || (FANTASMAS[id] = document.createElement("div"));
const azar = a => a[Math.floor(Math.random() * a.length)];
const mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmtTiempo = s => s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1).replace(".", ",")} h`;

/* ---------- Datos del usuario ---------- */
let BD = Almacen.cargar();
function guardar() { Almacen.guardar(BD); if (typeof alGuardar === "function") alGuardar(); }
function nuevoPerfil(nombre, email) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  BD.perfiles[id] = Almacen.perfilVacio(nombre, email);
  BD.activo = id; guardar(); return id;
}
if (!BD.perfiles[BD.activo]) { const ids = Object.keys(BD.perfiles); if (ids.length) BD.activo = ids[0]; else nuevoPerfil("Invitado"); }
const P = () => BD.perfiles[BD.activo];

function racha(p) {
  const s = new Set(p.dias); let n = 0; const d = new Date();
  if (!s.has(hoy(d))) d.setDate(d.getDate() - 1);
  while (s.has(hoy(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function registrar(test) {
  const p = P();
  test.d = Date.now();
  p.tests.push(test); if (p.tests.length > 400) p.tests.shift();
  p.tiempo += test.seg || 0;
  if (!p.dias.includes(hoy())) p.dias.push(hoy());
  guardar(); pintarUsuario();
  comprobarLogros();
  if (typeof comprobarObjetivo === "function") comprobarObjetivo(test.seg || 0);
  if (typeof sugerirCuenta === "function") sugerirCuenta();
}
function anotarTecla(esperado, ok) {
  if (!esperado || esperado === " ") return;
  const k = esperado.toLowerCase(), t = P().teclas;
  t[k] = t[k] || [0, 0]; t[k][0]++; if (!ok) t[k][1]++;
}
function teclasDebiles(p, permitidas) {
  return Object.entries(p.teclas)
    .filter(([k, [n]]) => n >= 8 && /^[a-zñáéíóú]$/.test(k) && (!permitidas || permitidas.includes(k)))
    .map(([k, [n, e]]) => [k, e / n]).filter(([, r]) => r > 0.04)
    .sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k);
}

/* ---------- Avisos y ventanas ---------- */
let toastT;
function aviso(html) {
  const t = $("toast"); t.innerHTML = html; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 4200);
}
function confirmar(txt, si) {
  $("modalTxt").textContent = txt; $("modal").hidden = false; $("modalSi").focus();
  $("modalSi").onclick = () => { $("modal").hidden = true; si(); };
  $("modalNo").onclick = () => { $("modal").hidden = true; };
}
document.addEventListener("click", e => {
  if (e.target.closest("[data-cerrar]") || e.target.classList.contains("modal")) e.target.closest(".modal").hidden = true;
});
const hayModal = () => [...document.querySelectorAll(".modal")].some(m => !m.hidden);

/* ---------- Navegación (cada sección y cada lección tiene su propio enlace) ---------- */
const RUTAS = {};
const TITULOS = {
  inicio: ["Mecanografía online gratis: curso y test · Typewrighting", "Aprende mecanografía gratis en español: curso desde cero por unidades, test de velocidad en palabras y pulsaciones por minuto y juegos. Sin registro."],
  curso: ["Curso de mecanografía gratis desde cero, con certificado · Typewrighting", "Aprende a escribir con todos los dedos sin mirar el teclado: 10 unidades y 74 niveles desde F y J. Gratis, sin registro y con certificado al terminar."],
  practica: ["Test de mecanografía gratis: tu velocidad de escritura · Typewrighting", "Mide tu velocidad de escritura con textos en español: pruebas por tiempo (de 30 s a 20 min) o por palabras. Resultado en ppm, pulsaciones y precisión."],
  reto: ["Ranking de mecanografía online · Typewrighting", "Compite en el ranking online de mecanografía en español: una clasificación para las pruebas de 1, 3 y 5 minutos. Gratis, con cuenta opcional."],
  juegos: ["Juegos de mecanografía gratis online: juegos de escribir · Typewrighting", "6 juegos de escribir con el teclado, gratis y online, para niños y adultos: el tren de las letras, carreras, lluvia de palabras y más. Sin registro."],
  estadisticas: ["Tus estadísticas · Typewrighting", "Tu progreso, récords, logros y mapa de errores."],
  clases: ["Mis clases · Typewrighting", "Panel del profesor: clases, alumnos, tareas y resultados."],
  clase: ["Mi clase · Typewrighting", "Entra en tu clase de mecanografía con el código que te ha dado tu profesor."],
  grupos: ["Grupos privados de mecanografía: reto semanal · Typewrighting", "Crea un grupo privado, invita a tus amigos con un enlace y competid cada semana con el mismo texto. Clasificación semanal y general. Gratis, con cuenta."],
  "aviso-legal": ["Aviso legal · Typewrighting", "Datos del titular y condiciones de uso de Typewrighting."],
  privacidad: ["Política de privacidad · Typewrighting", "Cómo trata Typewrighting tus datos: sin cuenta, tu progreso se queda en tu navegador; con cuenta, se guarda en la nube."],
  cookies: ["Política de cookies · Typewrighting", "Qué cookies y almacenamiento usa Typewrighting y cómo gestionarlos."]
};
/* Cada sección principal tiene su propia página (para Google). Los enlaces antiguos
   con # (#practica, #nivel-2-3...) siguen funcionando y se convierten en la dirección nueva. */
const PAGINAS = { inicio: "/", curso: "/curso-mecanografia", practica: "/test-de-mecanografia", reto: "/ranking-de-mecanografia",
  juegos: "/juegos-de-mecanografia", estadisticas: "/estadisticas", "aviso-legal": "/aviso-legal", privacidad: "/privacidad",
  cookies: "/cookies", clases: "/mis-clases", clase: "/clase", grupos: "/grupos", leccion: "/curso-mecanografia" };
const rutaLimpia = () => location.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "").replace(/(.)\/+$/, "$1");
// null si la página no está en su dirección habitual (por ejemplo, en una vista previa)
const vistaDeRuta = () => Object.keys(PAGINAS).find(k => k !== "leccion" && PAGINAS[k] === rutaLimpia()) || null;
let motor = null, vistaActual = "", rutaPintada = "";
function ir() {
  const enSitio = vistaDeRuta() !== null;
  let h = location.hash.slice(1), v = h || vistaDeRuta() || document.body.dataset.vista || "inicio", arg = null;
  const m = h.match(/^nivel-(\d+-\d+)$/);
  if (m) { v = "leccion"; arg = m[1]; }
  if (h === "prueba-nivel") { v = "leccion"; arg = 0; }
  if (h === "primera-leccion") { v = "leccion"; arg = "base"; } // leccion-base.js
  const mu = h.match(/^unidad-(\d+)$/);
  if (mu && MUNDOS[+mu[1] - 1]) { v = "leccion"; arg = "u" + mu[1]; }
  if (/^leccion-\d+$/.test(h)) { v = "curso"; history.replaceState(null, "", "#curso"); } // enlaces del curso antiguo
  if (!RUTAS[v] || v === "leccion" && arg === null) v = vistaDeRuta() || document.body.dataset.vista || "inicio";
  if (v === "leccion" && arg) {
    const l = arg === "base" || /^u\d+$/.test(arg) || nivelPorId(arg);
    if (!l) { v = "curso"; history.replaceState(null, "", "#curso"); }
    // Un nivel bloqueado ya no devuelve al mapa: se abre en práctica libre (ver LIBRE en curso.js)
  }
  // Cada página solo trae su propia sección (SEO: un H1 y sin texto oculto de otras páginas).
  // Si se pide otra sección (#practica, #nivel-1-1 desde una guía...), se va a su página.
  if (!document.getElementById("v-" + v) && PAGINAS[v]) {
    location.replace(PAGINAS[v] + (v === "leccion" ? location.hash : "")); return;
  }
  // Dirección limpia: /#practica pasa a /test-de-mecanografia (sin recargar)
  if (enSitio) {
    const destino = PAGINAS[v] + location.search + (v === "leccion" || v === "clases" || v === "grupos" || v === "reto" ? location.hash : "");
    if (location.pathname + location.search + location.hash !== destino) history.replaceState(null, "", destino);
  }
  rutaPintada = location.pathname + location.hash;
  if (motor) { motor.destruir(); motor = null; }
  if (typeof pararJuego === "function") pararJuego();
  vistaActual = v;
  document.querySelectorAll(".vista").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  const compite = v === "grupos" || v === "practica" && !!document.body.dataset.reto; // grupos, reto semanal y retos cuelgan de Ranking
  document.querySelectorAll("#nav a").forEach(a => { const on = a.dataset.v === v && !compite || (v === "leccion" && a.dataset.v === "curso") || (compite && a.dataset.v === "reto") || (a.dataset.v === "blog" && v === "articulo" && !!document.body.dataset.blog); a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const nv = v === "leccion" && arg ? nivelPorId(arg) : null, nu = v === "leccion" && /^u\d+$/.test(arg) ? MUNDOS[+arg.slice(1) - 1] : null;
  const [tit, desc] = nv ? [`${nv.t} · Unidad ${nv.m}: ${mundoDe(nv).t} · Curso de mecanografía · Typewrighting`, nv.intro]
    : nu ? [`Unidad ${nu.id}: ${nu.t} · Curso de mecanografía · Typewrighting`, nu.ex.que] : TITULOS[v] || TITULOS[v === "leccion" ? "curso" : "inicio"];
  // Las páginas extra (test de 1 minuto, guías...) conservan el título que les puso generar.py
  if (!(document.body.dataset.propia && v === document.body.dataset.vista)) {
    document.title = tit;
    document.querySelector('meta[name="description"]').setAttribute("content", desc);
  }
  RUTAS[v](arg);
  if (typeof pintarMenu === "function") pintarMenu();
  window.scrollTo(0, 0);
}
const alNavegar = () => { if (location.pathname + location.hash !== rutaPintada) ir(); };
window.addEventListener("hashchange", alNavegar);
window.addEventListener("popstate", alNavegar);

/* Al pulsar una tecla en cualquier parte, se enfoca el ejercicio */
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && hayModal()) { document.querySelectorAll(".modal").forEach(m => m.hidden = true); return; }
  if (e.key === "Enter" && enLista() && !hayModal() && (!document.activeElement || document.activeElement === document.body)) { e.preventDefault(); abrirTexto(null); return; }
  if (!motor || hayModal()) return;
  const a = document.activeElement;
  if (a === motor.inp) return;
  if (a && (a.tagName === "INPUT" || a.tagName === "SELECT" || a.tagName === "TEXTAREA")) return;
  /* En la portada, las teclas solo van a la frase si está a la vista y sin terminar: quien lee más abajo no salta arriba */
  if (motor.op.portada && (motor.fin || !motor.aLaVista())) return;
  if (e.key === "Escape") { motor.teclaEsc(); return; }
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); motor.pedirReinicio(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p" && motor.op.controles && motor.enMarcha()) { e.preventDefault(); motor.alternarPausa(); return; }
  if (e.key === " " && !motor.empezado) return; // el espacio no empieza nada: deja que baje la página
  /* Intro = botón «Empezar»: coloca la pantalla y pone el foco en el área de escritura (sin empezar el reloj) */
  if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && motor.op.controles && !motor.empezado && !motor.fin && (!(a && (a.tagName === "BUTTON" || a.tagName === "A")) || a.closest(".seg"))) {
    e.preventDefault(); motor.preparar(); return;
  }
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !(a && (a.tagName === "BUTTON" || a.tagName === "A") && (e.key === " " || e.key === "Enter"))) {
    if (motor.fin) { motor.pedirReinicio(); return; }
    /* Primera tecla con el ejercicio fuera de la vista: la pantalla se coloca y esa tecla NO cuenta,
       para que la prueba empiece ya con todo quieto (la siguiente tecla la inicia). */
    const movido = !motor.empezado && motor.encuadrar();
    motor.enfocar();
    if (movido) e.preventDefault();
  }
});

RUTAS["aviso-legal"] = RUTAS.privacidad = RUTAS.cookies = () => {}; // páginas de texto fijo
RUTAS.articulo = () => { if (typeof ctaUnidad === "function") ctaUnidad(); }; // guías y páginas de cada unidad (curso.js)

/* ================= INICIO ================= */
/* Animación de la portada: escribe "Typewriting", vuelve el cursor atrás e inserta "gh".
   No se borra nada: la marca es la misma palabra corregida con dos letras (type + right). */
let punT = [];
function animarJuegoPalabras() {
  punT.forEach(clearTimeout); punT = [];
  const el = $("punPalabra"), CUR = '<span class="pun-cur" aria-hidden="true"></span>';
  const FINAL = "Typew<b>right</b>ing" + CUR;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.innerHTML = FINAL; el.classList.add("hecho"); return; }
  const a = "Typewriting", CORTE = 7; // Typewri|ting: aquí entran la g y la h
  const pasos = [];
  for (let i = 0; i <= a.length; i++) pasos.push([a.slice(0, i) + CUR, i ? 85 : 0]);
  for (let i = a.length - 1; i >= CORTE; i--) pasos.push([a.slice(0, i) + CUR + a.slice(i), i === a.length - 1 ? 800 : 120]);
  pasos.push([a.slice(0, CORTE) + "<i>g</i>" + CUR + a.slice(CORTE), 320]);
  pasos.push([a.slice(0, CORTE) + "<i>gh</i>" + CUR + a.slice(CORTE), 160]);
  pasos.push([FINAL, 420]);
  el.classList.remove("hecho", "escribiendo");
  el.classList.add("escribiendo");
  let t = 300;
  pasos.forEach(([html, d], i) => {
    t += d;
    punT.push(setTimeout(() => {
      el.innerHTML = html;
      if (i === pasos.length - 1) { el.classList.remove("escribiendo"); punT.push(setTimeout(() => el.classList.add("hecho"), 60)); }
    }, t));
  });
}
RUTAS.inicio = () => {
  const p = P();
  animarJuegoPalabras();
  iniciarPortada(); // frase para escribir en la portada (portada.js)
  const hechas = nivelesHechos(progreso()), act = nivelActual(p);
  $("ctaCurso").textContent = hechas ? `Continuar · unidad ${act.m}, ${act.jefe ? "examen" : "nivel " + act.s}` : "Comenzar el curso gratuito";
  $("ctaCurso").href = hechas ? `/curso-mecanografia${enlaceNivel(act)}` : "/curso-mecanografia";
  if (enClase()) { // un alumno no elige por dónde empezar: su siguiente paso son las tareas
    const n = tareasPendientes();
    $("ctaCurso").textContent = n ? `Ver mis tareas (${n})` : "Ir a mi clase"; $("ctaCurso").href = "/clase";
  }
  $("retoMini").hidden = enClase();
  $("retoMini").innerHTML = `<b>Ranking online:</b> compite en las pruebas de 1, 3 y 5 minutos →`;
  const prac = p.tests.filter(t => t.tipo === "practica" || t.tipo === "reto");
  const mejor = Math.max(0, ...prac.map(t => t.ppm));
  $("tilesInicio").hidden = !hechas && !p.tests.length; // a quien llega por primera vez no se le enseñan cuatro ceros
  $("tilesInicio").innerHTML = [
    [`${hechas}/${NIVELES.length}`, "niveles del curso"],
    [mejor || "–", "tu récord (palabras por minuto)"],
    [racha(p) ? `${racha(p)}` : "0", "días seguidos practicando", "fuego"],
    [cuentaLogros(p).join("/"), "logros conseguidos"]
  ].map(([b, s, c]) => `<div class="tile ${c || ""}"><b>${esc(b)}</b><span>${s}</span></div>`).join("");
  pintarObjetivo();
  if ($("tilesInicio").hidden) $("objetivoHoy").hidden = true;
};

/* ================= CURSO =================
   El curso (mundos, niveles y rondas) está en curso.js */
function estrellasHTML(n) { return [1, 2, 3].map(i => `<span class="${i <= n ? "on" : ""}">★</span>`).join(""); }

/* ================= PRÁCTICA ================= */
/* Dos tipos de prueba: por tiempo (escribes hasta que se acaba el reloj)
   y por palabras (escribes un número fijo de palabras y medimos el tiempo). */
/* practicaEspecial: null, { letras: [...] } («Practica tus errores») o { palabras: [...] } (las falladas en la última prueba) */
let pTipo = "tiempo", pValor = 60, practicaEspecial = null, ultimoResultado = null;
/* Páginas propias de cada prueba (/test-de-mecanografia-1-minuto...): la prueba ya viene elegida
   (data-preset="t60" = 60 segundos) y el marcador puede mostrar pulsaciones (data-unidad). */
const PRESET = (document.body.dataset.preset || "").match(/^([tw])(\d+)$/);
if (PRESET) { pTipo = PRESET[1] === "t" ? "tiempo" : "palabras"; pValor = +PRESET[2]; }
const MARCADOR_PULS = document.body.dataset.unidad === "pulsaciones";
/* Sin tildes: quita tildes y diéresis del texto (la ñ se queda: es una tecla, no un acento). Útil con teclados
   de otro idioma o para quien aún no ha llegado a la unidad de tildes. Es más fácil, así que NO cuenta para
   récords, ranking, logros ni certificado. /test-de-mecanografia-sin-acentos la trae activada (data-sintildes). */
let pSinTildes = document.body.dataset.sintildes === "1";
const quitarTildes = x => x.normalize("NFD").replace(/[\u0301\u0308]/g, "").normalize("NFC");

/* ---------- Texto propio: el usuario pega un texto y lo escribe como una prueba ----------
   Los textos se guardan SOLO en este navegador (clave aparte, no viajan con la cuenta):
   pueden ser apuntes o temarios. No cuentan para récords, logros ni certificado. */
const CLAVE_PROPIOS = "typewrighting-textos-propios", MAX_PROPIOS = 15, MAX_CAR_PROPIO = 20000;
let pPropio = null, pPropioEditar = false;
const leerPropios = () => { try { const l = JSON.parse(localStorage.getItem(CLAVE_PROPIOS)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
const guardarPropios = l => { try { localStorage.setItem(CLAVE_PROPIOS, JSON.stringify(l)); } catch (e) { aviso("No se ha podido guardar el texto en este navegador."); } };
/* Cambia los caracteres que no están en el teclado (comillas tipográficas, rayas, puntos suspensivos...) */
function limpiarTexto(x) {
  return String(x).replace(/[\u200B-\u200D\uFEFF\u00AD]/g, "").replace(/[“”«»„]/g, '"').replace(/[‘’‚]/g, "'")
    .replace(/[–—−]/g, "-").replace(/…/g, "...").replace(/\s+/g, " ").trim().slice(0, MAX_CAR_PROPIO);
}
const contarPalabras = x => x.split(" ").filter(Boolean).length;
function pintarPropio() {
  const el = $("pPropio"), lista = leerPropios();
  if (pPropio && pPropio.tarea) {
    el.innerHTML = `<p class="pp-actual"><b>Tarea: ${esc(pPropio.t)}</b> · ${contarPalabras(pPropio.x)} palabras <a href="/clase">Volver a mis tareas</a></p>`;
    return;
  }
  if (pPropio && !pPropioEditar) {
    el.innerHTML = `<p class="pp-actual"><b>${esc(pPropio.t)}</b> · ${contarPalabras(pPropio.x)} palabras <button class="enlace" data-pp="cambiar">Cambiar de texto</button></p>`;
    return;
  }
  el.innerHTML = `<label class="pp-lbl" for="ppTexto">Pega o escribe el texto con el que quieres practicar</label>
    <textarea id="ppTexto" rows="6" maxlength="${MAX_CAR_PROPIO}" placeholder="Por ejemplo, un fragmento de tu temario o de un documento de trabajo."></textarea>
    <div class="pp-acc"><button class="btn" data-pp="usar">Practicar con este texto</button>${pPropio ? `<button class="btn ghost" data-pp="volver">Cancelar</button>` : ""}
    <span class="nota">Se guarda solo en este navegador. Puedes guardar hasta ${MAX_PROPIOS} textos.</span></div>
    ${lista.length ? `<h3 class="pp-tit">Tus textos</h3><ul class="pp-lista">${lista.map(t => `<li><button class="pp-usar" data-pp="abrir" data-id="${esc(t.id)}"><b>${esc(t.t)}</b><span>${contarPalabras(t.x)} palabras</span></button><button class="pp-del" data-pp="borrar" data-id="${esc(t.id)}" aria-label="Eliminar «${esc(t.t)}»" title="Eliminar">×</button></li>`).join("")}</ul>` : ""}`;
}
$("pPropio").addEventListener("click", e => {
  const b = e.target.closest("[data-pp]"); if (!b) return;
  const a = b.dataset.pp; let lista = leerPropios();
  if (a === "cambiar") { pPropioEditar = true; recargarPractica(); $("ppTexto")?.focus(); return; }
  if (a === "volver") { pPropioEditar = false; recargarPractica(); return; }
  if (a === "borrar") { guardarPropios(lista.filter(t => t.id !== b.dataset.id)); if (pPropio?.id === b.dataset.id) pPropio = null; pintarPropio(); return; }
  if (a === "abrir") pPropio = lista.find(t => t.id === b.dataset.id) || null;
  if (a === "usar") {
    const x = limpiarTexto($("ppTexto").value);
    if (contarPalabras(x) < 5) { aviso("Escribe o pega un texto de al menos 5 palabras."); return; }
    const pal = x.split(" ");
    pPropio = lista.find(t => t.x === x) || { id: Date.now().toString(36), t: pal.slice(0, 6).join(" ") + (pal.length > 6 ? "…" : ""), x, d: Date.now() };
    lista = [pPropio, ...lista.filter(t => t.id !== pPropio.id)].slice(0, MAX_PROPIOS);
    guardarPropios(lista);
  }
  if (!pPropio) return;
  pPropioEditar = false; recargarPractica();
});
const nombreModo = (tipo, v) => tipo === "tiempo" ? OPC_TIEMPO.find(o => o.v === v)?.l : `${v} palabras`;
/* Cada prueba usa un único texto escrito para su longitud (ver textos.js) */
let pTextoActual = null;
/* La práctica tiene dos pantallas en la misma página:
   - lista: los textos de la duración elegida, con tu última marca y la mejor (/test-de-mecanografia, o ?ver=textos)
   - texto abierto: la prueba, tu historial en ese texto y el ranking (?texto=id, o ?texto=azar)
   Las páginas con la prueba ya elegida (1, 3 y 5 minutos, retos...) empiezan con un texto al azar abierto. */
let pTextoId = null; // texto elegido a mano (id) o null = al azar
let pAbierto = false, pUrlLeida = false;
const enLista = () => vistaActual === "practica" && !pAbierto && !practicaEspecial && pTipo !== "propio";
function leerUrlPractica() {
  const q = new URLSearchParams(location.search), id = q.get("texto"), t = id && TEXTOS.find(x => x.id === id);
  pUrlLeida = true;
  /* Texto que ha puesto el profesor en una tarea (?tarea=id): se escribe como un texto propio, pero no se guarda en la lista */
  const ta = q.get("tarea") && BD.clase && (BD.clase.tareas || []).find(x => x.id === q.get("tarea") && x.texto);
  if (ta) { pTipo = "propio"; pPropioEditar = false; pPropio = { id: "t_" + ta.id, t: ta.titulo, x: ta.texto, tarea: ta.id }; return; }
  pAbierto = !!id || !q.has("ver") && (!!PRESET || EN_RETO);
  pTextoId = t ? t.id : null;
  if (t) { // la duración va con el texto
    const o = OPC_TIEMPO.find(x => x.n === t.n);
    pTipo = o ? "tiempo" : "palabras"; pValor = o ? o.v : t.n;
  }
}
const urlPractica = q => location.pathname + (q ? "?" + q : "") + location.hash;
function abrirTexto(id) {
  pTextoId = id; pAbierto = true; practicaEspecial = null;
  history.pushState(null, "", urlPractica("texto=" + (id || "azar")));
  recargarPractica(); window.scrollTo(0, 0); motor.preparar();
}
function verTextos() {
  pAbierto = false; practicaEspecial = null; pTextoId = null;
  history.pushState(null, "", urlPractica(PRESET ? "ver=textos" : ""));
  recargarPractica(); window.scrollTo(0, 0); $("pLista").querySelector("button")?.focus({ preventScroll: true });
}
window.addEventListener("popstate", () => {
  if (vistaActual !== "practica" || EN_RETO && RETO || EN_SEMANAL) return;
  practicaEspecial = null; leerUrlPractica(); recargarPractica(); window.scrollTo(0, 0);
});

/* ---------- Tus resultados en cada texto ----------
   Cada prueba guarda el texto (txt). En las anteriores al 23-12-2026 solo se sabe si era el del ranking (rk) o si
   esa prueba tenía un único texto. La mejor marca se guarda aparte, en records["x_" + id], porque la lista de
   pruebas tiene un máximo. */
const textoDe = t => t.txt || t.rk || { t600: "pueblo", t1200: "entrevista" }[t.modo] || null;
const valida = t => t.acc >= 85 && !t.pausa && !t.sinTildes && !t.bajaPrec;
function marcasTexto(id) {
  const p = P(), l = p.tests.filter(t => (t.tipo === "practica" || t.tipo === "propio") && textoDe(t) === id);
  return { lista: l, ultima: l[l.length - 1], mejor: Math.max(p.records["x_" + id] || 0, ...l.filter(valida).map(t => t.ppm)) };
}
const etiquetaModo = () => pTipo === "tiempo" ? (pValor < 60 ? pValor + " segundos" : pl(pValor / 60, "minuto")) : `${pValor} palabras`;
function pintarLista() {
  const textos = TEXTOS.filter(t => t.n === largoPrueba()), m = textos.map(t => marcasTexto(t.id)), hay = m.some(x => x.ultima || x.mejor);
  const rec = P().records[modoPractica()];
  const marca = (x, n) => `<span class="lt-n${x ? "" : " lt-no"}">${x ? `<b>${x.ppm}</b> ppm${x.acc ? ` · ${x.acc} %` : ""}` : "–"}<small>${n}</small></span>`;
  $("pLista").innerHTML = `<div class="lt-cab"><button class="btn" data-abrir="">Empezar con un texto al azar <kbd>Intro</kbd></button>${rec ? `<span>Tu récord en ${etiquetaModo()}: <b>${rec} ppm</b></span>` : ""}</div>
    <h2 class="lt-tit">Textos de ${etiquetaModo()}</h2>
    <ul class="lt${hay ? "" : " lt-nueva"}">${textos.map((t, i) => `<li><button class="lt-t" data-abrir="${t.id}" tabindex="-1" aria-hidden="true"><b>${esc(t.t)}</b><span>${esc(t.x.split(" ").slice(0, 9).join(" "))}…</span></button>
      ${hay ? marca(m[i].ultima, "última") + marca(m[i].mejor ? { ppm: m[i].mejor } : null, "mejor") : ""}
      <button class="btn ghost peq" data-abrir="${t.id}" aria-label="${m[i].ultima ? "Repetir" : "Empezar"} «${esc(t.t)}»">${m[i].ultima ? "Repetir" : "Empezar"}</button></li>`).join("")}</ul>`;
}
$("pLista").addEventListener("click", e => { const b = e.target.closest("[data-abrir]"); if (b) abrirTexto(b.dataset.abrir || null); });
$("pVolver").addEventListener("click", e => { if (e.target.closest("button")) verTextos(); });
/* Debajo de la prueba: tu historial en ese texto y el ranking de esa duración (rkPanel, en ranking.js) */
function pintarPaneles() {
  const id = pAbierto && pTextoActual && !practicaEspecial && pTipo !== "propio" && !EN_SEMANAL ? pTextoActual.id : pTipo === "propio" && pPropio && !practicaEspecial ? "p_" + pPropio.id : null;
  const h = $("pHist"); h.hidden = !id;
  if (id) {
    const { lista, mejor } = marcasTexto(id), ult = lista.slice(-12), max = Math.max(...ult.map(t => t.ppm));
    const f = t => new Date(t.d).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
    h.innerHTML = `<h2>Tus resultados en este texto</h2>` + (!lista.length ? `<p class="nota">Todavía no has terminado ninguna prueba con este texto. Aquí verás todas tus marcas.</p>`
      : `<p class="nota">${pl(lista.length, "prueba")}${mejor ? ` · mejor marca: <b>${mejor} ppm</b>` : ""}</p>
      ${ult.length > 2 ? `<div class="an-graf" role="img" aria-label="Tus últimas pruebas en este texto: ${ult.map(t => t.ppm).join(", ")} ppm.">${ult.map(t => `<div><b>${t.ppm}</b><i style="height:${Math.max(2, Math.round(t.ppm / Math.max(1, max) * 56))}px"></i></div>`).join("")}</div>` : ""}
      <table class="rk-tabla hist-t"><thead><tr><th scope="col">Fecha</th><th scope="col">ppm</th><th scope="col">Precisión</th></tr></thead><tbody>${lista.slice(-8).reverse().map(t =>
        `<tr${mejor && t.ppm === mejor && valida(t) ? ` class="yo"` : ""}><td>${f(t)}</td><td><b>${t.ppm}</b></td><td>${t.acc} %</td></tr>`).join("")}</tbody></table>`);
  }
  rkPanel($("pRk"), pTipo === "tiempo" && !practicaEspecial && !EN_RETO ? pValor : 0);
  $("pPaneles").hidden = h.hidden && $("pRk").hidden;
}
function elegirTexto(n) {
  const fijo = pTextoId && TEXTOS.find(t => t.id === pTextoId && t.n === n);
  if (fijo) { pTextoActual = fijo; return fijo; }
  const lista = TEXTOS.filter(t => t.n === n);
  const otros = lista.filter(t => t !== pTextoActual);
  pTextoActual = azar(otros.length ? otros : lista);
  return pTextoActual;
}
const largoPrueba = () => pTipo === "tiempo" ? OPC_TIEMPO.find(o => o.v === pValor).n : pValor;
/* "Practica tus errores": palabras que contienen tus teclas débiles. Las que tienen más
   de esas letras salen más a menudo; nunca se repite la misma palabra dos veces seguidas. */
function generarDebiles() {
  if (practicaEspecial.palabras) return generarPalabras(practicaEspecial.palabras);
  const peso = w => practicaEspecial.letras.reduce((s, c) => s + w.split(c).length - 1, 0);
  const pal = PALABRAS.map(w => [w, peso(w)]).filter(([, n]) => n > 0);
  if (!pal.length) return Array.from({ length: 40 }, () => azar(PALABRAS)).join(" ");
  const total = pal.reduce((s, [, n]) => s + n, 0), out = [];
  while (out.length < 40) {
    let r = Math.random() * total, i = 0;
    while ((r -= pal[i][1]) > 0) i++;
    if (pal[i][0] !== out[out.length - 1] || pal.length === 1) out.push(pal[i][0]);
  }
  return out.join(" ");
}
/* Palabras falladas y lentas de la última prueba: cada una sale varias veces, con palabras corrientes
   entre medias (una de cada tres) para que no se escriban de memoria. */
function generarPalabras(lista) {
  const out = []; let cola = [];
  while (out.length < 40) {
    if (out.length % 3 === 2) { out.push(azar(PALABRAS)); continue; }
    if (!cola.length) { cola = mezclar(lista); if (cola.length > 1 && cola[0] === out[out.length - 1]) cola.push(cola.shift()); }
    out.push(cola.shift());
  }
  return out.join(" ");
}
function practicarPalabras() {
  if (!palabrasPracticar.length) return;
  practicaEspecial = { palabras: palabrasPracticar };
  medir("practica-palabras", { palabras: palabrasPracticar.length });
  recargarPractica(true); motor?.encuadrar();
}
let palabrasPracticar = [];
/* Bloque «Dónde pierdes velocidad» del resultado: evolución dentro de la prueba, coste de los errores
   y palabras falladas o lentas, con un ejercicio para practicarlas. */
function analisisHTML(a, d) {
  if (a.seg < 10 || a.pulsaciones < 30) { palabrasPracticar = []; return ""; }
  const s = a.serie, frases = [], bruta = Math.round(a.pulsaciones / 5 / (a.seg / 60)), resta = bruta - d.ppm;
  if (s.length >= 6) {
    const k = Math.floor(s.length / 3), m = l => l.reduce((x, y) => x + y.ppm, 0) / l.length;
    const ini = Math.round(m(s.slice(0, k))), fin = Math.round(m(s.slice(-k)));
    frases.push(fin < ini * 0.9 ? `Has empezado a ${ini} ppm y has terminado a ${fin}. Prueba a salir más despacio y mantener el ritmo.`
      : fin > ini * 1.1 ? `Has ido de menos a más: de ${ini} ppm al principio a ${fin} al final.`
      : `Has mantenido el ritmo: ${ini} ppm al principio y ${fin} al final.`);
  }
  frases.push(!a.errores ? "No has cometido ningún error."
    : `${a.pulsaciones} pulsaciones, ${a.errores} ${a.errores === 1 ? "errónea" : "erróneas"}.` + (resta > 0 ? ` Sin errores, a este ritmo habrías llegado a ${bruta} ppm: te han costado ${resta}.` : ""));
  const fall = a.falladas.slice(0, 10), resto = a.falladas.length - fall.length;
  palabrasPracticar = [...fall, ...a.lentas];
  const lista = (t, l, mas) => l.length ? `<div class="an-pal"><h4>${t}</h4><p>${l.map(w => `<span>${esc(w)}</span>`).join(" ")}${mas > 0 ? ` y ${mas} más` : ""}</p></div>` : "";
  return `<section class="analisis" aria-labelledby="anTit"><h3 id="anTit">Dónde pierdes velocidad</h3>
    ${s.length >= 3 ? graficaPrueba(s) : ""}
    <p>${frases.join(" ")}</p>
    ${lista("Palabras con errores", fall, resto)}${lista("Palabras más lentas", a.lentas, 0)}
    ${palabrasPracticar.length >= 2 ? `<button class="btn ghost" data-a="palabras">Practicar estas ${palabrasPracticar.length} palabras</button>` : ""}</section>`;
}
function graficaPrueba(s) {
  const max = Math.max(10, ...s.map(x => x.ppm)), t = x => x < 60 ? `${Math.round(x)} s` : `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, "0")}`;
  return `<div class="an-graf" role="img" aria-label="Velocidad en cada tramo de la prueba: ${s.map(x => `${x.ppm} ppm hasta ${t(x.b)}`).join(", ")}.">${s.map(x =>
    `<div title="De ${t(x.a)} a ${t(x.b)}: ${x.ppm} ppm"><b>${x.ppm}</b><i style="height:${Math.max(2, Math.round(x.ppm / max * 72))}px"></i><small>${t(x.b)}</small></div>`).join("")}</div>`;
}
/* Datos para "Practica tus errores": % de errores por letra con al menos 8 pulsaciones */
function resumenErrores(p) {
  const letras = Object.entries(p.teclas).filter(([k, [n]]) => n >= 8 && /^[a-zñáéíóú]$/.test(k));
  return { suficientes: letras.length >= 8, debiles: teclasDebiles(p).map(k => [k, Math.round(p.teclas[k][1] / p.teclas[k][0] * 100)]) };
}
function botonErrores() {
  const k = teclasDebiles(P());
  return k.length ? `<button class="btn ghost" data-a="errores">Practica tus errores: ${esc(k.join(", ").toUpperCase())}</button>` : "";
}
function practicarErrores() {
  const k = teclasDebiles(P());
  if (!k.length) { aviso("Todavía no hay datos suficientes sobre tus errores. Realiza alguna prueba más."); return; }
  practicaEspecial = { letras: k };
  if (vistaActual === "practica") { recargarPractica(true); motor?.encuadrar(); }
  else location.href = "/test-de-mecanografia?errores=1"; // cada página solo trae su sección: la de práctica lo lee al abrirse
}
let pErroresUrl = new URLSearchParams(location.search).get("errores") === "1";
RUTAS.practica = () => {
  if (pErroresUrl) { // viene del botón «Practica tus errores» de Estadísticas
    pErroresUrl = false; history.replaceState(null, "", location.pathname);
    const k = teclasDebiles(P()); if (k.length) practicaEspecial = { letras: k };
  }
  if (!pUrlLeida) leerUrlPractica();
  prepararReto(); // /reto: el enlace fija el texto y la duración (reto.js)
  const propio = pTipo === "propio" && !practicaEspecial;
  const opciones = pTipo === "tiempo" ? OPC_TIEMPO : OPC_PALABRAS;
  if (!propio && !opciones.some(o => o.v === pValor)) pValor = opciones[1].v;
  document.querySelectorAll("#pTipo button").forEach(b => b.classList.toggle("on", b.dataset.v === pTipo && !practicaEspecial));
  $("pOpc").style.display = propio ? "none" : ""; $("pPropio").hidden = !propio; // .seg tiene display:flex, que anula el atributo hidden
  const sinTexto = propio && (!pPropio || pPropioEditar);
  $("v-practica").classList.toggle("sin-motor", sinTexto);
  if (propio) pintarPropio();
  const lista = enLista();
  $("v-practica").classList.toggle("en-lista", lista); $("v-practica").classList.toggle("en-texto", !lista && !propio);
  $("pVolver").hidden = lista || propio || !!practicaEspecial;
  $("pVolver").innerHTML = `<button class="enlace">‹ ${PRESET ? "Elegir otro texto o duración" : `Todos los textos de ${etiquetaModo()}`}</button>`;
  if (sinTexto) { $("pRes").hidden = true; $("pPaneles").hidden = true; return; } // primero hay que elegir o pegar un texto
  $("pOpc").innerHTML = opciones.map(o => `<button data-v="${o.v}" class="${o.v === pValor && !practicaEspecial ? "on" : ""}"${o.eq ? ` title="Equivale a unos ${o.eq} a 40 palabras por minuto"` : ""}>${o.l}${o.eq ? `<small>≈ ${o.eq}</small>` : ""}</button>`).join("");
  $("pRes").hidden = true;
  if (lista) { $("pEspecial").hidden = true; pintarLista(); pintarPaneles(); return; }
  const porTiempo = (pTipo === "tiempo" || !!practicaEspecial) && !propio;
  const objetivo = propio ? contarPalabras(pPropio.x) : pValor;
  const dur = practicaEspecial ? 60 : porTiempo ? pValor : 0;
  $("pEspecial").hidden = !practicaEspecial;
  if (practicaEspecial) $("pEspecial").innerHTML = `🎯 ${practicaEspecial.palabras ? `Palabras de tu última prueba: ${esc(practicaEspecial.palabras.join(", "))}` : `Practica tus errores: palabras con ${esc(practicaEspecial.letras.join(", ").toUpperCase())}`} <button id="pEspOff">Volver a las pruebas normales</button>`;
  if (pTextoId && !TEXTOS.some(t => t.id === pTextoId && t.n === largoPrueba())) pTextoId = null;
  const texto = practicaEspecial ? null : propio ? { t: pPropio.t, x: pPropio.x } : elegirTexto(largoPrueba());
  const deRanking = rkPreparar(dur, !practicaEspecial && !propio && !pSinTildes && porTiempo ? texto : null); // siempre se llama: así no queda un texto de ranking de la prueba anterior
  const mt = texto && !propio ? marcasTexto(texto.id) : null;
  $("pTitulo").innerHTML = practicaEspecial?.palabras ? "<b>Tus palabras difíciles</b> 1 minuto con las palabras falladas o lentas de tu última prueba, mezcladas con otras corrientes"
    : practicaEspecial ? "<b>Practica tus errores</b> 1 minuto con palabras que contienen las letras en las que más te equivocas"
    : propio && pPropio.tarea ? "Texto de tu profesor: escríbelo entero. Importa más acertar que ir rápido"
    : propio ? "Texto propio: escríbelo completo lo más rápido posible y sin errores"
    : `<b>${esc(texto.t)}</b> ${[etiquetaModo() + (pSinTildes ? ", sin tildes" : ""), mt.mejor && !EN_SEMANAL ? `tu mejor marca: ${mt.mejor} ppm` : "", deRanking ? `cuenta para el <a href="/ranking-de-mecanografia#${hashRk(dur)}">ranking</a>` : ""].filter(Boolean).join(" · ")}`;
  $("pTiempoL").textContent = porTiempo ? "segundos restantes" : "segundos";
  $("pTiempo").textContent = porTiempo ? dur : 0;
  $("pPalL").textContent = porTiempo ? "palabras escritas" : "palabras";
  $("pPal").textContent = porTiempo ? 0 : `0/${objetivo}`;
  $("pKb").hidden = !$("pVerKb").checked;
  if (MARCADOR_PULS) { $("pPpmL").textContent = "pulsaciones por minuto"; $("pPpm").textContent = 0; }
  motor = new Escritura({
    cont: $("pMotor"), teclado: $("pKb"), modo: porTiempo ? "tiempo" : "texto", dur,
    texto: texto ? (pSinTildes ? quitarTildes(texto.x) : texto.x) : null, generar: practicaEspecial ? (pSinTildes ? () => quitarTildes(generarDebiles()) : generarDebiles) : null, onTecla: (esp, ok) => { anotarTecla(esp, ok); rkTecla(motor); if (EN_SEMANAL) teclaSemanal(motor); },
    onCambio: d => {
      $("pPpm").textContent = MARCADOR_PULS ? d.cpm : d.ppm; $("pAcc").textContent = d.precision + "%";
      $("pTiempo").textContent = porTiempo ? d.restante : Math.floor(d.segundos);
      $("pPal").textContent = porTiempo ? d.palabras : `${d.palabras}/${objetivo}`;
    },
    onReinicio: () => { $("pRes").hidden = true; },
    onEmpezar: () => { const modo = modoPractica(); medirInicio("test-empezado", modo, { modo }); },
    onFin: d => finPractica(d),
    /* Parar y Reiniciar (botones y atajos Esc / Ctrl + Enter).
       Reiniciar pone OTRO texto: repetir el mismo inflaría la velocidad porque ya te sabes el principio. */
    controles: true, onParar: d => paradaPractica(d), alReiniciar: () => { recargarPractica(true); motor.encuadrar(); }
  });
  pintarPaneles();
};
function recargarPractica(enfocar) { if (motor) { motor.destruir(); motor = null; } RUTAS.practica(); if (enfocar) motor?.enfocar(); }
/* Prueba detenida antes de tiempo: se muestra el resultado parcial, pero NO se guarda ni cuenta para récords,
   estadísticas o logros (si no, detenerla a los 5 segundos tras un buen arranque daría récords falsos). */
function paradaPractica(d) {
  const r = $("pRes"), mins = Math.floor(d.segundos / 60), segs = Math.round(d.segundos % 60);
  r.innerHTML = `<h2>Prueba detenida</h2>
    <div class="res-nums">
      <div class="stat"><b>${d.ppm}</b><span>palabras por minuto</span></div>
      <div class="stat"><b>${d.precision}%</b><span>precisión</span></div>
      <div class="stat"><b>${mins ? `${mins}:${String(segs).padStart(2, "0")}` : segs + " s"}</b><span>tiempo de escritura</span></div>
      <div class="stat"><b>${d.palabras}</b><span>palabras escritas</span></div>
    </div>
    <p>La prueba no se ha completado, por lo que este resultado no se guarda en tus estadísticas ni cuenta para los récords.</p>
    <div class="res-btns"><button class="btn" data-a="rep">${(pTipo === "propio" || pTextoId) && !practicaEspecial ? "Repetir este texto" : "Nueva prueba con otro texto"}</button></div>`;
  anunciar(`Prueba detenida. ${d.ppm} palabras por minuto y ${d.precision} % de precisión. Este resultado no se guarda.`);
  r.hidden = false; r.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
const modoPractica = () => practicaEspecial ? (practicaEspecial.palabras ? "falladas" : "debiles") : pTipo === "propio" ? "propio" : (pTipo === "tiempo" ? "t" : "w") + pValor;
/* Sitúa el resultado frente a la media (Dhakal et al., 2018: 52 ppm; ver /velocidad-media-de-escritura)
   y, a quien va por debajo y no ha empezado el curso, le ofrece empezarlo. */
const PPM_MEDIA = 52;
function comparativa(ppm) {
  const media = `<a href="/velocidad-media-de-escritura">media de un estudio con 168.000 personas</a>`;
  if (ppm >= PPM_MEDIA) return `<p>La ${media} es de ${PPM_MEDIA} palabras por minuto.</p>`;
  const conCurso = Object.values(P().curso3 || {}).some(n => n && n.hecho);
  return `<p>La ${media} es de ${PPM_MEDIA} palabras por minuto.${conCurso ? "" : ` Si todavía miras el teclado, el margen de mejora está en usar todos los dedos: <a href="/curso-mecanografia" data-curso-desde-test>empieza el curso gratuito</a>.`}</p>`;
}
/* Prueba completa. Si se ha usado la pausa, se guarda en estadísticas pero NO cuenta para récords,
   logros de velocidad ni certificado: con pausas se puede descansar y escribir solo a ráfagas. */
function finPractica(d) {
  const p = P();
  const propio = pTipo === "propio" && !practicaEspecial;
  const dificiles = !!practicaEspecial?.palabras; // se guarda como «propio»: palabras repetidas, no cuenta para récords ni logros
  const modo = modoPractica();
  const ant = propio || dificiles ? 0 : p.records[modo] || 0;
  /* Precisión mínima: 85 % siempre; el usuario puede exigirse más en Ajustes */
  const minAcc = Math.max(85, +prefs().precMin || 85);
  const valido = d.precision >= minAcc && !d.pausa && !propio && !dificiles && !pSinTildes;
  if (valido && d.ppm > ant) p.records[modo] = d.ppm;
  const txt = practicaEspecial ? null : propio ? "p_" + pPropio.id : pTextoActual.id; // para el historial de cada texto
  if (valido && txt && d.ppm > (p.records["x_" + txt] || 0)) p.records["x_" + txt] = d.ppm;
  registrar(Object.assign({ tipo: propio || dificiles ? "propio" : "practica", modo, ppm: d.ppm, acc: d.precision, seg: d.segundos, pal: d.palabras },
    txt ? { txt } : {}, d.pausa ? { pausa: true } : {}, pSinTildes ? { sinTildes: true } : {}, d.precision < minAcc && d.precision >= 85 ? { bajaPrec: true } : {}));
  medir("test-terminado", { modo, ppm: d.ppm, precision: d.precision });
  const enReto = finReto(d);
  const r = $("pRes"), tf = typeof finTarea === "function" ? finTarea(propio && pPropio.tarea ? "texto" : modo, (!propio || !!pPropio.tarea) && !d.pausa && !pSinTildes && d.precision >= 85, propio && pPropio.tarea) : null;
  const media = p.tests.filter(t => t.tipo === "practica").slice(-10);
  const prom = Math.round(media.reduce((s, t) => s + t.ppm, 0) / media.length);
  const cert = modo === "t60" && valido && d.precision >= 90;
  const puedeCompartir = valido && !practicaEspecial && d.ppm <= RETO_PPM_MAX && !EN_SEMANAL; // solo pruebas que cuentan (ni pausa, ni texto propio, ni precisión baja, ni ejercicio de errores)
  /* En un reto se puede devolver en cuanto haya un intento válido (se envía el mejor) */
  const botonReto = retoActivo() && RETO.mejor && !BD.clase ? `<button class="btn" data-a="compartir">Devolver el reto</button>` : "";
  const mins = Math.floor(d.segundos / 60), segs = Math.round(d.segundos % 60);
  const antesDeTiempo = pTipo === "tiempo" && !practicaEspecial && d.restante > 0;
  const aviso = dificiles ? "Este ejercicio repite pocas palabras, así que no cuenta para los récords. Vuelve ahora a una prueba normal y comprueba si te salen mejor."
    : propio && pPropio.tarea ? "Es el texto de tu profesor: cuenta para la tarea, pero no para los récords."
    : propio ? "Las pruebas con texto propio se guardan en tus estadísticas, pero no cuentan para los récords, los logros ni el certificado."
    : pSinTildes ? "Sin tildes la prueba es más fácil, así que el resultado se guarda en tus estadísticas, pero no cuenta para los récords, el ranking ni el certificado."
    : d.pausa ? "Has utilizado la pausa, así que el resultado se guarda en tus estadísticas, pero no cuenta para los récords ni para el certificado."
    : d.precision < minAcc ? `Con una precisión inferior al ${minAcc} % el resultado no cuenta como récord${minAcc > 85 ? " (es el mínimo que has elegido en Ajustes)" : ""}. Te recomendamos reducir un poco la velocidad.`
    : (media.length === 1 ? "Es tu primera prueba. A partir de la siguiente verás aquí tu media." : `Tu media en las últimas ${media.length} pruebas es de ${prom} ppm.`);
  r.innerHTML = `${tf ? tf.arriba : ""}${enReto}<h2>${valido && d.ppm > ant && ant ? "🏅 Nuevo récord personal" : "Resultado"}</h2>
    <div class="res-nums">
      <div class="stat"><b>${d.ppm}</b><span>palabras por minuto</span></div>
      <div class="stat"><b>${d.precision}%</b><span>precisión</span></div>
      <div class="stat"><b>${pTipo === "tiempo" && !practicaEspecial ? d.palabras : (mins ? `${mins}:${String(segs).padStart(2, "0")}` : segs + " s")}</b><span>${pTipo === "tiempo" && !practicaEspecial ? "palabras escritas" : "tiempo"}</span></div>
      ${propio || dificiles ? `<div class="stat"><b>${d.palabras}</b><span>palabras escritas</span></div>` : `<div class="stat"><b>${Math.max(ant, valido ? d.ppm : 0) || "–"}</b><span>${practicaEspecial ? "tu récord en este ejercicio" : `tu récord en ${etiquetaModo()}`}</span></div>`}
    </div>
    ${propio || practicaEspecial ? "" : rkFin(d)}
    <p>${antesDeTiempo ? "Has completado el texto antes de que terminara el tiempo; la velocidad se ha calculado con el tiempo real. " : ""}${aviso} Equivale a <b>${d.cpm}</b> pulsaciones correctas por minuto.</p>
    ${valido && !practicaEspecial ? comparativa(d.ppm) : ""}
    ${analisisHTML(motor.analisis(), d)}
    ${logrosResultado("velocidad", "precision", "constancia", "pruebas")}
    ${tf ? tf.abajo : ""}<div class="res-btns">${dificiles ? `<button class="btn" data-a="normal">Volver a la prueba</button>` : ""}${tf && tf.btns ? tf.btns.replace(" <kbd>Intro</kbd>", "") : ""}${botonReto}<button class="btn${botonReto || dificiles || tf && tf.btns ? " ghost" : ""}" data-a="rep">${practicaEspecial ? "Repetir el ejercicio" : propio || pTextoId ? "Repetir este texto" : "Nueva prueba con otro texto"}</button>${!propio && !practicaEspecial && !retoActivo() && !EN_SEMANAL ? `<button class="btn ghost" data-a="textos">Ver los textos</button>` : ""}${propio && !pPropio.tarea ? `<button class="btn ghost" data-a="cambiar">Cambiar de texto</button>` : ""}${!botonReto && puedeCompartir ? `<button class="btn ghost" data-a="compartir">${BD.clase ? "Compartir resultado" : "Retar a un amigo"}</button>` : ""}${cert ? `<button class="btn ghost" data-a="cert">Ver mi certificado</button>` : ""}${palabrasPracticar.length >= 2 ? "" : botonErrores()}</div>
    ${typeof franjaGuardar === "function" ? franjaGuardar("Este resultado") : ""}`;
  pintarPaneles();
  ultimoResultado = { ppm: d.ppm, cpm: d.cpm, acc: d.precision, modo, texto: pTextoActual?.id, movil: TACTIL };
  anunciar(`${enReto || tf && tf.arriba ? r.querySelector("h2").textContent + ". " : ""}Prueba terminada: ${d.ppm} palabras por minuto, ${d.cpm} pulsaciones por minuto y ${d.precision} % de precisión.`);
  r.hidden = false; r.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
$("pRes").addEventListener("click", e => {
  if (e.target.closest("[data-curso-desde-test]")) { medir("test-a-curso"); return; }
  const b = e.target.closest("button"); if (!b || b.closest("#pRank, .reto-fin")) return; // los botones del ranking los gestiona ranking.js
  if (b.dataset.a === "cert") { abrirCertificado(); return; }
  if (b.dataset.a === "compartir") { abrirCompartir(resultadoReto(ultimoResultado)); return; }
  if (b.dataset.a === "errores") { practicarErrores(); return; }
  if (b.dataset.a === "palabras") { practicarPalabras(); return; }
  if (b.dataset.a === "textos") { verTextos(); return; }
  if (b.dataset.a === "normal") practicaEspecial = null;
  if (b.dataset.a === "cambiar") { pPropioEditar = true; recargarPractica(); $("ppTexto")?.focus(); return; }
  recargarPractica(true); motor?.encuadrar();
});
$("pTipo").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (pTipo !== b.dataset.v) { pTipo = b.dataset.v; if (pPropio?.tarea) pPropio = null; if (pTipo !== "propio") pValor = pTipo === "tiempo" ? 60 : 40; }
  practicaEspecial = null; recargarPractica();
});
$("pOpc").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  pValor = +b.dataset.v; practicaEspecial = null; recargarPractica();
});
$("pEspecial").addEventListener("click", e => { if (e.target.id === "pEspOff") { practicaEspecial = null; recargarPractica(); } });
$("pVerKb").addEventListener("change", () => { $("pKb").hidden = !$("pVerKb").checked; });
$("pSinTildes").checked = pSinTildes;
$("pSinTildes").addEventListener("change", () => { pSinTildes = $("pSinTildes").checked; recargarPractica(); });

/* ================= ESTADÍSTICAS ================= */
const NOMBRE_MODO = { debiles: "Practica tus errores", falladas: "Palabras difíciles" };
OPC_TIEMPO.forEach(o => NOMBRE_MODO["t" + o.v] = o.l);
OPC_PALABRAS.forEach(o => NOMBRE_MODO["w" + o.v] = o.l + " palabras");
let verLogros = new URLSearchParams(location.search).get("ver") === "logros"; // enlace desde los resultados
RUTAS.estadisticas = () => {
  const p = P();
  $("eTitulo").textContent = BD.cuenta && !BD.clase ? `Estadísticas de ${p.nombre}` : "Tus estadísticas";
  $("eLead").innerHTML = BD.clase ? `Tu progreso se guarda en tu clase, ${esc(BD.clase.clase)}.` : BD.cuenta ? "Tu progreso, récords y logros, guardados en tu cuenta."
    : NUBE_ACTIVA ? `Tu progreso se guarda solo en este navegador. <button class="enlace" data-a="crear-cuenta">Crea una cuenta gratuita</button> para no perderlo y tenerlo en cualquier dispositivo.`
    : "Tu progreso se guarda en este navegador. No hace falta registrarse.";
  const prac = p.tests.filter(t => t.tipo === "practica");
  const todos = p.tests.filter(t => t.tipo !== "nivel");
  const acc = todos.length ? Math.round(todos.reduce((s, t) => s + t.acc, 0) / todos.length) : 0;
  const ult = prac.slice(-5), prom = ult.length ? Math.round(ult.reduce((s, t) => s + t.ppm, 0) / ult.length) : 0;
  $("eTiles").innerHTML = [
    [Math.max(0, ...prac.map(t => t.ppm)) || "–", "mejor velocidad (palabras por minuto)"],
    [prom || "–", "media de las últimas 5 pruebas"],
    [acc ? acc + "%" : "–", "precisión media"],
    [racha(p) ? `${racha(p)}` : "0", "días seguidos", "fuego"]
  ].map(([b, s, c]) => `<div class="tile ${c || ""}"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join("");

  $("eResumen").textContent = todos.length ? `${pl(todos.length, "ejercicio")} · ${fmtTiempo(p.tiempo)} de práctica · ${pl(nivelesHechos(progreso()), "nivel", "niveles")} del curso` : "";
  pintarPruebas();
  pintarLogros(); pintarTarjetaCertificado();
  if (verLogros) { verLogros = false; requestAnimationFrame(() => $("eLogrosCard").scrollIntoView({ block: "start" })); }

  pintarTeclado($("eKb"));
  $("eKb").querySelectorAll(".k").forEach(k => {
    const s = p.teclas[k.dataset.k];
    if (s && s[0] >= 5) {
      const r = s[1] / s[0], pct = Math.min(90, Math.round(r * 400));
      k.style.background = `color-mix(in srgb, var(--red) ${pct}%, var(--key))`;
      k.title = `${Math.round(r * 100)} % de errores (${s[0]} pulsaciones)`;
      if (pct > 55) k.style.color = "#fff";
    }
  });
  const re = resumenErrores(p);
  $("eDebiles").style.display = re.debiles.length ? "" : "none"; // .btn tiene display propio, que anula hidden
  $("eErrores").innerHTML = re.debiles.length
    ? `Las letras en las que más te equivocas: ${re.debiles.map(([k, pct]) => `<b>${esc(k.toUpperCase())}</b> (${pct} %)`).join(" · ")}. El ejercicio dura 1 minuto y usa palabras con esas letras.`
    : re.suficientes ? "Ninguna letra supera el 4 % de errores, así que ahora mismo no hay teclas débiles que practicar."
    : "Todavía no hay datos suficientes. Cuando hayas escrito unas cuantas pruebas, aquí aparecerán las letras en las que más te equivocas y un ejercicio para practicarlas.";

};
/* «Tus pruebas»: gráfica e historial juntos, filtrados por duración. Cada filtro lleva el récord de esa prueba. */
let eFiltro = "", eTodas = false;
const NOMBRE_TEXTO = id => (TEXTOS.find(t => t.id === id) || leerPropios().find(t => "p_" + t.id === id) || {}).t;
function pintarPruebas() {
  const p = P(), modos = [...OPC_TIEMPO.map(o => "t" + o.v), ...OPC_PALABRAS.map(o => "w" + o.v)].filter(m => p.tests.some(t => t.modo === m && t.tipo === "practica"));
  const cond = { "": () => true, curso: t => ["curso", "leccion", "nivel"].includes(t.tipo), propio: t => t.tipo === "propio" };
  const filtros = [["", "Todo"], ...modos.map(m => [m, NOMBRE_MODO[m], p.records[m]])];
  if (p.tests.some(cond.propio)) filtros.push(["propio", "Texto propio y palabras difíciles"]);
  if (p.tests.some(cond.curso)) filtros.push(["curso", "Curso"]);
  if (!filtros.some(f => f[0] === eFiltro)) eFiltro = "";
  const sel = p.tests.filter(cond[eFiltro] || (t => t.modo === eFiltro && t.tipo === "practica"));
  $("eFiltros").hidden = filtros.length < 3;
  $("eFiltros").innerHTML = `<label for="eModo">Ver</label> <select id="eModo">${filtros.map(([v, n, r]) => `<option value="${v}"${v === eFiltro ? " selected" : ""}>${esc(n)}${r ? ` · récord ${r} ppm` : ""}</option>`).join("")}</select>`;
  dibujarGrafica((eFiltro === "" ? sel.filter(t => t.tipo === "practica") : sel).slice(-30));
  const nombre = t => t.tipo === "curso" ? (t.v === 3 ? `Curso · ${nivelPorId(t.id)?.t || ""}` : "Curso (versión anterior)") : t.tipo === "leccion" ? "Lección del curso antiguo" : t.tipo === "nivel" ? "Prueba de nivel" : t.tipo === "reto" ? `Competición · ${t.titulo || ""}` : t.modo === "falladas" ? "Palabras difíciles" : t.tipo === "propio" ? "Texto propio" : NOMBRE_MODO[t.modo] || "Práctica";
  const celda = t => { // el nombre del texto lleva a su página, con todo su historial
    const id = t.tipo === "practica" || t.tipo === "propio" ? textoDe(t) : null, n = id && NOMBRE_TEXTO(id);
    return esc(nombre(t)) + (!n ? "" : TEXTOS.some(x => x.id === id) ? ` · <a href="/test-de-mecanografia?texto=${esc(id)}">${esc(n)}</a>` : ` · ${esc(n)}`);
  };
  const hist = sel.slice(eTodas ? -100 : -10).reverse();
  $("eHist").innerHTML = hist.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Ejercicio</th><th class="n">PPM</th><th class="n">Precisión</th></tr></thead><tbody>${hist.map(t => {
    const f = new Date(t.d);
    return `<tr><td>${f.toLocaleDateString("es-ES", { day: "numeric", month: "short" })} ${f.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</td><td>${celda(t)}</td><td class="n">${Number(t.ppm) || 0}</td><td class="n">${Number(t.acc) || 0} %</td></tr>`;
  }).join("")}</tbody></table>${!eTodas && sel.length > 10 ? `<button class="btn ghost peq" id="eMas">Ver más</button>` : ""}`
    : `<p class="vacio-txt">Todavía no hay ejercicios. Puedes comenzar por el <a href="/curso-mecanografia">curso</a> o realizar una <a href="/test-de-mecanografia">prueba de velocidad</a>.</p>`;
  $("eBorrar").hidden = !p.tests.length;
}
$("eFiltros").addEventListener("change", e => { eFiltro = e.target.value; eTodas = false; pintarPruebas(); $("eModo").focus(); });
let roGraf = null;
function dibujarGrafica(datos) {
  const fig = $("eGraf");
  if (roGraf) roGraf.disconnect();
  if (datos.length < 2) { fig.innerHTML = `<div class="vacio">Realiza al menos 2 pruebas de práctica para ver tu evolución.</div>`; return; }
  fig.innerHTML = `<svg role="img" aria-label="Gráfica de tus últimas ${datos.length} pruebas: de ${datos[0].ppm} a ${datos[datos.length - 1].ppm} palabras por minuto, con un máximo de ${Math.max(...datos.map(d => d.ppm))}."></svg>`;
  const s = fig.firstChild;
  const draw = () => {
    const W = s.clientWidth, H = s.clientHeight; if (!W) return;
    const pl = 36, pr = 12, pt = 14, pb = 26;
    const max = Math.max(10, ...datos.map(d => d.ppm)), top = Math.ceil(max / 10) * 10;
    const x = i => pl + i * (W - pl - pr) / (datos.length - 1), y = v => pt + (1 - v / top) * (H - pt - pb);
    const pasos = top <= 40 ? 10 : top <= 100 ? 20 : top <= 200 ? 40 : 100;
    let g = "";
    for (let v = 0; v <= top; v += pasos) g += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${v}</text>`;
    const pts = datos.map((d, i) => `${x(i)},${y(d.ppm)}`).join(" ");
    const area = `${pl},${y(0)} ${pts} ${x(datos.length - 1)},${y(0)}`;
    const ultimo = datos[datos.length - 1];
    s.innerHTML = g + `<polygon points="${area}" fill="var(--ink)" opacity=".12"/><polyline points="${pts}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>` +
      datos.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.ppm)}" r="${W < 520 ? 3 : 4}" fill="var(--sheet)" stroke="var(--ink)" stroke-width="2"><title>${d.ppm} ppm · ${d.acc} %</title></circle>`).join("") +
      `<text x="${Math.min(x(datos.length - 1), W - pr)}" y="${Math.max(12, y(ultimo.ppm) - 10)}" text-anchor="end" font-size="13" font-weight="600" fill="var(--ink)">${ultimo.ppm} ppm</text>` +
      `<text x="${pl}" y="${H - 6}" font-size="12" fill="var(--mute)">${W < 520 ? "antes" : "pruebas más antiguas"}</text><text x="${W - pr}" y="${H - 6}" text-anchor="end" font-size="12" fill="var(--mute)">${W < 520 ? "ahora" : "más recientes"}</text>`;
  };
  roGraf = new ResizeObserver(draw); roGraf.observe(s);
}
$("v-estadisticas").addEventListener("click", e => {
  const id = e.target.id;
  if (id === "eDebiles") practicarErrores();
  if (id === "eMas") { eTodas = true; pintarPruebas(); }
  if (e.target.closest("[data-a=crear-cuenta]")) abrirCuenta("crear");
  if (id === "eBorrar") confirmar(BD.cuenta ? "¿Seguro que quieres borrar todo tu progreso, incluido el de tu cuenta en otros dispositivos? Esta acción no se puede deshacer." : "¿Seguro que quieres borrar todo tu progreso? Esta acción no se puede deshacer.", () => {
    const p = P(), keep = { nombre: p.nombre, email: p.email, invitado: p.invitado, premium: p.premium, clase: p.clase, creado: p.creado, certNombre: p.certNombre, prefs: p.prefs, reinicio: Date.now() };
    BD.perfiles[BD.activo] = Object.assign(Almacen.perfilVacio(p.nombre, p.email), keep); guardar(); ir();
  });
  if (e.target.closest("[data-a=cert]")) abrirCertificado();
});

/* ---------- Arranque (se llama desde index.html cuando todo está cargado) ---------- */
function iniciar() {
  // Aviso para quien edite los textos: cada texto debe tener exactamente las palabras que indica "n"
  TEXTOS.forEach(t => { const c = t.x.split(/\s+/).length; if (c !== t.n) console.warn(`El texto "${t.id}" tiene ${c} palabras y debería tener ${t.n}.`); });
  aplicarPrefs(); ir();
  iniciarCuentas();
}
