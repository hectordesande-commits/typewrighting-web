/* =========================================================
   GRUPOS PRIVADOS (/grupos)
   Direcciones: /grupos · #<id del grupo> · #unirse-<código>. Lo que va tras la # no llega a Umami (analitica.js).
   Exigen cuenta. Cada semana se compite con el texto de /reto-semanal; el servidor (gr_*, supabase-grupos.sql)
   comprueba las marcas y calcula los puestos. Los alumnos de una clase no pueden entrar.
   ========================================================= */
const ERR_GR = {
  sesion: "Tu sesión ha caducado. Vuelve a iniciar sesión.", codigo: "Esta invitación ya no es válida. Pide un enlace nuevo a quien administra el grupo.", grupo: "Ese grupo ya no existe o no formas parte de él.",
  nombre: "El nombre del grupo debe tener entre 2 y 30 letras, números o espacios, y no puede ser ofensivo.", ocupado: "Alguien del grupo ya usa ese apodo. Elige otro.",
  limite: "Puedes estar en un máximo de 10 grupos.", lleno: "Este grupo está completo: el máximo es de 30 personas.", acepto: "Tienes que marcar la casilla para continuar."
};
let GR = null; // grupo abierto (respuesta de gr_ver)
let confGr = false, grAnterior = ""; // panel de configuración desplegado; se cierra al cambiar de grupo
async function rpcGr(fn, args) {
  const r = await rpcRk(fn, args || {});
  if (r && r.error) throw new Error(r.error);
  return r;
}
const txtErrGr = e => ERR_GR[e.message] || (/HTTP 40[13]/.test(e.message) ? ERR_GR.sesion : "No se ha podido conectar. Inténtalo de nuevo en unos segundos.");
const apodoGr = () => prefs().retoNombre && !motivoAlias(prefs().retoNombre) ? prefs().retoNombre : rk.alias || "";
const CASILLA_GR = `<label class="comp-acepto"><input type="checkbox" name="acepto"><span>Tengo 14 años o más (o el permiso de mi madre, padre o tutor) y acepto que las personas del grupo vean mi apodo y mis marcas semanales. <a href="/privacidad#grupos" target="_blank">Más información</a></span></label>`;
const campoApodo = v => `<label>Tu apodo en el grupo<input name="alias" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(v)}"></label>`;
const BOTONES_CUENTA = `<div class="res-btns"><button class="btn big" data-a="rk-cuenta">Crear cuenta gratuita</button><button class="btn big ghost" data-a="rk-entrar">Ya tengo cuenta</button></div>`;
const diasQuedan = lunes => Math.max(1, Math.ceil((new Date(lunes + "T00:00:00+01:00") - Date.now()) / 864e5 + 7));

