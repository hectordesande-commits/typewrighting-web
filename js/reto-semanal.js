/* =========================================================
   RETO SEMANAL (/reto-semanal): el mismo texto para todo el mundo de lunes a domingo, prueba de 1 minuto.
   Con cuenta, la mejor marca de la semana se guarda en el servidor (gr_empezar y gr_terminar, ver
   supabase-grupos.sql) y cuenta en todos los grupos privados de esa persona (grupos.js).
   Solo se carga en su página, con textos-reto.js. Las llamadas desde la práctica están en reto.js y app.js.
   ========================================================= */
const lunesMadrid = (d = new Date()) => {
  const [a, m, dia] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d).split("-").map(Number);
  const u = new Date(Date.UTC(a, m - 1, dia)); u.setUTCDate(u.getUTCDate() - (u.getUTCDay() + 6) % 7);
  return u;
};
const SEMANA = lunesMadrid();
const TEXTO_SEMANA = TEXTOS_SEMANA[(Math.round((SEMANA - new Date(LUNES_CERO)) / 6048e5) % TEXTOS_SEMANA.length + TEXTOS_SEMANA.length) % TEXTOS_SEMANA.length];
const sem = { token: null, tiempos: [] };

function prepararSemanal() {
  if (!TEXTOS.some(t => t.id === TEXTO_SEMANA.id)) {
    TEXTOS.push({ n: OPC_TIEMPO.find(o => o.v === 60).n, id: TEXTO_SEMANA.id, t: TEXTO_SEMANA.t, x: TEXTO_SEMANA.x });
    pintarSemanal();
    esperarSesion().then(pintarSemanal);
  }
  pTipo = "tiempo"; pValor = 60; pTextoId = TEXTO_SEMANA.id; pSinTildes = false;
  sem.token = null; sem.tiempos = [];
  document.body.classList.toggle("con-reto", !practicaEspecial);
}
async function pintarSemanal() {
  const caja = $("retoCaja"), cab = `<p><b>${semanaTxt(SEMANA)}.</b> Texto nuevo el lunes.</p>`;
  caja.hidden = false;
  if (BD.clase) { caja.innerHTML = cab + `<p class="nota">Con el código de clase puedes hacer la prueba, pero tu marca no se envía a ningún grupo.</p>`; return; }
  if (!conSesion()) {
    caja.innerHTML = cab + (conCuenta() ? "" : `<p class="nota">Puedes probar sin cuenta, pero para que tu marca se guarde y cuente en tus grupos tienes que iniciar sesión <b>antes</b> de empezar.</p>
      <div class="res-btns"><button class="btn peq" data-a="rk-cuenta">Crear cuenta gratuita</button><button class="btn ghost peq" data-a="rk-entrar">Ya tengo cuenta</button></div>`);
    return;
  }
  caja.innerHTML = cab;
  try {
    const r = await rpcRk("gr_mis_grupos", {}); if (r.error) return;
    caja.innerHTML = cab + `<p>${r.marca ? `Tu marca de esta semana: <b>${Math.round(r.marca.ppm)} ppm</b> con un ${r.marca.prec} % de precisión.` : "Todavía no tienes marca esta semana."}</p>
      <p class="nota">${r.grupos.length ? `Cuenta en ${r.grupos.length === 1 ? `tu grupo <a href="/grupos#${esc(r.grupos[0].id)}">${esc(r.grupos[0].nombre)}</a>` : `tus <a href="/grupos">${r.grupos.length} grupos</a>`}.` : `Todavía no estás en ningún grupo. <a href="/grupos">Crea uno</a> e invita a tus amigos.`}</p>`;
  } catch (e) {}
}
const semanaTxt = lunes => {
  const dom = new Date(+lunes + 6 * 864e5), f = (d, o) => d.toLocaleDateString("es-ES", Object.assign({ timeZone: "UTC" }, o));
  const mes = { day: "numeric", month: "long" };
  return `Semana del ${lunes.getUTCMonth() === dom.getUTCMonth() ? lunes.getUTCDate() : f(lunes, mes)} al ${f(dom, mes)}`;
};
function teclaSemanal(m) {
  if (practicaEspecial || !m || !m.enMarcha() || !conSesion()) return;
  sem.tiempos.push(Math.round(performance.now()));
  if (sem.tiempos.length === 1) sem.token = rpcRk("gr_empezar", { p_texto: TEXTO_SEMANA.id }).catch(() => ({ error: "red" }));
}
const MOTIVOS_SEM = { sesion: "Tu sesión ha caducado. Vuelve a iniciar sesión y repite la prueba.", semana: "Ha empezado una semana nueva. Recarga la página para ver el texto nuevo.",
  velocidad: `La velocidad supera el máximo admitido (${RK_PPM_MAX} ppm).`, precision: `Para que la marca cuente necesitas al menos un ${RK_PREC_MIN} % de precisión.`, pausa: "Las pruebas con pausa no cuentan para el reto.",
  reloj: MOTIVOS_RK.reloj.replace("no entra en el ranking", "no cuenta"), ritmo: MOTIVOS_RK.ritmo, rapido: MOTIVOS_RK.rapido, limite: "Has llegado al máximo de pruebas por hora. Vuelve a intentarlo más tarde." };
