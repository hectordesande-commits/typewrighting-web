/* =========================================================
   NEWSLETTER (doble confirmación con Supabase)
   - Sin cuenta: el formulario pide el correo y una casilla sin marcar.
     Supabase envía un correo con un enlace (signInWithOtp). La suscripción
     solo se activa al abrirlo: un disparador de la base de datos la da de
     alta cuando el correo queda confirmado (ver supabase-newsletter.sql).
     Al confirmar se crea una cuenta sin contraseña con ese correo.
   - Con cuenta: un clic (nl_confirmar), porque el correo ya está confirmado.
   - Baja: Ajustes → Newsletter, o /newsletter?baja=<token> (enlace de cada envío).
   - Usa cargarLib(), sb, sesion y NUBE_ACTIVA de cuentas.js.
   ========================================================= */
const NL_PENDIENTE = "tw-nl-pendiente"; // correo que pidió la suscripción en este navegador (por si ya tenía cuenta)
const RUTA_NL = "/newsletter";
const enPaginaNl = () => location.pathname.replace(/\.html$/, "").replace(/(.)\/+$/, "$1") === RUTA_NL;
let nlEstadoCache; // "activo" | "baja" | null (sin suscripción) | undefined (sin consultar)

function conSesionNl() { return NUBE_ACTIVA && BD.cuenta && sesion && !BD.cuenta.caducada; }
async function rpcNl(fn, args) {
  await cargarLib();
  const { data, error } = await sb.rpc(fn, args || {});
  if (error) throw error;
  return data;
}
function msgNl(form, t, error) {
  const m = form.querySelector(".nl-msg"); if (!m) return;
  m.innerHTML = t; m.hidden = !t; m.classList.toggle("error", !!error);
}
function estadoPaginaNl(html) {
  const el = document.getElementById("nlEstado"); if (!el) return;
  el.innerHTML = html; el.hidden = !html;
}
const ERRORES_NL = {
  over_email_send_rate_limit: "Se han enviado demasiados correos en poco tiempo. Inténtalo de nuevo dentro de un rato.",
  email_address_invalid: "La dirección de correo electrónico no es válida.",
  otp_disabled: "Ahora mismo no se pueden hacer suscripciones nuevas. Inténtalo más tarde.",
  email_address_not_authorized: "Ahora mismo no podemos enviar el correo de confirmación. Inténtalo de nuevo más tarde."
};
function textoErrorNl(e) {
  if (!navigator.onLine) return "No hay conexión a internet.";
  if (e && ERRORES_NL[e.code]) return ERRORES_NL[e.code];
  if (e && /rate limit|seconds/i.test(e.message || "")) return ERRORES_NL.over_email_send_rate_limit;
  if (e && /not authorized|sending .*email/i.test(e.message || "")) return ERRORES_NL.email_address_not_authorized;
  return "No se ha podido completar. Inténtalo de nuevo en unos instantes.";
}

/* ---------- Pintar las cajas según haya sesión o no ---------- */
function pintarCajasNl() {
  document.querySelectorAll(".nl-caja").forEach(caja => {
    if (!NUBE_ACTIVA) { caja.hidden = true; return; }
    caja.hidden = false;
    const f = caja.querySelector(".nl-form"), fila = f.querySelector(".nl-fila"), casilla = f.querySelector(".nl-acepto");
    const input = f.querySelector("input[name=email]"), boton = f.querySelector("button[type=submit]");
    if (conSesionNl()) {
      if (nlEstadoCache === "activo") {
        fila.hidden = true; casilla.hidden = true;
        msgNl(f, `Ya estás suscrito con <b>${esc(BD.cuenta.email)}</b>. Puedes darte de baja en <button type="button" class="enlace" data-nl="ajustes">Ajustes</button>.`);
        return;
      }
      fila.hidden = false; casilla.hidden = false;
      input.value = BD.cuenta.email; input.readOnly = true;
      boton.textContent = "Suscribirme";
    } else {
      fila.hidden = false; casilla.hidden = false; input.readOnly = false;
      if (input.value === (BD.cuenta && BD.cuenta.email)) input.value = "";
    }
  });
}

