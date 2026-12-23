/* Página «Pulsaciones y palabras por minuto»: conversor (5 pulsaciones = 1 palabra) y cálculo de pulsaciones netas */
(() => {
  const puls = document.getElementById("cvPuls"); if (!puls) return;
  const pal = document.getElementById("cvPal"), res = document.getElementById("cvRes");
  const campos = ["cvBrutas", "cvErr", "cvDesc", "cvMin"].map(id => document.getElementById(id));
  const valor = el => el.value.trim() === "" || !(+el.value >= 0) ? null : +el.value;
  const redondo = n => Math.round(n * 10) / 10;
  const es = n => redondo(n).toLocaleString("es-ES", { useGrouping: "always" });
  const enlazar = (de, a, f) => de.addEventListener("input", () => {
    const v = valor(de); a.value = v === null ? "" : redondo(f(v));
    medirInicio("conversor-usado", "conversor", { parte: "conversor" });
  });
  enlazar(puls, pal, v => v / 5); enlazar(pal, puls, v => v * 5);
  const netas = () => {
    const [brutas, errores, descuento, minutos] = campos.map(valor);
    if (brutas === null || errores === null || descuento === null || !minutos) { res.textContent = "Rellena los cuatro campos para ver el resultado."; return; }
    if (errores > brutas) { res.textContent = "Los errores no pueden ser más que las pulsaciones brutas."; return; }
    const n = Math.max(0, brutas - errores * descuento), min = n / minutos;
    res.innerHTML = `${es(n)} pulsaciones netas: <b>${es(min)} por minuto</b>, unas ${es(min / 5)} palabras por minuto.` +
      (brutas ? ` Los errores son el ${es(errores / brutas * 100)} % de las brutas.` : "");
  };
  campos.forEach(c => c.addEventListener("input", () => { netas(); medirInicio("conversor-usado", "netas", { parte: "netas" }); }));
  netas();
})();
