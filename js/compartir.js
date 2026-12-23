/* =========================================================
   COMPARTIR RESULTADO
   Al terminar una prueba válida se puede generar una imagen con
   la velocidad, las pulsaciones y la precisión, y compartirla.
   Todo se hace en el navegador (canvas): no se envía nada a
   ningún servicio. Orden de preferencia:
     1. Compartir del sistema (Web Share API, con la imagen si se puede)
     2. Descargar la imagen
     3. Copiar el texto con el enlace
   Solo se ofrece en pruebas que cuentan: sin pausa, sin texto
   propio, sin el ejercicio de errores y con la precisión mínima.
   ========================================================= */
const DOM_WEB = "https://www.typewrighting.es";
/* Página a la que lleva el enlace compartido, según la prueba */
const RUTA_COMPARTIR = { t60: "/test-de-mecanografia-1-minuto", t180: "/test-de-mecanografia-3-minutos", t300: "/test-de-mecanografia-5-minutos", t600: "/test-pulsaciones-por-minuto", reto: "/ranking-de-mecanografia" };
let compartido = null; // { ppm, cpm, acc, modo, nombre, fecha }

const nombrePrueba = modo => modo === "reto" ? "Ranking" : /^t/.test(modo) ? `Prueba de ${NOMBRE_MODO[modo]}` : `Prueba de ${NOMBRE_MODO[modo] || "velocidad"}`;
/* Todo resultado compartido es un reto (reto.js): el enlace lleva el mismo texto y la marca que hay que superar.
   Los alumnos de una clase no crean retos: comparten el resultado con el enlace normal, como antes. */
const esReto = r => !BD.clase && !!r.texto;
const nombreReto = () => limpiarNombre($("compNombre").value);
const enlaceCompartir = r => esReto(r) ? enlaceReto(r.texto, r.modo, marcasEnlace(r, nombreReto())) : DOM_WEB + (RUTA_COMPARTIR[r.modo] || "/test-de-mecanografia");
const textoCompartir = r => esReto(r) ? textoReto(r) : `He escrito a ${r.ppm} palabras por minuto (${r.cpm} pulsaciones por minuto) con un ${r.acc} % de precisión en Typewrighting. ¿Cuánto escribes tú?`;