/* ---------- Alta ---------- */
async function enviarNl(f) {
  const input = f.querySelector("input[name=email]"), acepto = f.querySelector("input[name=acepto]");
  const boton = f.querySelector("button[type=submit]"), email = input.value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msgNl(f, "Escribe una dirección de correo electrónico válida.", true); input.focus(); return; }
  if (!acepto.checked) { msgNl(f, "Para suscribirte, marca la casilla de aceptación.", true); acepto.focus(); return; }
  boton.disabled = true; const txt = boton.textContent; boton.textContent = "Espera, por favor…"; msgNl(f, "");
  try {
    if (conSesionNl() && email === (BD.cuenta.email || "").toLowerCase()) {
      nlEstadoCache = await rpcNl("nl_confirmar", { p_origen: "web" });
      medir("newsletter-alta", { via: "cuenta" });
      pintarCajasNl(); pintarNlAjustes();
      aviso("✓ Te has suscrito a la newsletter.");
      return;
    }
    await cargarLib();
    const { error } = await sb.auth.signInWithOtp({ email, options: {
      shouldCreateUser: true,
      emailRedirectTo: location.origin + RUTA_NL,
      data: { newsletter: true, nl_solo: true }
    } });
    if (error) { msgNl(f, textoErrorNl(error), true); return; }
    localStorage.setItem(NL_PENDIENTE, email);
    medir("newsletter-pedida");
    f.querySelector(".nl-fila").hidden = true; f.querySelector(".nl-acepto").hidden = true;
    msgNl(f, `<b>Revisa tu correo.</b> Te hemos enviado un enlace a <b>${esc(email)}</b>. La suscripción se activa cuando lo abras. Si no lo ves en unos minutos, mira en la carpeta de correo no deseado.`);
  } catch (e) {
    msgNl(f, textoErrorNl(e), true);
  } finally {
    if (boton.isConnected) { boton.disabled = false; boton.textContent = txt; }
  }
}
document.addEventListener("submit", e => {
  const f = e.target.closest(".nl-form"); if (!f) return;
  e.preventDefault(); enviarNl(f);
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-nl]"); if (!b) return;
  const a = b.dataset.nl;
  if (a === "ajustes") abrirAjustes();
  if (a === "contrasena") abrirCuenta("nueva");
  if (a === "acceder") abrirCuenta("entrar");
});

/* ---------- Después de iniciar sesión (lo llama cuentas.js) ---------- */
async function sincronizarNl() {
  if (!conSesionNl()) return;
  try { nlEstadoCache = await rpcNl("nl_estado"); } catch (e) { return; }
  const pedido = (localStorage.getItem(NL_PENDIENTE) || "").toLowerCase();
  const email = (BD.cuenta.email || "").toLowerCase();
  // Ya tenía cuenta: el enlace del correo solo inicia sesión, así que la suscripción se activa aquí
  if (pedido && pedido === email && nlEstadoCache !== "activo") {
    try { nlEstadoCache = await rpcNl("nl_confirmar", { p_origen: "formulario" }); medir("newsletter-alta", { via: "enlace" }); } catch (e) {}
  }
  if (pedido === email) localStorage.removeItem(NL_PENDIENTE);
  if (enPaginaNl() && nlEstadoCache === "activo" && pedido === email) {
    const meta = (sesion.user && sesion.user.user_metadata) || {};
    estadoPaginaNl(`<p><b>✓ Suscripción confirmada.</b> Recibirás los próximos correos en <b>${esc(BD.cuenta.email)}</b>.</p>` +
      (meta.nl_solo ? `<p class="nota">También tienes una cuenta gratuita con ese correo, que guarda tu progreso en la nube. Para usarla en otro dispositivo, <button type="button" class="enlace" data-nl="contrasena">elige una contraseña</button>.</p>` : ""));
  }
  pintarCajasNl(); pintarNlAjustes();
}

