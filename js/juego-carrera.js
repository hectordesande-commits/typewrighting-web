/* =========================================================
   JUEGO: La gran carrera (9-14 años, velocidad)
   Corres contra dos animales a ritmo fijo y contra tu récord
   (el fantasma). Modo clase: la «frase del día» es la misma para
   todo el mundo ese día, sin cuentas ni servidor.
   Récord: P().juegos.carrera = mejores ppm (con precisión ≥ 80 %).
   ========================================================= */
const FRASES_CARRERA = [
  "Las ardillas guardan nueces en otoño para tener comida cuando llega el frío.",
  "El sábado fuimos en bici hasta el río y vimos una garza junto al puente.",
  "Mi hermana pequeña ha aprendido a silbar y ahora no para en todo el día.",
  "En la excursión al museo vimos el esqueleto de un dinosaurio enorme.",
  "Si plantas una semilla y la riegas cada día, pronto verás crecer un brote.",
  "El autobús del colegio pasa por mi calle a las ocho y cuarto en punto.",
  "Los pingüinos no pueden volar, pero nadan muy rápido bajo el agua helada.",
  "Para el cumpleaños de mi abuelo preparamos una tarta de fresas y nata.",
  "La biblioteca del barrio tiene una sala llena de cómics y cojines.",
  "Cuando llueve mucho, el patio se llena de charcos y saltamos con botas.",
  "Mi perro Coco entierra sus juguetes en el jardín y luego no los encuentra.",
  "El equipo de baloncesto ganó el partido con una canasta en el último segundo.",
  "Las abejas visitan cientos de flores para fabricar un poco de miel.",
  "Esta noche hay luna llena y desde la ventana se ven muchas estrellas.",
  "En verano dormimos en una tienda de campaña y oímos a los grillos cantar.",
  "La profesora nos enseñó a hacer un volcán con vinagre y bicarbonato.",
  "Un caracol tarda mucho en cruzar el camino, pero nunca se rinde.",
  "Los domingos por la mañana desayunamos chocolate con churros en la plaza.",
  "Las tortugas marinas vuelven a la misma playa para poner sus huevos.",
  "Con cajas de cartón construimos un castillo con torres y puente levadizo.",
  "El viento de otoño arrastra las hojas secas por toda la acera.",
  "Mi primo vive en una isla y va al colegio cada día en barca.",
  "Hoy he leído un libro sobre piratas que buscaban un tesoro escondido.",
  "Los búhos ven muy bien de noche y pueden girar la cabeza casi del todo."
];
const RIVALES = {
  lentos: { t: "Lentos", ppm: [8, 14] },
  medios: { t: "Medios", ppm: [15, 25] },
  rapidos: { t: "Rápidos", ppm: [25, 40] }
};
let carreraOps = { rivales: "lentos", frase: "dia" };
const numeroDelDia = () => { const d = new Date(), i = new Date(d.getFullYear(), 0, 0); return Math.floor((d - i) / 864e5); };
const fraseDelDia = () => FRASES_CARRERA[(numeroDelDia() * 7 + new Date().getFullYear()) % FRASES_CARRERA.length];