RUTAS.grupos = async () => {
  const el = $("gruposBody"), h = location.hash.slice(1), inv = /^unirse-([A-Za-z0-9]{10})$/.exec(h);
  GR = null;
  if (!RK_ACTIVO) { el.innerHTML = `<h1>Grupos</h1><p>Los grupos no están disponibles en esta versión de la web.</p>`; return; }
  if (BD.clase) { el.innerHTML = `<h1>Grupos</h1><p class="lead">Los grupos no están disponibles con el código de clase.</p><a class="btn" href="/clase">Ir a mi clase</a>`; return; }
  if (!el.dataset.pintado) el.innerHTML = `<h1>Grupos</h1><p class="nota">Cargando…</p>`;
  await esperarSesion();
  if (location.hash.slice(1) !== h) return;
  el.dataset.pintado = "1";
  if (h !== grAnterior) { confGr = false; grAnterior = h; }
  if (inv) return pintarInvitacion(el, inv[1]);
  if (!conSesion()) return pintarSinCuenta(el);
  if (/^[0-9a-f-]{36}$/.test(h)) return pintarGrupo(el, h);
  return pintarGrupos(el);
};
function pintarSinCuenta(el) {
  el.innerHTML = `<h1>Grupos privados</h1><p class="lead">Crea un grupo, invita a tus amigos con un enlace y competid cada semana con el mismo texto. Solo quien está en el grupo ve la clasificación.</p>
    ${BOTONES_CUENTA}<p class="nota cl-sep">Hace falta cuenta para guardar las marcas. ¿Solo quieres retar a alguien ahora? <a href="/reto">Envíale un reto</a>, que no necesita registro.</p>`;
}
async function pintarInvitacion(el, codigo) {
  let r;
  try { r = await rpcGr("gr_invitacion", { p_codigo: codigo }); }
  catch (e) { olvidarInvitacion(); el.innerHTML = `<h1>Invitación no válida</h1><p class="lead">${txtErrGr(e)}</p><a class="btn" href="#">Ir a mis grupos</a>`; return; }
  if (r.id) { olvidarInvitacion(); history.replaceState(null, "", "#" + r.id); ir(); return; }
  medir("grupo-invitacion-abierta");
  const cab = `<h1>Te invitan al grupo «${esc(r.nombre)}»</h1><p class="lead">${pl(r.miembros, "persona")} en el grupo. Cada semana hay un texto nuevo, el mismo para todos, y gana quien lo escriba más rápido.</p>`;
  if (!conSesion()) {
    recordarInvitacion(codigo); // la confirmación del correo puede abrirse en otra pestaña
    el.innerHTML = cab + BOTONES_CUENTA + `<p class="nota cl-sep">Hace falta cuenta para guardar tus marcas. Al terminar volverás a esta invitación.</p>`; return;
  }
  el.innerHTML = cab + `<form class="card form-cuenta gr-form" data-gr="unirse" data-inv="${esc(codigo)}" novalidate>${campoApodo(apodoGr())}${CASILLA_GR}<p class="cuenta-msg error" role="alert" hidden></p><div><button class="btn" type="submit">Entrar en el grupo</button></div></form>`;
}
async function pintarGrupos(el) {
  let r;
  try { r = await rpcGr("gr_mis_grupos"); }
  catch (e) { el.innerHTML = `<h1>Mis grupos</h1><p>${txtErrGr(e)}</p><button class="btn" data-g="recargar">Reintentar</button>`; return; }
  const G = r.grupos;
  el.innerHTML = `<h1>Mis grupos</h1><p class="lead">${G.length ? "Tu marca de la semana cuenta en todos tus grupos." : "Crea un grupo, invita a tus amigos con un enlace y competid cada semana con el mismo texto."}</p>
    <div class="reto-caja gr-semana"><p>${r.marca ? `Tu marca de esta semana: <b>${Math.round(r.marca.ppm)} ppm</b>.` : "Todavía no has hecho el reto de esta semana."} Quedan ${pl(diasQuedan(r.semana), "día")}.</p><a class="btn" href="/reto-semanal">${r.marca ? "Mejorar mi marca" : "Hacer el reto semanal"}</a></div>
    ${G.length ? `<div class="cl-lista">${G.map(g => `<a class="card" href="#${esc(g.id)}"><b>${esc(g.nombre)}</b><span>${pl(g.miembros, "persona")} · ${g.pos ? `vas en el puesto ${g.pos} de ${g.jugadas}` : g.jugadas ? `ya ${g.jugadas === 1 ? "ha jugado 1" : `han jugado ${g.jugadas}`}, faltas tú` : "nadie ha jugado esta semana"}</span></a>`).join("")}</div>` : ""}
    <details class="card cl-nueva"${G.length ? "" : " open"}><summary>Crear un grupo</summary><form class="form-cuenta gr-form" data-gr="crear" novalidate>
      <label>Nombre del grupo<input name="nombre" maxlength="30" autocomplete="off" placeholder="Por ejemplo, Los del jueves"></label>${campoApodo(apodoGr())}${CASILLA_GR}<p class="cuenta-msg error" role="alert" hidden></p><div><button class="btn" type="submit">Crear grupo</button></div></form></details>`;
}
async function pintarGrupo(el, id) {
  try { GR = await rpcGr("gr_ver", { p_grupo: id }); }
  catch (e) { confGr = false; el.innerHTML = `<h1>Grupo</h1><p>${txtErrGr(e)}</p><a class="btn" href="#">Ver mis grupos</a>`; return; }
  const M = GR.miembros, yo = M.find(m => m.yo), ganador = M.filter(m => m.antesPos === 1), r = x => Math.round(x);
  const nom = m => `${esc(m.alias)}${m.yo ? ` <span class="rk-tu">(tú)</span>` : ""}`;
  const cambio = m => { if (m.ppm == null || m.antesPpm == null) return "–"; const d = r(m.ppm) - r(m.antesPpm); return d > 0 ? `<b class="gr-sube">+${d}</b>` : d < 0 ? `−${-d}` : "igual"; };
  const general = M.filter(m => m.jugadas).sort((a, b) => b.puntos - a.puntos || b.ganadas - a.ganadas || b.mejor - a.mejor);
  const delante = yo.pos > 1 ? M.filter(m => m.pos && m.pos < yo.pos).pop() : null;
  el.innerHTML = `<a class="volver" href="#">← Mis grupos</a><div class="gr-cab"><h1>${esc(GR.nombre)}</h1><button class="btn ghost" data-g="conf" aria-expanded="${confGr}" aria-controls="grConf">${GR.admin ? "Configurar grupo" : "Ajustes"}</button></div>${panelGrupo(yo, M)}
    <div class="reto-caja gr-semana"><p>${yo.pos ? `Vas en el puesto <b>${yo.pos}</b> con <b>${r(yo.ppm)} ppm</b>.${delante ? ` ${esc(delante.alias)} va delante con ${r(delante.ppm)} ppm.` : ""}` : "Todavía no has hecho el reto de esta semana."} Quedan ${pl(diasQuedan(GR.semana), "día")}.</p><a class="btn" href="/reto-semanal">${yo.pos ? "Mejorar mi marca" : "Hacer el reto semanal"}</a></div>
    <h2>Esta semana</h2>
    <table class="rk-tabla gr-tabla"><thead><tr><th scope="col">Puesto</th><th scope="col">Apodo</th><th scope="col">ppm</th><th scope="col">Frente a la anterior</th></tr></thead><tbody>${M.map(m => `<tr${m.yo ? ` class="yo"` : ""}><td>${m.pos || "–"}</td><td>${nom(m)}</td><td>${m.pos ? `<b>${r(m.ppm)}</b>` : `<span class="rk-tu">sin jugar</span>`}</td><td>${cambio(m)}</td></tr>`).join("")}</tbody></table>
    ${ganador.length ? `<p class="gr-pie">La semana pasada ganó <b>${ganador.map(m => esc(m.alias)).join(" y ")}</b> con ${r(ganador[0].antesPpm)} ppm.</p>` : ""}
    <h2>Clasificación general</h2>
    ${general.length ? `<table class="rk-tabla gr-tabla"><thead><tr><th scope="col">Puntos</th><th scope="col">Apodo</th><th scope="col">Ganadas</th><th scope="col">Mejor ppm</th></tr></thead><tbody>${general.map(m => `<tr${m.yo ? ` class="yo"` : ""}><td><b>${m.puntos}</b></td><td>${nom(m)}</td><td>${m.ganadas} de ${m.jugadas}</td><td>${r(m.mejor)}</td></tr>`).join("")}</tbody></table>` : `<p>Los primeros puntos se reparten el domingo por la noche.</p>`}
    <p class="nota gr-pie">Cada semana cerrada reparte 10 puntos a la primera marca, 7 a la segunda, 5 a la tercera, 3 a la cuarta y 1 al resto de quienes jueguen.</p>
    <section class="card gr-invitar"><h2>${M.length === 1 ? "Invita a tus amigos" : "Invitar o avisar al grupo"}</h2><p class="comp-texto" id="grTexto">${esc(textoGrupo())}</p><p class="comp-enlace">${esc(enlaceGrupo())}</p>
      <div class="comp-apps">${["whatsapp", "telegram", "correo"].map((a, i) => `<a class="btn${i ? " ghost" : ""}" data-gapp="${a}" href="${esc(APPS[a](encodeURIComponent(textoGrupo()), encodeURIComponent(enlaceGrupo())))}"${a === "correo" ? "" : ` target="_blank" rel="noopener"`}>${{ whatsapp: "WhatsApp", telegram: "Telegram", correo: "Correo" }[a]}</a>`).join("")}${navigator.share ? `<button class="btn ghost" data-g="compartir">Otras aplicaciones</button>` : ""}<button class="btn ghost" data-g="copiar">Copiar</button></div>
      <p class="nota">Cualquiera con este enlace y una cuenta puede entrar. Máximo, 30 personas.</p></section>`;
}
/* Panel del botón «Configurar grupo»: nombre, personas, enlace y borrado solo para quien administra; apodo y salir, para todos */
function panelGrupo(yo, M) {
  const otros = M.filter(m => !m.yo), error = `<p class="cuenta-msg error" role="alert" hidden></p>`;
  return `<section class="card gr-conf" id="grConf" aria-label="Configuración del grupo"${confGr ? "" : " hidden"}>
    ${GR.admin ? `<form class="form-cuenta gr-form" data-gr="nombre" novalidate><label>Nombre del grupo<input name="nombre" maxlength="30" autocomplete="off" value="${esc(GR.nombre)}"></label>${error}<div><button class="btn ghost peq" type="submit">Cambiar nombre</button></div></form>
    <h2>Personas (${M.length} de 30)</h2>${otros.length ? `<ul class="gr-exp">${otros.map(m => `<li><span>${esc(m.alias)}</span><button class="btn ghost peq" data-g="expulsar" data-id="${esc(m.id)}" aria-label="Quitar a ${esc(m.alias)}">Quitar</button></li>`).join("")}</ul><p class="nota">Al quitar a alguien también cambia el enlace de invitación, para que no pueda volver con el antiguo.</p>` : `<p class="nota">Todavía no ha entrado nadie más.</p>`}
    <h2>Enlace de invitación</h2><p class="nota">Si se ha difundido demasiado, crea uno nuevo: el actual dejará de funcionar y nadie saldrá del grupo.</p><button class="btn ghost peq" data-g="renovar">Crear un enlace nuevo</button>
    <h2>Tu participación</h2>` : ""}<form class="form-cuenta gr-form" data-gr="alias" novalidate>${campoApodo(yo.alias)}${error}<div><button class="btn ghost peq" type="submit">Cambiar apodo</button></div></form>
    <div class="res-btns"><button class="btn ghost peq" data-g="salir">Salir del grupo</button>${GR.admin ? `<button class="btn ghost peq gr-peligro" data-g="borrar">Eliminar el grupo</button>` : ""}</div></section>`;
}
const enlaceGrupo = () => `${DOM_WEB}/grupos#unirse-${GR.codigo}`;
function textoGrupo() {
  const yo = GR.miembros.find(m => m.yo);
  return yo.pos ? `Llevo ${Math.round(yo.ppm)} palabras por minuto en el reto semanal de «${GR.nombre}». ¿Quién me supera?`
    : `Te invito a «${GR.nombre}», mi grupo de mecanografía: cada semana hay un texto nuevo y gana quien lo escriba más rápido.`;
}
async function enviarFormGr(f) {
  const v = n => f.elements[n] ? f.elements[n].value.trim().replace(/\s+/g, " ") : "", msg = f.querySelector(".cuenta-msg"), b = f.querySelector("[type=submit]"), tipo = f.dataset.gr;
  const malo = (f.elements.nombre && (v("nombre").length < 2 || !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]+$/.test(v("nombre"))) ? ERR_GR.nombre : "") || (f.elements.alias ? motivoAlias(v("alias")) : "").replace("El alias", "El apodo").replace("Ese alias", "Ese apodo") || (f.elements.acepto && !f.elements.acepto.checked ? ERR_GR.acepto : "");
  msg.textContent = malo; msg.hidden = !malo; if (malo) return;
  b.disabled = true;
  try {
    if (tipo === "nombre") { await rpcGr("gr_renombrar", { p_grupo: GR.id, p_nombre: v("nombre") }); aviso("Nombre del grupo cambiado."); ir(); return; }
    // El enlace puede haber cambiado con la página abierta
    if (tipo === "alias") GR.codigo = (await rpcGr("gr_ver", { p_grupo: GR.id })).codigo;
    const r = tipo === "crear" ? await rpcGr("gr_crear", { p_nombre: v("nombre"), p_alias: v("alias"), p_acepto: true })
      : await rpcGr("gr_unirse", { p_codigo: tipo === "alias" ? GR.codigo : f.dataset.inv, p_alias: v("alias"), p_acepto: true });
    if (tipo !== "alias") { medir(tipo === "crear" ? "grupo-creado" : "grupo-unido"); olvidarInvitacion(); }
    if (location.hash === "#" + r.id) ir(); else location.hash = r.id;
  } catch (e) { msg.textContent = e.message === "alias" ? "Ese apodo no está permitido. Elige otro." : txtErrGr(e); msg.hidden = false; b.disabled = false; }
}
$("gruposBody").addEventListener("submit", e => { if (e.target.dataset.gr) { e.preventDefault(); enviarFormGr(e.target); } });
$("gruposBody").addEventListener("click", async e => {
  const app = e.target.closest("[data-gapp]"); if (app) { medir("grupo-compartido", { via: app.dataset.gapp }); return; }
  const b = e.target.closest("[data-g]"); if (!b) return;
  const accion = async (fn, args, txt) => { try { await rpcGr(fn, args); aviso(txt); if (fn === "gr_expulsar" || fn === "gr_renovar") ir(); else location.hash = ""; } catch (x) { aviso(txtErrGr(x)); } };
  const a = b.dataset.g;
  if (a === "recargar") ir();
  if (a === "conf") { confGr = !confGr; $("grConf").hidden = !confGr; b.setAttribute("aria-expanded", confGr); }
  if (a === "renovar") confirmar("El enlace actual dejará de funcionar y tendrás que enviar el nuevo a quien falte por entrar. ¿Continuar?", () => accion("gr_renovar", { p_grupo: GR.id }, "Enlace de invitación renovado."));
  if (a === "salir") confirmar(GR.miembros.length === 1 ? "Eres la única persona del grupo: si sales, se elimina. ¿Continuar?" : GR.admin ? "Dejarás de aparecer en la clasificación y administrará el grupo la persona que lleve más tiempo en él. ¿Salir?" : "Dejarás de aparecer en la clasificación de este grupo. ¿Salir?", () => accion("gr_salir", { p_grupo: GR.id }, "Has salido del grupo."));
  if (a === "borrar") confirmar(`Se eliminará «${GR.nombre}» con su clasificación para todas las personas. No se puede deshacer. ¿Continuar?`, () => accion("gr_borrar", { p_grupo: GR.id }, "Grupo eliminado."));
  if (a === "expulsar") confirmar(`¿Quitar a ${GR.miembros.find(m => m.id === b.dataset.id).alias} del grupo?`, () => accion("gr_expulsar", { p_grupo: GR.id, p_miembro: b.dataset.id }, "Persona quitada del grupo. El enlace de invitación ha cambiado."));
  if (a === "compartir") { try { await navigator.share({ text: textoGrupo(), url: enlaceGrupo() }); medir("grupo-compartido", { via: "sistema" }); } catch (x) {} }
  if (a === "copiar") {
    try { await navigator.clipboard.writeText(`${textoGrupo()} ${enlaceGrupo()}`); aviso("Texto y enlace copiados."); medir("grupo-compartido", { via: "enlace" }); }
    catch (x) { aviso("El navegador no permite copiar solo. Selecciona el enlace y cópialo a mano."); }
  }
});
/* Al iniciar o cerrar sesión en esta misma página, se vuelve a pintar (lo llama cuentas.js) */
function sesionGrupos() { if (vistaActual === "grupos") ir(); }
