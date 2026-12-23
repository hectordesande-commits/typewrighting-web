/* =========================================================
   RANKING ONLINE DE LAS PRÁCTICAS
   - Un ranking por duración (1, 3 y 5 minutos), común a TODOS los textos de esa
     duración: cuenta la mejor marca de cada persona y se dice en qué texto la
     consiguió. Pocos a propósito: con poco tráfico, un ranking por texto saldría vacío.
   - TEXTOS_RANKING: un texto de cada duración, con el que se pide su ranking al servidor.
   - Se juega en la práctica normal: al terminar cualquier prueba de esas duraciones, el
     resultado se envía al servidor (funciones rk_* de Supabase, ver
     supabase-ranking.sql), que lo valida con su propio reloj, el ritmo de
     pulsaciones, la precisión mínima (90 %) y el máximo de 200 ppm.
   - Para APARECER en el ranking hace falta cuenta y un alias. Sin cuenta, el
     resultado se guarda en el servidor sin publicar (clave aleatoria del
     navegador) y pasa a la cuenta al iniciar sesión. [2026-12-07: ya NO; sin cuenta no se envía nada]
   - Página /ranking-de-mecanografia (vista interna "reto").
   ========================================================= */
const TEXTOS_RANKING = { 60: "ceramica", 180: "voluntario", 300: "panaderia" };
const RK_PREC_MIN = 90, RK_PPM_MAX = 200;
const RK_ACTIVO = !!(typeof CONFIG !== "undefined" && CONFIG.supabaseUrl && CONFIG.supabaseKey);
const hashRk = seg => seg === 60 ? "1-minuto" : `${seg / 60}-minutos`;
const paginaRk = seg => "/test-de-mecanografia-" + hashRk(seg);
const esTextoRanking = (seg, id) => !BD.clase && !!TEXTOS_RANKING[seg] && !EN_SEMANAL; // el reto semanal va aparte (reto-semanal.js)
const nombreDur = seg => seg === 60 ? "1 minuto" : `${seg / 60} minutos`;

/* ---------- Alias (misma comprobación que rk_alias_motivo() en el servidor, que es la que manda) ----------
   Tras cambiar estas listas: node _fuente/ranking_sql.js y ejecutar supabase-ranking.sql en Supabase, que además
   retira del ranking los alias ya publicados que no pasen el filtro nuevo.
   - ALIAS_PROHIBIDAS: palabra completa (también en plural y con letras repetidas: «puuuta»).
   - ALIAS_TROZOS: dentro de una palabra («hectorgay»). Los de 6 letras o más, también con el alias sin espacios.
   - ALIAS_INOCENTES: nombres y palabras normales que contienen un trozo (Caputo, Gayarre, Ignazio, Mari Contreras). */