function finSemanal(d) {
  if (practicaEspecial || BD.clase) return "";
  const caja = (h, p) => `<div class="reto-fin" id="semRes" aria-live="polite"><h2>${h}</h2>${p}</div>`;
  const mal = d.pausa ? "pausa" : d.precision < RK_PREC_MIN ? "precision" : "";
  if (mal) return caja("Este intento no cuenta para el reto", `<p>${MOTIVOS_SEM[mal]}</p>`);
  if (!conSesion()) return caja(`${d.ppm} ppm en el reto de esta semana`, `<p>Sin iniciar sesión, esta marca no se guarda. Entra en tu cuenta y repite la prueba para que cuente en tus grupos.</p>
    <div class="res-btns"><button class="btn" data-a="rk-cuenta">Crear cuenta gratuita</button><button class="btn ghost" data-a="rk-entrar">Ya tengo cuenta</button></div>`);
  const ts = sem.tiempos, intervalos = ts.slice(1).map((x, i) => Math.min(60000, x - ts[i])), tokP = sem.token;
  (async () => {
    let r;
    try { const ini = await tokP; r = !ini || ini.error ? { error: ini?.error || "red" } : await rpcRk("gr_terminar", { p_token: ini.token, p_correctos: d.correctos, p_precision: d.precision, p_tiempos: intervalos }); }
    catch (e) { r = { error: "red" }; }
    medir("semanal-terminado", { resultado: r.error || (r.mejora ? "mejora" : "igual") });
    const el = document.getElementById("semRes"); if (!el) return;
    if (r.error) { el.innerHTML = `<h2>Esta marca no se ha guardado</h2><p>${MOTIVOS_SEM[r.error] || "No se ha podido conectar. Inténtalo de nuevo en unos segundos."}</p>`; return; }
    const ppm = Math.round(r.ppm), antes = Math.round(r.antes || 0);
    el.innerHTML = `<h2>${!r.antes ? `Tu marca de la semana: ${ppm} ppm` : r.mejora ? (ppm > antes ? `Mejoras tu marca de la semana en ${ppm - antes} ppm` : "Mejoras tu marca de la semana por décimas") : `Se mantiene tu marca de la semana: ${antes} ppm`}</h2>
      <p>Puedes repetir la prueba hasta el domingo; cuenta la mejor.</p><div class="res-btns"><a class="btn" href="/grupos">Ver cómo voy en mis grupos</a></div>`;
    anunciar(el.querySelector("h2").textContent); pintarSemanal();
  })();
  return caja("Guardando tu marca…", "");
}