function animalSVG(tipo, color) {
  const f = `var(--f-${color})`;
  const patas = `<path class="cr-patas" d="M26 40v8M34 40v8M50 40v8M58 40v8" fill="none"/>`;
  const formas = {
    gato: `${patas}<ellipse cx="42" cy="32" rx="22" ry="12" fill="${f}"/><path d="M20 30q-14-4-12-18" fill="none"/><circle cx="64" cy="20" r="11" fill="${f}"/><path d="M57 12l1-10l7 7zM67 9l5-8l2 10z" fill="${f}"/><circle cx="68" cy="19" r="1.8" fill="currentColor" stroke="none"/>`,
    erizo: `${patas}<path d="M18 38l-4-9l7 2l0-9l7 6l3-10l5 8l5-9l3 9l6-7l1 9l7-4l-2 9z" fill="${f}"/><ellipse cx="42" cy="36" rx="24" ry="8" fill="${f}"/><circle cx="66" cy="34" r="7" fill="${f}"/><circle cx="68" cy="32" r="1.6" fill="currentColor" stroke="none"/><circle cx="73" cy="35" r="1.4" fill="currentColor" stroke="none"/>`,
    zorro: `${patas}<path d="M20 32q-18 6-18-12q10 6 20 6z" fill="${f}"/><ellipse cx="42" cy="32" rx="22" ry="10" fill="${f}"/><path d="M60 26l8-12l2 6l8 0l-6 12z" fill="${f}"/><path d="M62 18l0-10l6 7z" fill="${f}"/><circle cx="69" cy="22" r="1.6" fill="currentColor" stroke="none"/>`
  };
  return `<svg class="cr-animal" viewBox="0 0 80 50" aria-hidden="true">${formas[tipo]}</svg>`;
}

