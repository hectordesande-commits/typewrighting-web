/* =========================================================
   TEST INSERTABLE (página /test-insertable, para iframes)
   Una prueba por tiempo, ligera y sin datos: no usa localStorage,
   ni cuentas, ni estadísticas de visitas. Parámetros de la dirección:
     ?t=60|180|300   duración en segundos (por defecto 60)
     ?tema=claro|oscuro   (por defecto, el del dispositivo)
   ========================================================= */
const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
let dur = [60, 180, 300].includes(+q.get("t")) ? +q.get("t") : 60, motor = null, ultimoTexto = null;
if (q.get("tema") === "claro") document.documentElement.dataset.theme = "light";
if (q.get("tema") === "oscuro") document.documentElement.dataset.theme = "dark";

function anunciar(t) { const r = $("anuncio"); r.textContent = ""; setTimeout(() => r.textContent = t, 60); }
function texto() {
  const n = OPC_TIEMPO.find(o => o.v === dur).n, lista = TEXTOS.filter(t => t.n === n), otros = lista.filter(t => t !== ultimoTexto);
  ultimoTexto = (otros.length ? otros : lista)[Math.floor(Math.random() * (otros.length || lista.length))];
  return ultimoTexto.x;
}
function iniciar(enfocar) {
  if (motor) motor.destruir();
  document.querySelectorAll("#iOpc button").forEach(b => { const on = +b.dataset.v === dur; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  $("iRes").hidden = true; $("iMotor").hidden = false; $("iTiempo").textContent = dur; $("iPpm").textContent = 0; $("iCpm").textContent = 0; $("iAcc").textContent = "100%";
  motor = new Escritura({
    cont: $("iMotor"), modo: "tiempo", dur, texto: texto(), controles: true,
    onCambio: d => { $("iTiempo").textContent = d.restante; $("iPpm").textContent = d.ppm; $("iCpm").textContent = d.cpm; $("iAcc").textContent = d.precision + "%"; },
    onReinicio: () => { $("iRes").hidden = true; $("iMotor").hidden = false; },
    onFin: d => resultado(d, false), onParar: d => resultado(d, true),
    alReiniciar: () => iniciar(true)
  });
  if (enfocar) motor.enfocar();
}
function resultado(d, parada) {
  const r = $("iRes");
  r.innerHTML = `<h2>${parada ? "Prueba detenida" : "Resultado"}</h2>
    <p><b>${d.ppm}</b> palabras por minuto · <b>${d.cpm}</b> pulsaciones por minuto · <b>${d.precision} %</b> de precisión</p>
    <div class="res-btns"><button class="btn" data-a="rep">Repetir con otro texto</button><a class="btn ghost" href="https://www.typewrighting.es/curso-mecanografia" target="_blank" rel="noopener">Curso gratuito en Typewrighting</a></div>`;
  r.hidden = false; $("iMotor").hidden = true; // el resultado ocupa el lugar del texto: cabe en un iframe bajo
  r.querySelector("[data-a=rep]").focus({ preventScroll: true });
  anunciar(`${parada ? "Prueba detenida" : "Prueba terminada"}: ${d.ppm} palabras por minuto, ${d.cpm} pulsaciones por minuto y ${d.precision} % de precisión.`);
}
$("iOpc").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; dur = +b.dataset.v; iniciar(); });
$("iRes").addEventListener("click", e => { if (e.target.closest("[data-a=rep]")) iniciar(true); });
/* Igual que en la web: una tecla en cualquier parte enfoca la prueba; Esc la detiene */
document.addEventListener("keydown", e => {
  if (!motor) return;
  const a = document.activeElement;
  if (a === motor.inp || e.target.classList?.contains("inp")) return; // la tecla ya la ha tratado el área de escritura
  if (e.key === "Escape") { motor.teclaEsc(); return; }
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); motor.pedirReinicio(); return; }
  if (e.key === " " && !motor.empezado) return;
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !(a && (a.tagName === "BUTTON" || a.tagName === "A") && (e.key === " " || e.key === "Enter"))) { if (motor.fin) motor.pedirReinicio(); else motor.enfocar(); }
});
iniciar();