const ALIAS_PROHIBIDAS = ["puta", "puto", "mierda", "polla", "cono", "culo", "pene", "pito", "zorra", "joder", "jodete", "hostia", "cabron", "cabrona", "marica", "maricon", "idiota", "imbecil", "subnormal", "retrasado", "retrasada", "mongolo", "gilipollas", "nazi", "hitler", "fuck", "shit", "bitch", "porno", "sexo", "verga", "pendejo", "chinga", "mamon", "facha", "negrata", "sudaca", "follar", "cojones", "huevon", "pajero", "paja", "tonto", "tonta", "estupido", "estupida", "violador", "terrorista", "furcia", "guarra", "capullo", "malparido", "hdp", "ctm", "reputa", "reputo", "putita", "putito", "puton", "putero", "cabrones", "maricona", "bollera", "travelo", "trolo", "culero", "lameculos", "comeculos", "caraculo", "ojete", "chocho", "tetas", "pezon", "semen", "mamada", "chupamela", "chupala", "follame", "ramera", "prostituta", "cornudo", "bastardo", "bastarda", "tarado", "tarada", "anormal", "mongol", "mongola", "perra", "pelotudo", "pelotuda", "boludo", "culiao", "gili", "moromierda", "matate", "suicidate", "muerete", "pedo", "pedofilo", "escoria", "sida", "fuk", "fucker", "dildo", "penis", "cock", "cunt", "slut", "porn", "sex", "rape", "cum", "boobs", "tits", "ass", "asshole", "fag", "jihad", "yihad"];
const ALIAS_TROZOS = ["gilipoll", "gilipuert", "hijoputa", "hijodeputa", "putamadre", "puta", "puto", "mierd", "mierda", "cabron", "maricon", "gay", "lesbian", "follad", "follar", "cojon", "pacojones", "polla", "fuck", "porno", "nazi", "hitler", "violador", "subnormal", "retrasad", "mongolic", "imbecil", "idiota", "estupid", "pendej", "masturb", "pederast", "pedofil", "nigger", "nigga", "faggot", "bitch", "pussy", "whore", "kkk"];
const ALIAS_INOCENTES = /(com|dis|di|im|am|ca)put[ao]|gay(ar|[oe]|ta|le)|(am|em)poll|ignazi|nazi(r|on)|maricon(tr|ch|su)/g;
const ALIAS_RESERVADOS = /typewright|admin|moderador|soporte|oficial/;
const ALIAS_SUGERIDOS = ["Lince veloz", "Halcón preciso", "Tecla ágil", "Cursor rápido", "Pluma ligera", "Búho atento", "Gacela tranquila", "Ardilla constante", "Cometa azul", "Rayo sereno", "Tortuga tenaz", "Delfín curioso", "Zorro paciente", "Mirlo puntual", "Nube veloz", "Faro despierto"];
const aliasSugerido = () => `${ALIAS_SUGERIDOS[Math.floor(Math.random() * ALIAS_SUGERIDOS.length)]} ${10 + Math.floor(Math.random() * 90)}`;
/* Cada palabra se busca con sus letras repetidas o no; la k cuenta como c («kabron») */
const patronAlias = p => p.replace(/k/g, "c").replace(/./g, "$&+");
const RE_PROHIBIDAS = new RegExp(`^(${ALIAS_PROHIBIDAS.map(patronAlias).join("|")})(s|es)?$`);
const RE_TROZOS = new RegExp(ALIAS_TROZOS.map(patronAlias).join("|"));
const RE_TROZOS_LARGOS = new RegExp(ALIAS_TROZOS.filter(p => p.length >= 6).map(patronAlias).join("|"));
/* El alias sin tildes, leído de tres formas: números como letras (con 1 = i y con 1 = l) y sin números («puta91») */
function variantesAlias(a) {
  const tr = { á: "a", é: "e", í: "i", ó: "o", ú: "u", ü: "u", ñ: "n", k: "c", _: " ", ".": " ", "-": " " };
  const cifras = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t" };
  const n = a.toLowerCase().replace(/./g, c => tr[c] ?? c);
  return [n.replace(/[013457]/g, c => cifras[c]), n.replace(/[013457]/g, c => c === "1" ? "l" : cifras[c]), n.replace(/[0-9]/g, " ")];
}
function aliasOfensivo(a) {
  const limpia = s => s.replace(ALIAS_INOCENTES, " ");
  return variantesAlias(a).some(n => {
    const junto = n.replace(/ /g, "");
    return RE_PROHIBIDAS.test(junto) || RE_TROZOS_LARGOS.test(limpia(junto)) || n.split(" ").some(t => RE_PROHIBIDAS.test(t) || RE_TROZOS.test(limpia(t)));
  });
}
function motivoAlias(a) {
  a = (a || "").trim().replace(/\s+/g, " ");
  if (a.length < 3 || a.length > 20) return "El alias debe tener entre 3 y 20 caracteres.";
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 _.-]+$/.test(a)) return "Usa solo letras, números, espacios, puntos, guiones y guiones bajos.";
  if (/[0-9]{6,}/.test(a)) return "El alias no puede contener números largos.";
  if (aliasOfensivo(a)) return "Ese alias no está permitido. Elige otro.";
  const junto = variantesAlias(a)[0].replace(/ /g, "");
  if (ALIAS_RESERVADOS.test(junto)) return "Ese alias está reservado. Elige otro.";
  return "";
}

/* ---------- Servidor ---------- */
const rk = { token: null, tiempos: [], texto: null, seg: 0, tipo: null, alias: undefined };
const conSesion = () => !BD.clase && typeof sesion !== "undefined" && !!sesion;
const conCuenta = () => typeof BD !== "undefined" && !!BD.cuenta;
/* Sin cuenta no se guarda nada en el servidor: el jugador es siempre el de la cuenta (auth.uid()).
   El parámetro p_clave del servidor (jugadores sin cuenta) ya no se usa: se manda null. */
