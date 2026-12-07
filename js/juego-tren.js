/* =========================================================
   JUEGO: El tren de las letras (5-8 años, letras sueltas)
   Cada vagón lleva una letra; al pulsarla se carga y el tren
   avanza. Un error no penaliza: el tren espera y se indica el dedo.
   8 estaciones que siguen las filas del curso.
   Récord: P().juegos.tren = estaciones completadas (la más alta).
   ========================================================= */
const ESTACIONES = [
  { t: "Índices: F y J", l: "fj" },
  { t: "Corazón: D y K", l: "dkfj", nuevas: "dk" },
  { t: "Anular: S y L", l: "slfjdk", nuevas: "sl" },
  { t: "Meñique: A y Ñ", l: "añslfjdk", nuevas: "añ" },
  { t: "Fila guía completa", l: "asdfghjklñ", nuevas: "gh" },
  { t: "Fila de arriba", l: "qwertyuiop" },
  { t: "Fila de abajo", l: "zxcvbnm" },
  { t: "Todo el abecedario", l: "abcdefghijklmnñopqrstuvwxyz" }
];
const VAGONES_TREN = 12;
const FILAS_TECLADO = ["qwertyuiop", "asdfghjklñ", "zxcvbnm"];
let estacionElegida = null;
const siguienteEstacion = () => Math.min(ESTACIONES.length - 1, P().juegos.tren || 0);

function locomotoraSVG() {
  return `<svg class="tr-loco" viewBox="0 0 170 120" aria-hidden="true">
    <circle class="tr-humo h1" cx="44" cy="22" r="9" fill="var(--sheet)"/><circle class="tr-humo h2" cx="58" cy="10" r="7" fill="var(--sheet)"/>
    <rect x="34" y="34" width="20" height="26" fill="currentColor"/>
    <path d="M14 60h104v40H14z" fill="var(--red)"/>
    <path d="M14 100l-12 0l12-22z" fill="currentColor"/>
    <rect x="104" y="40" width="58" height="60" rx="5" fill="var(--red)"/>
    <rect x="116" y="50" width="34" height="24" rx="3" fill="var(--sheet)"/>
    <circle cx="128" cy="62" r="3" fill="currentColor" stroke="none"/><circle cx="140" cy="62" r="3" fill="currentColor" stroke="none"/>
    <path d="M100 40h66" fill="none"/>
    <circle cx="36" cy="106" r="12" fill="var(--sheet)"/><circle cx="80" cy="106" r="12" fill="var(--sheet)"/><circle cx="132" cy="106" r="12" fill="var(--sheet)"/>
  </svg>`;
}