JUEGOS.carrera = {
  t: "La gran carrera",
  d: "Escribe la frase lo más rápido que puedas, sin errores: cada letra correcta hace avanzar a tu gato. Compites contra un erizo, un zorro y el fantasma de tu mejor carrera. Con la frase del día, toda la clase escribe el mismo texto.",
  record: v => `Tu récord: ${v} ppm`,
  escrito: false,
  hud: () => `<span id="crModo">${carreraOps.frase === "dia" ? `Frase del día nº ${numeroDelDia()}` : "Frase al azar"}</span><span>Velocidad <b id="crPpm">0 ppm</b></span><span>Precisión <b id="crPrec">100 %</b></span>`,
  opciones: () => `<div class="cr-ops">
      <div class="seg j-ops" role="group" aria-label="Frase">${[["dia", "Frase del día"], ["azar", "Frase al azar"]].map(([k, t]) => `<button data-op="frase:${k}" class="${carreraOps.frase === k ? "on" : ""}">${t}</button>`).join("")}</div>
      <div class="seg j-ops" role="group" aria-label="Velocidad de los rivales">${Object.entries(RIVALES).map(([k, r]) => `<button data-op="rivales:${k}" class="${carreraOps.rivales === k ? "on" : ""}">${r.t}</button>`).join("")}</div>
    </div>`,
  opcion(b) {
    const [clave, valor] = b.dataset.op.split(":");
    carreraOps[clave] = valor;
    b.parentNode.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    if (clave === "frase") $("crModo").textContent = valor === "dia" ? `Frase del día nº ${numeroDelDia()}` : "Frase al azar";
  },
  empezar() {
    const texto = carreraOps.frase === "dia" ? fraseDelDia() : azar(FRASES_CARRERA);
    const [p1, p2] = RIVALES[carreraOps.rivales].ppm, record = P().juegos.carrera || 0;
    const corredores = [
      { id: "tu", nombre: "Tú", animal: animalSVG("gato", "ai") },
      ...(record ? [{ id: "fantasma", nombre: `Tu récord · ${record} ppm`, ppm: record, animal: animalSVG("gato", "pu") }] : []),
      { id: "erizo", nombre: `Erizo · ${p1} ppm`, ppm: p1, animal: animalSVG("erizo", "id") },
      { id: "zorro", nombre: `Zorro · ${p2} ppm`, ppm: p2, animal: animalSVG("zorro", "md") }
    ];
    Object.assign(juego, { texto, pos: 0, t: -3, corredores, terminado: false, cuenta: 3 });
    $("jCampo").innerHTML = `<div class="cr">
      <div class="cr-pista">${corredores.map(c => `<div class="cr-calle cr-${c.id}"><span class="cr-nombre">${esc(c.nombre)}</span><div class="cr-corredor" id="cr_${c.id}">${c.animal}</div></div>`).join("")}<div class="cr-meta" aria-hidden="true"></div></div>
      <div class="cr-cuenta" id="crCuenta" aria-hidden="true">3</div>
      <div class="cr-texto" id="crTexto" aria-hidden="true">${[...texto].map(c => `<span>${esc(c)}</span>`).join("")}</div>
    </div>`;
    juego.letras = [...$("crTexto").children];
    juego.letras[0].className = "a";
    anunciar(`Preparados. Escribe: ${texto}`);
  },
  paso(dt) {
    if (juego.terminado) return;
    juego.t += dt;
    if (juego.t < 0) {
      const n = Math.ceil(-juego.t);
      if (n !== juego.cuenta) { juego.cuenta = n; $("crCuenta").textContent = n; }
      return;
    }
    if (juego.cuenta !== 0) { juego.cuenta = 0; $("crCuenta").textContent = "Ya"; $("crCuenta").classList.add("ya"); setTimeout(() => $("crCuenta")?.classList.add("fuera"), 500); }
    const len = juego.texto.length;
    for (const c of juego.corredores) {
      const prog = c.id === "tu" ? juego.pos / len : Math.min(1, juego.t * c.ppm * 5 / 60 / len);
      c.prog = prog;
      const el = $("cr_" + c.id);
      el.style.left = `calc(${(prog * 100).toFixed(2)}% - ${(prog * 80).toFixed(1)}px)`;
      el.classList.toggle("llego", prog >= 1);
    }
    const ppm = juego.t > 1 ? Math.round(juego.pos / 5 / (juego.t / 60)) : 0;
    $("crPpm").textContent = ppm + " ppm";
    if (juego.t > 180) finCarrera(false);
  },
  tecla(ch) {
    if (juego.terminado) return;
    if (juego.t < 0) return; // todavía no ha salido
    if (ch !== juego.texto[juego.pos]) {
      juego.errores++; sonarTecla("error");
      const a = juego.letras[juego.pos]; a.classList.remove("mal"); void a.offsetWidth; a.classList.add("mal");
      const yo = $("cr_tu"); yo.classList.remove("tropieza"); void yo.offsetWidth; yo.classList.add("tropieza");
    } else {
      sonarTecla(ch === " " ? "espacio" : "ok");
      juego.aciertos++;
      juego.letras[juego.pos].className = "h";
      juego.pos++;
      if (juego.pos < juego.texto.length) juego.letras[juego.pos].className = "a";
      else finCarrera(true);
    }
    const tot = juego.aciertos + juego.errores;
    $("crPrec").textContent = Math.round(juego.aciertos / tot * 100) + " %";
  }
};
function finCarrera(acabada) {
  juego.terminado = true;
  const len = juego.texto.length, seg = Math.max(1, juego.t);
  const ppm = Math.round(juego.pos / 5 / (seg / 60));
  const tot = juego.aciertos + juego.errores, acc = tot ? Math.round(juego.aciertos / tot * 100) : 0;
  const rivales = juego.corredores.filter(c => c.id === "erizo" || c.id === "zorro");
  const antes = rivales.filter(c => len / (c.ppm * 5 / 60) < seg).length;
  const puesto = acabada ? antes + 1 : rivales.length + 1;
  const p = P(), ant = p.juegos.carrera || 0, valida = acabada && acc >= 80;
  if (valida && ppm > ant) p.juegos.carrera = ppm;
  const fantasma = ant && valida ? (ppm > ant ? " · has superado a tu fantasma" : "") : "";
  const titulo = (valida && ant && ppm > ant ? "Nuevo récord · " : "") + (!acabada ? "Tiempo agotado" : puesto === 1 ? "Primer puesto" : `Puesto ${puesto} de 3`);
  setTimeout(() => finJuego(titulo, ppm,
    `<p><b>${ppm} ppm</b> · ${acc} % de precisión${fantasma}</p>${valida || !acabada ? "" : "<p>Para guardar el récord hace falta al menos un 80 % de precisión.</p>"}`,
    { sinRecord: true }), menosMovimiento() ? 200 : 700);
}
