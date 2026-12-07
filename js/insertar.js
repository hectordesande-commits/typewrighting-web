/* Página "Inserta el test en tu web": genera el código del iframe según la duración y los colores elegidos */
(() => {
  const cod = $("insCodigo"); if (!cod) return;
  let t = 60, tema = "";
  const url = (abs) => (abs ? "https://www.typewrighting.es" : "") + "/test-insertable" + (t !== 60 || tema ? "?" + new URLSearchParams(Object.assign(t !== 60 ? { t } : {}, tema ? { tema } : {})) : "");
  const pintar = () => {
    cod.value = `<iframe src="${url(true)}" title="Test de mecanografía de Typewrighting" width="100%" height="460" style="border:1px solid #e6e6e4;border-radius:10px;max-width:900px" loading="lazy"></iframe>`;
    $("insVista").src = url(false);
  };
  const elegir = (grupo, fn) => $(grupo).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $(grupo).querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); fn(b.dataset.v); pintar();
  });
  elegir("insDur", v => t = +v); elegir("insTema", v => tema = v);
  $("insCopiar").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(cod.value); aviso("Código copiado. Pégalo en el editor HTML de tu web."); anunciar("Código copiado."); }
    catch (e) { cod.focus(); cod.select(); aviso("Pulsa Ctrl + C (⌘ + C en Mac) para copiar el código seleccionado."); }
    medir("codigo-insertar-copiado", { t, tema: tema || "auto" });
  });
  pintar();
})();