const claveJugador = () => null;
async function rpcRk(fn, args, usarSesion = true) {
  const h = { "Content-Type": "application/json", apikey: CONFIG.supabaseKey };
  const tok = usarSesion && conSesion() && sesion.access_token;
  if (tok) h.Authorization = "Bearer " + tok;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(CONFIG.supabaseUrl + "/rest/v1/rpc/" + fn, { method: "POST", headers: h, body: JSON.stringify(args), signal: ctl.signal });
    if (r.status === 401 && tok) return rpcRk(fn, args, false); // sesión caducada: como invitado
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
/* Si hay sesión guardada, espera (máx. 4 s) a que cuentas.js la recupere, para que el servidor sepa quién es */
function esperarSesion() {
  let guardada = false;
  try { guardada = !!localStorage.getItem("typewrighting-sesion"); } catch (e) {}
  if (!guardada || typeof sesion === "undefined" || sesion) return Promise.resolve();
  return new Promise(ok => { const t0 = Date.now(), i = setInterval(() => { if (sesion || Date.now() - t0 > 4000) { clearInterval(i); ok(); } }, 150); });
}
/* Al crear la cuenta se marca (o no) «Tengo 14 años o más y acepto aparecer en el ranking» con un alias
   (user_metadata rk_acepto / rk_alias). Con sesión: si aceptó y aún no tiene alias en el servidor, se le pone;
   si no aceptó, no participa (prefs.rkFuera) hasta que lo active en Ajustes. */
async function sincronizarAliasRk(vuelve) { // vuelve = acaba de pulsar «Volver al ranking»
  if (!RK_ACTIVO || !conSesion()) return;
  try {
    const r = await rpcRk("rk_vincular", { p_clave: null });
    rk.alias = r && r.alias;
    const meta = (sesion.user && sesion.user.user_metadata) || {};
    if (!rk.alias && meta.rk_acepto === true && !fueraRk()) {
      // Pudo salir del ranking en otro dispositivo y este no saberlo todavía: manda lo guardado en su cuenta
      if (vuelve !== true) {
        const { data, error } = await sb.from("progreso").select("datos").maybeSingle();
        if (error || data?.datos?.prefs?.rkFuera || fueraRk()) return;
      }
      const a = motivoAlias(meta.rk_alias) ? aliasSugerido() : meta.rk_alias;
      let x = await rpcRk("rk_publicar", { p_clave: null, p_alias: a, p_acepto: true });
      if (x.error === "ocupado") x = await rpcRk("rk_publicar", { p_clave: null, p_alias: aliasSugerido(), p_acepto: true });
      if (x.alias) rk.alias = x.alias;
    }
    if (!rk.alias && meta.rk_acepto === false && prefs().rkFuera === undefined) cambiarPref("rkFuera", true);
  } catch (e) {}
}
if (RK_ACTIVO) esperarSesion().then(() => sincronizarAliasRk());

/* ---------- En la práctica: se llama desde app.js ---------- */
/* Preparar una prueba: cuentan las de 1, 3 y 5 minutos con cualquier texto de la web */
const fueraRk = () => !!BD.clase || typeof prefs === "function" && !!prefs().rkFuera; // «Salir del ranking» en Ajustes: no se envía nada
function rkPreparar(seg, texto) {
  rk.token = null; rk.tiempos = [];
  rk.seg = seg; rk.texto = texto && esTextoRanking(seg, texto.id) && !fueraRk() ? texto : null;
  return !!rk.texto;
}
function rkTecla(motor) {
  if (!rk.texto || !motor || !motor.enMarcha()) return;
  rk.tiempos.push(Math.round(performance.now()));
  if (rk.tiempos.length === 1 && RK_ACTIVO && conSesion()) // sin cuenta no se envía nada
    rk.token = rpcRk("rk_empezar", { p_clave: claveJugador(true), p_texto: rk.texto.id }).catch(() => ({ error: "red" }));
}
const MOTIVOS_RK = {
  reloj: "El tiempo medido por el servidor no coincide con el de tu navegador (puede deberse a una conexión lenta o a cambiar de pestaña). Este resultado no entra en el ranking.",
  velocidad: `La velocidad supera el máximo admitido en el ranking (${RK_PPM_MAX} ppm).`,
  ritmo: "El ritmo de las pulsaciones no corresponde al de una persona escribiendo. Si crees que es un error, escríbenos a administracion@typewrighting.es.",
  pulsaciones: "El número de pulsaciones no corresponde al texto. Este resultado no entra en el ranking.",
  precision: `Para entrar en el ranking necesitas al menos un ${RK_PREC_MIN} % de precisión.`,
  pausa: "Las pruebas con pausa no entran en el ranking.",
  texto: "Este texto ya no forma parte del ranking. Recarga la página.",
  rapido: "Has empezado demasiadas pruebas seguidas. Espera unos segundos.",
  limite: "Has alcanzado el máximo de pruebas de ranking por hora. Vuelve a intentarlo más tarde.",
  "limite-ip": "Se han creado demasiados jugadores desde esta conexión hoy. Vuelve a intentarlo mañana.",
  red: "No se ha podido conectar con el ranking. Tu resultado se ha guardado en tus estadísticas."
};
const textoMotivoRk = m => MOTIVOS_RK[m] || `No se ha podido registrar este resultado en el ranking (${String(m || "desconocido").slice(0, 30)}).`;

/* Al terminar la prueba: devuelve el HTML del recuadro de ranking y envía el resultado */
function rkFin(d) {
  if (!rk.texto) return "";
  const caja = `<div class="rk-res" id="pRank" aria-live="polite">`;
  if (!RK_ACTIVO) return "";
  if (d.pausa) return caja + `<p class="nota">${textoMotivoRk("pausa")}</p></div>`;
  if (d.restante > 0) return "";
  if (d.precision < RK_PREC_MIN) return caja + `<p class="nota">${textoMotivoRk("precision")}</p></div>`;
  if (!conSesion()) { puestoSinCuenta(d, rk.texto, rk.seg); return caja + `<p class="nota">Calculando tu puesto…</p></div>`; }
  if (!rk.token) return caja + `<p class="nota">${textoMotivoRk("red")}</p></div>`;
  const ts = rk.tiempos, intervalos = ts.slice(1).map((x, i) => Math.min(60000, x - ts[i])), tokP = rk.token, texto = rk.texto;
  (async () => {
    let res;
    try {
      const ini = await tokP;
      res = !ini || ini.error ? { estado: "rechazado", motivo: ini?.error || "red" }
        : await rpcRk("rk_terminar", { p_clave: claveJugador(true), p_token: ini.token, p_correctos: d.correctos, p_precision: d.precision, p_tiempos: intervalos });
    } catch (e) { res = { estado: "rechazado", motivo: "red" }; }
    if (res.estado === "ok") { const p = P(); const t = p.tests[p.tests.length - 1]; if (t) { t.rk = texto.id; Almacen.guardar(BD); } }
    pintarRkRes(res, texto);
  })();
  return caja + `<p class="nota">Enviando tu resultado al ranking…</p></div>`;
}
/* Sin cuenta: no se guarda nada; se calcula el puesto que tendría con el ranking público */
async function puestoSinCuenta(d, texto, seg) {
  const ppm = Math.round(d.correctos / 5 / (seg / 60) * 10) / 10;
  let linea = "";
  try {
    const r = await rpcRk("rk_ranking", { p_clave: null, p_texto: TEXTOS_RANKING[seg] });
    const delante = (r.filas || []).filter(f => f.ppm > ppm).length, total = (r.total || 0) + 1;
    linea = delante >= 50 && r.total > 50 ? `Con ${Math.round(ppm)} ppm quedarías fuera de los 50 primeros del ranking de ${nombreDur(seg)}.` : `Con ${Math.round(ppm)} ppm estarías en el puesto ${delante + 1} de ${total} del ranking de ${nombreDur(seg)}.`;
  } catch (e) {}
  const el = $("pRank"); if (!el) return;
  el.innerHTML = `${linea ? `<p><b>${esc(linea)}</b></p>` : ""}<p class="nota">Regístrate para salir en el ranking y guardar tus resultados. Sin cuenta, este resultado no se guarda en el ranking.</p>
    <div class="res-btns"><button class="btn" data-a="rk-cuenta">Crear cuenta gratuita</button><button class="btn ghost" data-a="rk-entrar">Ya tengo cuenta</button></div>`;
}
function pintarRkRes(res, texto) {
  const e = $("pRank"); if (!e) return;
  const enlace = `<a href="/ranking-de-mecanografia#${hashRk(rk.seg)}">ranking de ${nombreDur(rk.seg)}</a>`;
  if (res.estado !== "ok") { e.innerHTML = `<p class="nota">${esc(textoMotivoRk(res.motivo))}</p>`; return; }
  rk.alias = res.alias;
  delete rkCache[rk.seg]; pintarPaneles();
  if (!res.alias && !conSesion()) {
    e.innerHTML = `<p><b>Con este resultado estarías en el puesto ${res.puesto} de ${res.total} del ${enlace}.</b></p>
      <p class="nota">Para aparecer en el ranking necesitas una cuenta gratuita. Tu resultado queda guardado: cuando la crees o inicies sesión en este navegador, pasará a tu cuenta.</p>
      <div class="res-btns"><button class="btn" data-a="rk-cuenta">Crear cuenta gratuita</button><button class="btn ghost" data-a="rk-entrar">Ya tengo cuenta</button></div>`;
    return;
  }
  const meta = (conSesion() && sesion.user && sesion.user.user_metadata) || {};
  e.innerHTML = `<p><b>${res.mejora ? "Nueva marca en el" : "Tu mejor marca te sitúa en el"} puesto ${res.puesto} de ${res.total} del ${enlace}.</b></p>${res.alias ? "" : meta.rk_acepto === false ? `<p class="nota">No apareces en el ranking porque no lo aceptaste al crear la cuenta. Puedes activarlo en Ajustes.</p>` : bloqueUnirse()}`;
}
/* Primera vez con cuenta: un solo clic con un alias propuesto. A partir de ahí, cada resultado válido se publica solo.
   El clic es el consentimiento (RGPD) y la confirmación de edad (14 años, LOPDGDD art. 7); no se publica nada sin él. */
function bloqueUnirse() {
  rk.propuesto = rk.propuesto || aliasSugerido();
  return `<div class="rk-unirse" id="rkUnirse">
    <div class="res-btns"><button class="btn" data-a="rk-unirme">Aparecer en el ranking como «${esc(rk.propuesto)}»</button><button class="btn ghost" data-a="rk-otro">Elegir otro alias</button></div>
    <p class="nota">Solo se pide una vez: a partir de ahora, tu mejor resultado en las pruebas de 1, 3 y 5 minutos se publicará automáticamente con tu alias, junto al texto en el que lo hiciste. Al pulsar confirmas que tienes 14 años o más (o el permiso de tu madre, padre o tutor). Puedes cambiar el alias o salir del ranking cuando quieras en Ajustes. <a href="/privacidad#ranking">Más información</a></p>
    <p class="cuenta-msg error" id="rkUnirseMsg" hidden></p>
  </div>`;
}
async function unirse(alias, intento = 0) {
  const msg = $("rkUnirseMsg");
  try {
    const r = await rpcRk("rk_publicar", { p_clave: claveJugador(true), p_alias: alias, p_acepto: true });
    if (r.error === "ocupado" && intento < 3 && alias === rk.propuesto) { rk.propuesto = aliasSugerido(); return unirse(rk.propuesto, intento + 1); }
    if (r.error) { if (msg) { msg.textContent = r.error === "cuenta" ? "Necesitas iniciar sesión." : r.error === "rapido" ? "Espera unos segundos y vuelve a intentarlo." : "No se ha podido usar ese alias. Elige otro."; msg.hidden = false; } return false; }
    rk.alias = r.alias;
    const caja = $("rkUnirse"); if (caja) caja.outerHTML = `<p class="nota">Ya apareces en el ranking como <b>${esc(r.alias)}</b>. Tus próximos resultados se publicarán automáticamente.</p>`;
    anunciar(`Ya apareces en el ranking como ${r.alias}.`);
    medir("ranking-publicado");
    if (vistaActual === "reto") cargarRanking();
    return true;
  } catch (e) { if (msg) { msg.textContent = textoMotivoRk("red"); msg.hidden = false; } return false; }
}
function formAlias(alias) {
  const nuevo = !rk.alias;
  return `<form class="comp-pub" id="rkPub" novalidate>
    <h3>${nuevo ? "Elige cómo apareces en el ranking" : "Cambiar alias"}</h3>
    <label for="rkAlias">Alias público</label>
    <div class="comp-pub-fila"><input id="rkAlias" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(alias || aliasSugerido())}" aria-describedby="rkAliasAyuda"><button class="btn">Publicar</button></div>
    <p class="nota" id="rkAliasAyuda">No uses tu nombre real ni tu correo. Puedes cambiarlo o borrarlo cuando quieras. Los alias ofensivos se retiran del ranking junto con sus resultados.</p>
    ${nuevo ? `<label class="comp-acepto"><input type="checkbox" id="rkAcepto"> Tengo 14 años o más (o el permiso de mi madre, padre o tutor) y acepto que este alias y mis resultados válidos se publiquen automáticamente en el ranking. <a href="/privacidad#ranking">Más información</a></label>` : ""}
    <p class="cuenta-msg error" id="rkPubMsg" hidden></p>
  </form>`;
}
async function publicarAlias(f) {
  const a = $("rkAlias").value.trim().replace(/\s+/g, " "), msg = $("rkPubMsg");
  const mal = motivoAlias(a) || ($("rkAcepto") && !$("rkAcepto").checked ? "Para aparecer en el ranking tienes que marcar la casilla de aceptación." : "");
  if (mal) { msg.textContent = mal; msg.hidden = false; return; }
  msg.hidden = true; f.querySelector("button").disabled = true;
  try {
    const r = await rpcRk("rk_publicar", { p_clave: claveJugador(true), p_alias: a, p_acepto: true });
    if (r.error) {
      msg.textContent = r.error === "ocupado" ? "Ese alias ya lo usa otra persona. Elige otro." : r.error === "rapido" ? "Espera unos segundos antes de volver a cambiar el alias." : r.error === "cuenta" ? "Necesitas iniciar sesión para publicar un alias." : r.error === "acepto" ? "Tienes que marcar la casilla de aceptación." : "Ese alias no está permitido. Elige otro.";
      msg.hidden = false; f.querySelector("button").disabled = false; return;
    }
    rk.alias = r.alias;
    f.outerHTML = `<p class="nota">Apareces en el ranking como <b>${esc(r.alias)}</b>.</p>`;
    if (!$("mAjustes").hidden) pintarRankingAjustes();
    anunciar(`Publicado en el ranking como ${r.alias}.`);
    medir("ranking-publicado");
    if (vistaActual === "reto") cargarRanking();
  } catch (e) { msg.textContent = textoMotivoRk("red"); msg.hidden = false; f.querySelector("button").disabled = false; }
}
function abrirCuentaRk(vista) {
  try { sessionStorage.setItem("tw-volver", location.pathname + location.hash); } catch (e) {}
  if (typeof abrirCuenta === "function") abrirCuenta(vista);
}
document.addEventListener("submit", e => { if (e.target.id === "rkPub") { e.preventDefault(); publicarAlias(e.target); } });
document.addEventListener("click", e => {
  const b = e.target.closest("button[data-a]"); if (!b) return;
  if (b.dataset.a === "rk-cuenta") abrirCuentaRk("crear");
  else if (b.dataset.a === "rk-entrar") abrirCuentaRk("entrar");
  else if (b.dataset.a === "rk-unirme") { b.disabled = true; unirse(rk.propuesto).then(ok => { if (!ok) b.disabled = false; }); }
  else if (b.dataset.a === "rk-otro") { const c = $("rkUnirse"); c.insertAdjacentHTML("afterend", formAlias(rk.propuesto)); c.remove(); $("rkAlias").focus(); $("rkAlias").select(); }
});

/* ---------- Página del ranking ---------- */
const DURS_RANKING = Object.keys(TEXTOS_RANKING).map(Number);
let rkVista = DURS_RANKING[0];
RUTAS.reto = arg => {
  const h = location.hash.slice(1), porId = DURS_RANKING.find(s => hashRk(s) === h || TEXTOS.some(t => t.id === h && t.n === OPC_TIEMPO.find(o => o.v === s).n)); // también los enlaces antiguos, con el id del texto
  if (porId) rkVista = porId;
  $("rkTipo").innerHTML = DURS_RANKING.map(s => `<button type="button" data-t="${s}" class="${s === rkVista ? "on" : ""}">${nombreDur(s)}</button>`).join("");
  cargarRanking();
};
async function cargarRanking(seg = rkVista) {
  rkVista = seg;
  document.querySelectorAll("#rkTipo button").forEach(b => b.classList.toggle("on", +b.dataset.t === seg));
  $("rkPracticar").href = paginaRk(seg);
  $("rkPracticar").textContent = `Hacer la prueba de ${nombreDur(seg)}`;
  if (!RK_ACTIVO) { $("rkInfo").textContent = "El ranking no está disponible en esta versión de la web."; return; }
  $("rkInfo").textContent = "Cargando el ranking…";
  try {
    await esperarSesion();
    const r = await rpcRk("rk_ranking", { p_clave: claveJugador(false), p_texto: TEXTOS_RANKING[seg] });
    if (rkVista === seg) pintarRanking(r, seg);
  } catch (e) {
    $("rkInfo").textContent = "El ranking no está disponible en este momento. Inténtalo de nuevo más tarde.";
    $("rkTabla").innerHTML = ""; $("rkYo").innerHTML = "";
  }
}
/* Tabla de clasificación, con el texto de cada marca. La usan esta página y el panel de la práctica. */
function tablaRk(filas, seg) {
  if (!filas.length) return "";
  const texto = f => { const t = TEXTOS.find(x => x.id === (f.texto || TEXTOS_RANKING[seg])); return t ? `<a href="/test-de-mecanografia?texto=${t.id}">${esc(t.t)}</a>` : ""; };
  return `<table class="rk-tabla rk-textos"><caption class="sr">Ranking de la prueba de ${nombreDur(seg)}</caption>
    <thead><tr><th scope="col">Puesto</th><th scope="col">Alias</th><th scope="col">ppm</th><th scope="col">Precisión</th></tr></thead>
    <tbody>${filas.map(f => `<tr${f.yo ? ` class="yo"` : ""}><td>${f.pos}</td><td>${f.alias ? esc(f.alias) : "<i>Tú (sin publicar)</i>"}${f.yo && f.alias ? ` <span class="rk-tu">(tú)</span>` : ""}<small>${texto(f)}</small></td><td><b>${Math.round(f.ppm)}</b></td><td>${f.prec}%</td></tr>`).join("")}</tbody></table>`;
}
/* Panel de la práctica: los 5 primeros de esa duración y tu puesto. Se guarda un minuto para no repetir la consulta. */
const rkCache = {};
async function rkPanel(el, seg) {
  el.hidden = !RK_ACTIVO || !TEXTOS_RANKING[seg] || !!BD.clase;
  el.dataset.seg = seg;
  if (el.hidden) return;
  const cab = `<h2>Ranking de ${nombreDur(seg)}</h2>`, pie = `<p class="nota"><a href="/ranking-de-mecanografia#${hashRk(seg)}">Ver el ranking completo</a></p>`;
  const pinta = r => {
    if (el.dataset.seg !== String(seg)) return;
    const f = (r.filas || []).slice(0, 5), yo = r.yo && !f.some(x => x.yo) ? `<p>Tu puesto: <b>${r.yo.pos}.º</b> de ${r.total}, con ${Math.round(r.yo.ppm)} ppm.</p>` : "";
    el.innerHTML = cab + `<p class="nota">Vale cualquier texto de ${nombreDur(seg)}, con un ${RK_PREC_MIN} % de precisión o más y sin pausas.</p>` + (f.length ? tablaRk(f, seg) : `<p>Todavía no hay nadie. El primer resultado lo encabezará.</p>`) + yo + pie;
  };
  const c = rkCache[seg];
  if (c && Date.now() - c.d < 6e4) { pinta(c.r); return; }
  if (!el.innerHTML.startsWith(cab)) el.innerHTML = cab + `<p class="nota">Cargando el ranking…</p>`;
  try {
    await esperarSesion();
    const r = await rpcRk("rk_ranking", { p_clave: null, p_texto: TEXTOS_RANKING[seg] });
    rkCache[seg] = { d: Date.now(), r }; pinta(r);
  } catch (e) { if (el.dataset.seg === String(seg)) el.innerHTML = cab + `<p class="nota">El ranking no está disponible en este momento.</p>`; }
}
function pintarRanking(r, seg) {
  const filas = r.filas || [], n = r.total || 0, quien = n === 1 ? "1 participante" : `${n} participantes`;
  rk.alias = r.alias;
  $("rkInfo").textContent = n === 0 ? "Todavía no hay nadie en este ranking. Quien publique el primer resultado lo encabezará."
    : n < 5 ? `${quien}. El ranking acaba de empezar: los primeros puestos están al alcance de cualquiera.` : `${quien}.`;
  $("rkTabla").innerHTML = tablaRk(filas, seg);
  const yo = r.yo, fuera = yo && !filas.some(f => f.yo);
  let pie = fuera ? `<p>Tu posición: <b>${yo.pos}.º</b> con ${Math.round(yo.ppm)} ppm.</p>` : "";
  if (r.cuenta && r.alias) pie += `<p class="nota">Apareces como <b>${esc(r.alias)}</b>. <button class="enlace" data-a="alias">Cambiar alias</button> · <button class="enlace" data-a="borrar">Borrar mis datos del ranking</button></p>`;
  else if (r.cuenta && fueraRk()) pie += `<p class="nota">Has salido del ranking: tus resultados no se envían. Puedes volver en Ajustes.</p>`;
  else if (r.cuenta) pie += bloqueUnirse();
  else if (BD.clase) pie += `<p class="nota">Con el código de clase puedes hacer estas pruebas, pero tu marca no se publica en el ranking.</p>`;
  else pie += `<p class="nota">Regístrate para salir en el ranking y guardar tus resultados. <button class="enlace" data-a="rk-cuenta">Crear cuenta gratuita</button> · <button class="enlace" data-a="rk-entrar">Iniciar sesión</button></p>`;
  $("rkYo").innerHTML = pie;
}
$("rkTipo").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b) { history.replaceState(null, "", "#" + hashRk(+b.dataset.t)); cargarRanking(+b.dataset.t); } });
$("rkYo").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.a === "alias") {
    $("rkYo").insertAdjacentHTML("beforeend", formAlias(rk.alias));
    b.closest("p").remove(); $("rkAlias").focus(); $("rkAlias").select();
  } else if (b.dataset.a === "borrar") {
    if (!confirm("Se borrarán tu alias y todos tus resultados del ranking y no se enviarán los próximos. Tus estadísticas no cambian. ¿Continuar?")) return;
    try { await rpcRk("rk_borrar", { p_clave: null }); rk.alias = null; cambiarPref("rkFuera", true); aviso("Tus datos del ranking se han borrado."); cargarRanking(); }
    catch (x) { aviso(textoMotivoRk("red")); }
  }
});