/* ---------- Enlace abierto en otro navegador (lo llama cuentas.js) ---------- */
function nlEnlaceSinSesion() {
  estadoPaginaNl(`<p><b>Has abierto el enlace en un navegador distinto del que usaste para suscribirte.</b> Si te suscribiste con un correo nuevo, la suscripción ya está confirmada. Si ya tenías cuenta, <button type="button" class="enlace" data-nl="acceder">inicia sesión</button> y pulsa «Suscribirme».</p>`);
}

/* ---------- Baja con el enlace de un correo ---------- */
async function bajaPorEnlaceNl() {
  const token = new URLSearchParams(location.search).get("baja");
  if (!token || !enPaginaNl()) return;
  history.replaceState(null, "", RUTA_NL);
  if (!/^[0-9a-f-]{36}$/i.test(token)) { estadoPaginaNl("<p>El enlace de baja no es válido. Escríbenos a administracion@typewrighting.es y te daremos de baja.</p>"); return; }
  estadoPaginaNl("<p>Procesando la baja…</p>");
  try {
    const ok = await rpcNl("nl_baja", { p_token: token });
    estadoPaginaNl(ok ? "<p><b>Te has dado de baja de la newsletter.</b> No recibirás más correos. Si ha sido un error, puedes volver a suscribirte abajo.</p>"
      : "<p>Este enlace de baja ya se usó o no corresponde a ninguna suscripción. Si sigues recibiendo correos, escríbenos a administracion@typewrighting.es.</p>");
    if (ok) { nlEstadoCache = "baja"; medir("newsletter-baja", { via: "enlace" }); }
  } catch (e) {
    estadoPaginaNl(`<p>${esc(textoErrorNl(e))} También puedes escribir a administracion@typewrighting.es.</p>`);
  }
}

/* ---------- Ajustes → Newsletter ---------- */
function pintarNlAjustes() {
  const el = document.getElementById("ajNewsletter"), tit = document.getElementById("ajNlTit");
  if (!el || !tit) return;
  if (!NUBE_ACTIVA) { el.hidden = tit.hidden = true; return; }
  el.hidden = tit.hidden = false;
  let txt, btn = "";
  if (!conSesionNl()) { txt = `Un correo al mes como máximo con los artículos nuevos del blog. <a href="${RUTA_NL}">Suscríbete aquí</a>.`; }
  else if (nlEstadoCache === undefined) { txt = "Consultando…"; }
  else if (nlEstadoCache === "activo") { txt = `Estás suscrito con <b>${esc(BD.cuenta.email)}</b>.`; btn = `<button class="btn ghost" data-nla="baja">Darme de baja</button>`; }
  else { txt = "No estás suscrito. Un correo al mes como máximo con los artículos nuevos del blog y las novedades de la web."; btn = `<button class="btn ghost" data-nla="alta">Suscribirme</button>`; }
  el.innerHTML = `<div><b>Suscripción</b><span>${txt}</span></div><div class="aj-rk-btns">${btn}</div>`;
}
document.getElementById("ajNewsletter")?.addEventListener("click", async e => {
  const b = e.target.closest("button[data-nla]"); if (!b) return;
  b.disabled = true;
  try {
    if (b.dataset.nla === "baja") { await rpcNl("nl_baja_cuenta"); nlEstadoCache = "baja"; medir("newsletter-baja", { via: "ajustes" }); aviso("Te has dado de baja de la newsletter."); }
    else { nlEstadoCache = await rpcNl("nl_confirmar", { p_origen: "ajustes" }); medir("newsletter-alta", { via: "ajustes" }); aviso("✓ Te has suscrito a la newsletter."); }
  } catch (x) { aviso(textoErrorNl(x)); }
  pintarNlAjustes(); pintarCajasNl();
});
// Al abrir Ajustes con sesión, se consulta el estado (una vez por carga de página)
const abrirAjustesSinNl = abrirAjustes;
abrirAjustes = function () {
  abrirAjustesSinNl();
  pintarNlAjustes();
  if (conSesionNl() && nlEstadoCache === undefined) rpcNl("nl_estado").then(v => { nlEstadoCache = v; pintarNlAjustes(); pintarCajasNl(); }).catch(() => { nlEstadoCache = null; pintarNlAjustes(); });
};
/* ---------- Arranque ---------- */
pintarCajasNl();
bajaPorEnlaceNl();
