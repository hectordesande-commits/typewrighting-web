/* =========================================================
   MANOS SOBRE EL TECLADO (niveles del curso)
   Dibuja las dos manos encima del teclado de la pantalla. Cada dedo descansa en su tecla de la fila
   guía y el que toca se colorea y se estira hasta la tecla siguiente, para copiar el gesto sin mirar
   el teclado real. Las posiciones se miden del propio teclado, así que sirve para cualquier tamaño y
   para las dos distribuciones. Se puede ocultar (preferencia «manos»).
   ========================================================= */
const REPOSO = { mi: "a", ai: "s", ci: "d", ii: "f", id: "j", cd: "k", ad: "l", md: "ñ" };
const TODOS_DEDOS = [...Object.keys(REPOSO), "pi", "pd"]; // pi y pd: pulgares
const HACIA_CENTRO = { mi: .5, ai: .32, ci: .15, ii: 0, id: 0, cd: -.15, ad: -.32, md: -.5 }; // cuánto se junta cada dedo en el nudillo, en teclas
const manosVisibles = () => prefs().manos !== false;

/* Medidas del teclado: se repiten solo si cambia de tamaño o se vuelve a pintar */
function medirManos(kb) {
  const firma = kb.clientWidth + "x" + kb.clientHeight;
  if (kb._manos && kb._manos.firma === firma && kb._manos.svg.isConnected) return kb._manos;
  kb.querySelector(".manos-kb")?.remove();
  const caja = kb.getBoundingClientRect(), pos = {};
  if (!caja.width) return null;
  kb.querySelectorAll(".k").forEach(k => { const r = k.getBoundingClientRect(); pos[k.dataset.k] = [r.left - caja.left + r.width / 2, r.top - caja.top + r.height / 2]; });
  const paso = pos.k[0] - pos.j[0], alto = pos.a[1] - pos.q[1], W = Math.round(caja.width), H = Math.round(caja.height + alto * .9);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "manos-kb"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("aria-hidden", "true");
  svg.style.width = W + "px"; svg.style.height = H + "px";
  const ancho = d => paso * (d[0] === "p" ? .5 : d[0] === "m" ? .42 : .48);
  const palma = (a, b, desde, hasta) => {
    const x1 = pos[a][0] + paso * desde, x2 = pos[b][0] + paso * hasta;
    return `<rect x="${x1}" y="${H - alto * 1.1}" width="${x2 - x1}" height="${alto * 3}" rx="${paso * .3}"/>`;
  };
  const palmas = palma("a", "f", .26, .26) + palma("j", "ñ", -.26, -.26);
  const trazos = c => TODOS_DEDOS.map(d => `<path class="m-${d}" stroke-width="${(ancho(d) + c).toFixed(1)}"/>`).join("");
  svg.innerHTML = `<g class="manos-borde">${trazos(2.5)}${palmas}</g><g class="manos-piel">${trazos(0)}${palmas}</g>`;
  kb.appendChild(svg);
  return kb._manos = { firma, svg, pos, paso, alto, H };
}
/* Del nudillo a la tecla. La punta queda algo por debajo del centro para no tapar la letra */
function trazoDedo(m, d, tecla) {
  const pulgar = d[0] === "p", s = d === "pi" ? -1 : 1, f = n => n.toFixed(1);
  let fin = tecla && m.pos[tecla];
  if (pulgar && (!fin || tecla === " ")) fin = [(m.pos.v[0] + m.pos.n[0]) / 2 + s * m.paso * .7, m.pos[" "][1]];
  if (!fin) fin = m.pos[REPOSO[d]];
  const y = fin[1] + m.alto * .14;
  if (pulgar) return `M${f(m.pos[s < 0 ? "f" : "j"][0])} ${f(m.H - m.alto * .1)}L${f(fin[0])} ${f(y)}`;
  const casa = m.pos[REPOSO[d]][0], x0 = casa + HACIA_CENTRO[d] * m.paso, y0 = m.H - m.alto * .8;
  return `M${f(x0)} ${f(y0)}Q${f((casa + fin[0]) / 2)} ${f((y0 + y) / 2)} ${f(fin[0])} ${f(y)}`;
}
/* teclas: las que hay que pulsar ahora (teclasPara); sin teclas, las manos quedan en reposo */
function pintarManos(kb, teclas) {
  const ver = manosVisibles() && !kb.hidden;
  kb.classList.toggle("con-manos", ver);
  const m = ver && medirManos(kb); if (!m) return;
  const destino = {};
  (teclas || []).forEach(k => {
    const d = k === " " ? ["pi", "pd"] : k === "altgr" ? ["pd"] : DEDO_DE[k] ? [DEDO_DE[k]] : [];
    d.forEach(x => { if (!destino[x]) destino[x] = k; });
  });
  TODOS_DEDOS.forEach(d => {
    const t = trazoDedo(m, d, destino[d]);
    m.svg.querySelectorAll(".m-" + d).forEach(p => {
      p.setAttribute("d", t); p.style.setProperty("d", `path("${t}")`); // con la propiedad CSS el dedo se desliza; en Safari salta, con el atributo
      p.classList.toggle("on", !!destino[d]);
    });
  });
}
function actualizarBotonManos() {
  const b = $("lecManos"); b.textContent = manosVisibles() ? "Ocultar las manos" : "Mostrar las manos"; b.hidden = $("lecKb").hidden || !NV || !!NV.nivel;
}
document.addEventListener("click", e => {
  if (e.target.id !== "lecManos") return;
  cambiarPref("manos", !manosVisibles());
  actualizarBotonManos(); motor?.iluminar(); motor?.enfocar();
});
window.addEventListener("resize", () => { if (typeof vistaActual !== "undefined" && vistaActual === "leccion") motor?.iluminar(); }); // en el móvil puede llegar antes de que cargue app.js