JUEGOS.tren = {
  t: "El tren de las letras",
  d: "Cada vagón lleva una letra. Púlsala para cargarlo y el tren avanzará hasta el siguiente. Si te equivocas no pasa nada: el tren espera y te indica qué dedo usar. Hay 8 estaciones, una por cada parte del teclado.",
  record: v => `${v} de ${ESTACIONES.length} estaciones completadas`,
  hud: () => `<span>Estación <b id="trNum">${(estacionElegida ?? siguienteEstacion()) + 1} de ${ESTACIONES.length}</b></span><span>Vagones <b id="trVag">0 de ${VAGONES_TREN}</b></span><span>Billetes <b id="jPuntos">0</b></span>`,
  opciones() {
    if (estacionElegida == null) estacionElegida = siguienteEstacion();
    const hechas = P().juegos.tren || 0;
    return `<div class="tr-elegir" role="group" aria-label="Elige una estación">${ESTACIONES.map((e, i) =>
      `<button data-op="${i}" class="${i === estacionElegida ? "on" : ""}${i < hechas ? " hecha" : ""}" aria-label="Estación ${i + 1}: ${e.t}${i < hechas ? ", completada" : ""}"><b>${i + 1}</b><span>${e.t}</span></button>`).join("")}</div>`;
  },
  opcion(b) {
    estacionElegida = +b.dataset.op;
    b.parentNode.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    $("trNum").textContent = `${estacionElegida + 1} de ${ESTACIONES.length}`;
  },
  empezar() {
    const i = estacionElegida ?? siguienteEstacion(), e = ESTACIONES[i];
    // letras: primero se repasan las nuevas, sin repetir dos seguidas
    const letras = []; const nuevas = e.nuevas || e.l;
    for (let k = 0; k < VAGONES_TREN; k++) {
      const bolsa = k < 4 ? nuevas : e.l; let l;
      do { l = azar([...bolsa]); } while (bolsa.length > 1 && l === letras[k - 1]);
      letras.push(l);
    }
    Object.assign(juego, { estacion: i, letras, pos: 0, terminado: false });
    $("jCampo").innerHTML = `<div class="tr">
      <svg class="tr-cielo" viewBox="0 0 1000 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="880" cy="56" r="30" fill="var(--f-ad)"/>
        <path d="M120 70q16-20 38-8q12-16 32-4q20 2 16 20h-94q-8-5 8-8z" fill="var(--sheet)"/>
        <path d="M560 46q14-16 32-6q10-12 26-2q16 2 12 16h-76q-6-4 6-8z" fill="var(--sheet)"/>
      </svg>
      <div class="tr-colinas" id="trColinas" aria-hidden="true"><svg viewBox="0 0 3000 120" preserveAspectRatio="none">
        <path d="M0 120V70Q150 0 320 60T700 50T1080 60T1460 40T1840 62T2220 44T2600 58T3000 50V120z" fill="var(--f-ci)"/>
        <path d="M0 120V96Q220 50 480 90T980 86T1480 92T1980 80T2480 94T3000 88V120z" fill="var(--f-cd)"/>
      </svg></div>
      <div class="tr-via" aria-hidden="true"></div>
      <div class="tr-marca" aria-hidden="true"><span>Carga aquí</span></div>
      <div class="tr-tren" id="trTren" aria-hidden="true">${locomotoraSVG()}${letras.map(l =>
        `<div class="tr-vagon" style="--c:${colorDedo(l)}"><span class="tr-caja"></span><b>${l.toUpperCase()}</b><i></i><i></i></div>`).join("")}</div>
      <div class="tr-teclado" aria-hidden="true">${FILAS_TECLADO.map(f => `<div>${[...f].map(t =>
        `<span data-t="${t}" class="${e.l.includes(t) ? "" : "fuera"}" style="--c:${colorDedo(t)}">${t.toUpperCase()}</span>`).join("")}</div>`).join("")}</div>
    </div>`;
    juego.vagones = [...$("trTren").querySelectorAll(".tr-vagon")];
    marcarVagon();
    requestAnimationFrame(() => colocarTren(false));
  },
  tecla(ch) {
    if (juego.terminado || ch === " ") return;
    const l = juego.letras[juego.pos];
    if (ch.toLowerCase() !== l) {
      juego.errores++; sonarTecla("error");
      const v = juego.vagones[juego.pos]; v.classList.remove("mal"); void v.offsetWidth; v.classList.add("mal");
      indicarLetra(ch);
      return;
    }
    sonarTecla("ok");
    juego.aciertos++; juego.puntos++;
    juego.vagones[juego.pos].classList.remove("actual", "mal");
    juego.vagones[juego.pos].classList.add("cargado");
    juego.pos++;
    $("jPuntos").textContent = juego.puntos;
    $("trVag").textContent = `${juego.pos} de ${VAGONES_TREN}`;
    if (juego.pos >= VAGONES_TREN) return salidaTren();
    marcarVagon();
    colocarTren(true);
  }
};
function marcarVagon() {
  const l = juego.letras[juego.pos];
  juego.vagones[juego.pos].classList.add("actual");
  $("jCampo").querySelectorAll(".tr-teclado span").forEach(s => s.classList.toggle("diana", s.dataset.t === l));
  $("jEscrito").innerHTML = `Pulsa la <b class="tr-letra">${l.toUpperCase()}</b> con el ${esc(DEDOS[DEDO_DE[l]].nombre)}`;
  anunciar(`Letra ${l.toUpperCase()}, ${DEDOS[DEDO_DE[l]].nombre}`);
}
function indicarLetra(ch) {
  const l = juego.letras[juego.pos], otra = baseLetra(ch);
  const pista = DEDO_DE[otra] && /\p{L}/u.test(otra) ? `Has pulsado la ${otra.toUpperCase()}. ` : "";
  $("jEscrito").innerHTML = `${esc(pista)}Busca la <b class="tr-letra">${l.toUpperCase()}</b> con el ${esc(DEDOS[DEDO_DE[l]].nombre)}`;
}
/* Lleva el vagón actual hasta la marca de carga, en el centro */
function colocarTren(animar) {
  const tren = $("trTren"), campo = $("jCampo"); if (!tren) return;
  const v = juego.vagones[Math.min(juego.pos, VAGONES_TREN - 1)];
  const x = campo.clientWidth / 2 - (v.offsetLeft + v.offsetWidth / 2);
  tren.classList.toggle("anima", animar && !menosMovimiento());
  tren.style.transform = `translateX(${x}px)`;
  $("trColinas").style.transform = `translateX(${(x * 0.25).toFixed(1)}px)`;
}
function salidaTren() {
  juego.terminado = true;
  const i = juego.estacion, p = P(), tren = $("trTren");
  if ((p.juegos.tren || 0) < i + 1) p.juegos.tren = i + 1;
  $("jEscrito").innerHTML = "Todos los vagones están cargados. El tren sale hacia la siguiente estación.";
  tren.classList.toggle("anima", !menosMovimiento());
  tren.classList.add("sale");
  tren.style.transform = `translateX(${-tren.offsetWidth - 40}px)`;
  const tot = juego.aciertos + juego.errores, acc = Math.round(juego.aciertos / tot * 100);
  const estrellas = acc >= 95 ? 3 : acc >= 80 ? 2 : 1;
  estacionElegida = Math.min(ESTACIONES.length - 1, i + 1);
  setTimeout(() => finJuego(`Estación ${i + 1} completada`, p.juegos.tren,
    `<p class="tr-estrellas" role="img" aria-label="${estrellas} de 3 estrellas">${"★".repeat(estrellas)}<span>${"★".repeat(3 - estrellas)}</span></p><p>${ESTACIONES[i].t} · ${juego.puntos} billetes · ${acc} % de precisión</p>`,
    { sinRecord: true }), menosMovimiento() ? 300 : 1400);
}
window.addEventListener("resize", () => { if (juego.activo && juego.tipo === "tren" && !juego.terminado) colocarTren(false); });