/* ---------- Ajustes: alias y salir del ranking ---------- */
function pintarRankingAjustes() {
  const el = $("ajRanking"); if (!el) return;
  if (!RK_ACTIVO) { el.innerHTML = ""; return; }
  let txt, btns;
  if (fueraRk()) { txt = "Has salido del ranking: tus resultados no se envían ni se publican."; btns = `<button class="btn ghost" data-rk="volver">Volver al ranking</button>`; }
  else if (conCuenta() && rk.alias) { txt = `Apareces como <b>${esc(rk.alias)}</b>. Tu mejor resultado en las pruebas de 1, 3 y 5 minutos se publica automáticamente.`; btns = `<button class="btn ghost" data-rk="alias">Cambiar alias</button><button class="btn ghost" data-rk="salir">Salir del ranking</button>`; }
  else if (conCuenta()) { txt = "Con tu primer resultado en una prueba de 1, 3 o 5 minutos podrás aparecer con un alias."; btns = `<button class="btn ghost" data-rk="salir">No participar</button>`; }
  else { txt = "Para aparecer en el ranking necesitas una cuenta. Sin cuenta, tus resultados no se envían."; btns = ""; }
  el.innerHTML = `<div><b>Participación</b><span>${txt}</span></div><div class="aj-rk-btns">${btns}</div>`;
}
$("ajRanking")?.addEventListener("click", async e => {
  const b = e.target.closest("button[data-rk]"); if (!b) return;
  const a = b.dataset.rk;
  if (a === "volver") { cambiarPref("rkFuera", false); pintarRankingAjustes(); sincronizarAliasRk(true); return; }
  if (a === "alias") { $("ajRanking").insertAdjacentHTML("afterend", formAlias(rk.alias)); b.disabled = true; $("rkAlias").focus(); $("rkAlias").select(); return; }
  if (a === "salir") {
    if (!confirm("Se borrarán tu alias y tus resultados del ranking y no se enviarán los próximos. Tus estadísticas no cambian. ¿Continuar?")) return;
    try { if (conSesion()) await rpcRk("rk_borrar", { p_clave: null }); } catch (x) { aviso(textoMotivoRk("red")); return; }
    rk.alias = null; cambiarPref("rkFuera", true); pintarRankingAjustes(); $("rkPub")?.remove();
    aviso("Has salido del ranking.");
    if (vistaActual === "reto") cargarRanking();
  }
});