function abrirCompartir(r) {
  compartido = Object.assign({ fecha: Date.now() }, r);
  const m = $("mCompartir"), reto = esReto(compartido);
  $("compTit").textContent = !reto ? "Compartir tu resultado" : r.reto ? "Devuelve el reto" : "Reta a un amigo";
  $("compReto").hidden = !reto;
  $("compNombre").value = prefs().retoNombre || (typeof rk !== "undefined" && rk.alias && !motivoNombreReto(rk.alias) ? rk.alias : "");
  /* Compartir del sistema: solo se enseña si el navegador lo tiene (móviles, Safari, Edge, Chrome en Windows/Mac) */
  $("compSistema").hidden = !navigator.share;
  pintarCompartir();
  m.hidden = false;
  medir("compartir-abierto", { modo: r.modo });
  (document.fonts?.ready || Promise.resolve()).then(() => Promise.all([
    document.fonts?.load("600 40px Inter"), document.fonts?.load("500 40px 'IBM Plex Mono'")
  ].filter(Boolean))).catch(() => {}).then(dibujarCompartir);
}
/* Aplicaciones a las que se puede enviar (texto y enlace ya codificados). En el móvil, «Otras aplicaciones» abre el menú del sistema */
const APPS = {
  whatsapp: (t, u) => `https://wa.me/?text=${t}%20${u}`,
  telegram: (t, u) => `https://t.me/share/url?url=${u}&text=${t}`,
  x: (t, u) => `https://x.com/intent/post?text=${t}&url=${u}`,
  correo: (t, u) => `mailto:?subject=${encodeURIComponent("Reto de mecanografía")}&body=${t}%0A%0A${u}`
};
/* Texto, enlace y botones según el nombre escrito */
function pintarCompartir() {
  const r = compartido, mal = esReto(r) ? motivoNombreReto(nombreReto()) : "";
  $("compNombreMsg").textContent = mal; $("compNombreMsg").hidden = !mal;
  $("compNombre").setAttribute("aria-invalid", mal ? "true" : "false");
  $("compTexto").textContent = textoCompartir(r);
  $("compEnlace").textContent = mal ? "" : decodeURIComponent(enlaceCompartir(r));
  const t = encodeURIComponent(textoCompartir(r)), u = encodeURIComponent(enlaceCompartir(r));
  document.querySelectorAll("#mCompartir [data-app]").forEach(a => {
    if (mal) a.removeAttribute("href"); else a.href = APPS[a.dataset.app](t, u);
    a.setAttribute("aria-disabled", mal ? "true" : "false");
  });
  ["compSistema", "compCopiar"].forEach(id => { $(id).disabled = !!mal; });
}
/* Al enviar: se recuerda el nombre en este navegador y se cuenta el envío (nunca el nombre) */
function alEnviar(via) {
  const r = compartido;
  if (esReto(r)) {
    if (nombreReto() !== (prefs().retoNombre || "")) cambiarPref("retoNombre", nombreReto());
    medir("reto-enviado", { via, modo: r.modo, tipo: r.reto ? "devuelto" : "nuevo" });
  } else medir("resultado-compartido", { via, modo: r.modo });
}
$("compNombre").addEventListener("input", pintarCompartir);
$("mCompartir").addEventListener("click", e => { const a = e.target.closest("[data-app]"); if (a && a.href) alEnviar(a.dataset.app); });
function dibujarCompartir() {
  const r = compartido, c = $("compCanvas"), x = c.getContext("2d"), W = c.width, H = c.height;
  const F = "Inter, system-ui, sans-serif", M = "'IBM Plex Mono', ui-monospace, monospace";
  const TINTA = "#141414", GRIS = "#6b6b6b", LINEA = "#e6e6e4", ACENTO = "#b4574f", SUB = "#fbeaa8";
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  x.strokeStyle = LINEA; x.lineWidth = 2; x.strokeRect(40, 40, W - 80, H - 80);
  // Marca
  x.textBaseline = "alphabetic"; x.textAlign = "left"; x.font = `500 38px ${M}`;
  let px = 96;
  [["Typew", TINTA], ["right", ACENTO], ["ing", TINTA]].forEach(([t, col]) => {
    const w = x.measureText(t).width;
    if (t === "right") { x.fillStyle = SUB; x.fillRect(px - 2, 118, w + 4, 12); }
    x.fillStyle = col; x.fillText(t, px, 128); px += w;
  });
  x.fillStyle = ACENTO; x.fillRect(px + 4, 96, 14, 36); // cursor
  x.fillStyle = GRIS; x.font = `400 26px ${F}`; x.textAlign = "right";
  x.fillText(nombrePrueba(r.modo), W - 96, 128);
  // Cifra principal
  x.textAlign = "left"; x.fillStyle = TINTA; x.font = `600 190px ${F}`;
  const num = String(r.ppm); x.fillText(num, 90, 360);
  const anchoNum = x.measureText(num).width;
  x.font = `500 40px ${F}`; x.fillText("palabras", 90 + anchoNum + 28, 300);
  x.fillText("por minuto", 90 + anchoNum + 28, 352);
  // Datos secundarios
  x.strokeStyle = LINEA; x.beginPath(); x.moveTo(96, 418); x.lineTo(W - 96, 418); x.stroke();
  const col = (v, t, cx) => { x.fillStyle = TINTA; x.font = `600 54px ${F}`; x.fillText(v, cx, 492); x.fillStyle = GRIS; x.font = `400 24px ${F}`; x.fillText(t, cx, 528); };
  col(String(r.cpm), "pulsaciones por minuto", 96);
  col(`${r.acc} %`, "precisión", 470);
  col(new Date(r.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }), "fecha", 760);
  if (esReto(r)) { x.fillStyle = ACENTO; x.font = `600 44px ${F}`; x.textAlign = "right"; x.fillText("¿Me superas?", W - 96, 352); }
  x.fillStyle = GRIS; x.font = `400 22px ${M}`; x.textAlign = "right";
  x.fillText("www.typewrighting.es", W - 96, H - 62);
  c.setAttribute("aria-label", textoCompartir(r));
}
const blobCompartir = () => new Promise(res => $("compCanvas").toBlob(res, "image/png"));
const NOMBRE_IMG = () => `typewrighting-${compartido.ppm}-ppm.png`;

$("compSistema").addEventListener("click", async () => {
  const r = compartido, url = enlaceCompartir(r), text = textoCompartir(r);
  try {
    /* En un reto no se adjunta la imagen: varias aplicaciones, al recibir un archivo, descartan el texto y el enlace */
    const b = !esReto(r) && await blobCompartir(), f = b && new File([b], NOMBRE_IMG(), { type: "image/png" });
    if (f && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: "Mi resultado en Typewrighting", text: `${text} ${url}` });
    else await navigator.share({ title: "Mi resultado en Typewrighting", text, url });
    alEnviar("sistema");
  } catch (e) {
    if (e && e.name === "AbortError") return; // el usuario ha cerrado el menú de compartir
    aviso("No se ha podido abrir el menú de compartir. Puedes descargar la imagen o copiar el enlace.");
  }
});
$("compDescargar").addEventListener("click", async () => {
  const b = await blobCompartir(); if (!b) return;
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = NOMBRE_IMG();
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  medir("resultado-compartido", { via: "descarga", modo: compartido.modo });
});
$("compCopiar").addEventListener("click", async () => {
  const t = `${textoCompartir(compartido)} ${enlaceCompartir(compartido)}`;
  try { await navigator.clipboard.writeText(t); }
  catch (e) { // navegadores sin permiso de portapapeles: se selecciona el texto para copiarlo a mano
    const s = window.getSelection(), rg = document.createRange(); rg.setStartBefore($("compTexto")); rg.setEndAfter($("compEnlace")); s.removeAllRanges(); s.addRange(rg);
    aviso("El navegador no permite copiar solo: copia el texto y el enlace que han quedado seleccionados."); return;
  }
  aviso("Texto y enlace copiados. Pégalos donde quieras compartirlos."); anunciar("Texto y enlace copiados.");
  alEnviar("enlace");
});
