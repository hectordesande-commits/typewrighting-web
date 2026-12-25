/* =========================================================
   ANALÍTICA DE VISITAS (Umami Cloud)
   Umami no usa cookies ni guarda nada en el navegador del visitante
   y no almacena la IP, así que no hace falta pedir permiso ni
   mostrar el aviso de cookies. Cuenta visitas, páginas, de dónde
   viene la gente (Google, enlaces…), país, dispositivo y los
   eventos que mandamos con medir().
   Se activa al rellenar umamiId en js/config.js y solo funciona en
   www.typewrighting.es (las pruebas en local no ensucian los datos).
   ========================================================= */
(function () {
  if (!CONFIG.umamiId || location.hostname !== "www.typewrighting.es") return;
  try { if ((JSON.parse(localStorage.getItem("tecleo-datos-v2")) || {}).clase) return; } catch (e) {} // alumnos de una clase: sin estadísticas de visitas
  const s = document.createElement("script");
  s.defer = true;
  s.src = CONFIG.umamiSrc;
  s.dataset.websiteId = CONFIG.umamiId;
  s.dataset.domains = "www.typewrighting.es";
  /* Retos (reto.js), grupos (grupos.js) y clases (clases.js): lo que va tras la # lleva nombres, marcas, códigos de invitación o el identificador de una clase o de un alumno; en los dictados (dictado.js), el texto compartido. No debe llegar a Umami. */
  if (document.body.dataset.reto || ["grupos", "clases"].includes(document.body.dataset.vista) || document.getElementById("dictado")) { s.dataset.excludeHash = "true"; s.dataset.beforeSend = "sinAlmohadilla"; }
  document.head.appendChild(s);
})();

function sinAlmohadilla(tipo, datos) {
  const q = u => typeof u === "string" ? u.split("#")[0] : u;
  return datos && Object.assign({}, datos, { url: q(datos.url), referrer: q(datos.referrer) });
}

/* Inicio de una prueba, un nivel o un juego: una sola vez por página y clave, para que
   Reiniciar no infle la cuenta. Comparado con los eventos de final, da el abandono. */
const iniciosMedidos = new Set();
function medirInicio(evento, clave, datos) {
  if (iniciosMedidos.has(evento + clave)) return;
  iniciosMedidos.add(evento + clave);
  medir(evento, datos);
}

/* Evento con nombre y datos opcionales. Nunca rompe la web si Umami no carga
   (bloqueadores de anuncios, sin conexión…). Si el script aún no ha cargado,
   lo reintenta unos segundos. */
function medir(evento, datos, intento = 0) {
  if (!CONFIG.umamiId || typeof BD !== "undefined" && BD.clase) return;
  try {
    if (window.umami && typeof umami.track === "function") umami.track(evento, datos);
    else if (intento < 10) setTimeout(() => medir(evento, datos, intento + 1), 1000);
  } catch (e) {}
}
