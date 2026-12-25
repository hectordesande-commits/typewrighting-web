/* =========================================================
   ACCESIBILIDAD (teclado y lector de pantalla)
   - Ventanas (.modal): al abrirse, el foco entra en ellas; Tab no sale
     mientras están abiertas; al cerrarse, el foco vuelve al botón que las abrió.
   - Botones de opciones (.seg, .jcard): aria-pressed según la clase "on".
   - anunciar(texto): lo lee el lector de pantalla sin mover el foco.
   ========================================================= */
const ENFOCABLES = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
const visibleA11y = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
const focoPrevio = new WeakMap();

function alAbrirModal(m) {
  if (!focoPrevio.has(m)) focoPrevio.set(m, document.activeElement);
  requestAnimationFrame(() => {
    if (m.hidden || m.contains(document.activeElement)) return; // si el código ya enfocó algo dentro, se respeta
    const caja = m.querySelector(".modal-box") || m;
    const primero = [...caja.querySelectorAll(ENFOCABLES)].find(e => visibleA11y(e) && !e.matches("[data-cerrar]"));
    (primero || caja.querySelector("[data-cerrar]") || caja).focus({ preventScroll: true });
  });
}
function alCerrarModal(m) {
  const antes = focoPrevio.get(m); focoPrevio.delete(m);
  if (antes && document.contains(antes) && visibleA11y(antes) && !document.querySelector(".modal:not([hidden])")) antes.focus({ preventScroll: true });
}
document.querySelectorAll(".modal").forEach(m => {
  const caja = m.querySelector(".modal-box"); if (caja && !caja.hasAttribute("tabindex")) caja.tabIndex = -1;
  new MutationObserver(() => m.hidden ? alCerrarModal(m) : alAbrirModal(m)).observe(m, { attributes: true, attributeFilter: ["hidden"] });
});
/* Tab y Mayús + Tab dan la vuelta dentro de la ventana abierta */
document.addEventListener("keydown", e => {
  if (e.key !== "Tab") return;
  const m = [...document.querySelectorAll(".modal")].find(x => !x.hidden); if (!m) return;
  const lista = [...m.querySelectorAll(ENFOCABLES)].filter(visibleA11y); if (!lista.length) return;
  const i = lista.indexOf(document.activeElement), ult = lista.length - 1;
  if (e.shiftKey && i <= 0) { e.preventDefault(); lista[ult].focus(); }
  else if (!e.shiftKey && (i === ult || i === -1)) { e.preventDefault(); lista[0].focus(); }
});

/* aria-pressed en los botones de opciones (el estado visual es la clase "on") */
function marcarPulsados(raiz = document) {
  raiz.querySelectorAll(".seg button, .jcard").forEach(b => b.setAttribute("aria-pressed", b.classList.contains("on") ? "true" : "false"));
}
new MutationObserver(lista => {
  for (const r of lista) {
    const t = r.target;
    if (r.type === "attributes" && t.matches?.(".seg button, .jcard")) t.setAttribute("aria-pressed", t.classList.contains("on") ? "true" : "false");
    if (r.type === "childList" && t.matches?.(".seg")) marcarPulsados(t);
  }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
marcarPulsados();

/* Región que lee el lector de pantalla (resultados de las pruebas, etc.) */
function anunciar(txt) {
  const r = $("anuncio"); if (!r) return;
  r.textContent = ""; setTimeout(() => { r.textContent = txt; }, 60);
}

/* ---------- Bloq Mayús activado ----------
   Con Bloq Mayús todas las letras salen mal y quien empieza no sabe por qué: se avisa mientras esté puesto.
   En Windows el cambio se conoce al soltar la tecla y en Mac al pulsarla, por eso se miran las dos. */
(() => {
  const el = document.createElement("div");
  el.className = "bloq-mayus"; el.hidden = true; el.setAttribute("role", "status");
  document.body.appendChild(el);
  const mirar = e => {
    if (!e.getModifierState || !e.key) return;
    const escribiendo = !!document.activeElement?.closest?.(".sheet, .juego, .dict-hoja");
    const on = escribiendo && e.getModifierState("CapsLock");
    if (on === !el.hidden) return;
    el.hidden = !on;
    el.innerHTML = on ? "<b>Bloq Mayús está activado.</b> Pulsa esa tecla una vez para quitarlo." : "";
  };
  document.addEventListener("keydown", mirar, true);
  document.addEventListener("keyup", mirar, true);
  document.addEventListener("focusout", () => { el.hidden = true; });
})();
