/* =========================================================
   JUEGO: El dibujo escondido (todas las edades, frases)
   Cada letra correcta pinta píxeles de una lámina; un error deja
   un píxel en gris. Sin reloj. Progreso en P().juegos:
   dib0..dib7 = 0 sin hacer · 1 completada · 2 sin errores;
   dibujo = número de láminas completadas.
   ========================================================= */
const LAMINAS = [
  { id: "faro", t: "El faro", texto: "El faro se enciende cuando cae la noche. Su luz gira despacio y avisa a los barcos de que la costa está cerca.",
    arte: ["........................",
      "..................ss....",
      ".........yyy.....ssss...",
      "........ykkky.....ss....",
      ".........rrr............",
      ".........www............",
      ".........rrr............",
      ".........www......ww....",
      "........rrrrr....wwww...",
      "........wwwww...........",
      "........rrrrr...........",
      "......gggggggggg........",
      "bbbbbbbbbbbbbbbbbbbbbbbb",
      "bbdbbbbbbbbdbbbbbbbdbbbb",
      "bbbbbbdbbbbbbbbdbbbbbbbb",
      "bbbbbbbbbbbbbbbbbbbbbbbb"] },
  { id: "gato", t: "La gata Luna", texto: "Mi gata Luna duerme junto a la ventana. Cuando sale el sol, se estira, bosteza y busca otro rincón caliente.",
    arte: ["yyyyyyyyyyyyyyyyyyyyyyyy",
      "yyyyyyyyyyyyyyyyyyyyyyyy",
      "yyyyyykyyyyyykyyyyyyyyyy",
      "yyyyykokyyyykokyyyyyyyyy",
      "yyyyykoookkkoookyyyyyyyy",
      "yyyyykooooooooookyyyyyyy",
      "yyyyykokkooookkokyyyyyyy",
      "yyyyykooooppooookyyyyyyy",
      "yyyyyykookkkkookyyyyyyyy",
      "yyyyyyykooooookyyyyykkyy",
      "yyyyykoooooooookyykookyy",
      "yyyykoowoooowoookykokyyy",
      "yyyykoowoooowooookokyyyy",
      "yyyykoooooooooooookyyyyy",
      "yyyyykkkkkkkkkkkkkyyyyyy",
      "mmmmmmmmmmmmmmmmmmmmmmmm"] },
  { id: "cohete", t: "El cohete", texto: "El cohete despega con un ruido enorme. Sube entre las nubes y en pocos minutos ya puede ver la Tierra entera.",
    arte: ["kkkkkkkkkkkkkkkkkkkkkkkk",
      "kkwkkkkkkkkrkkkkkkkkkwkk",
      "kkkkkkkkkkrrrkkkkkkkkkkk",
      "kkkkkkkkkrwwwrkkkkwkkkkk",
      "kkkkkkwkkrwiiwrkkkkkkkkk",
      "kkkkkkkkkrwiiwrkkkkkkkkk",
      "kkkkkkkkkrwwwwrkkkkkkkkk",
      "kkkkkkkkkrwwwwrkkkkkkwkk",
      "kkkwkkkkrrwwwwrrkkkkkkkk",
      "kkkkkkkrrrwwwwrrrkkkkkkk",
      "kkkkkkkrrkrrrrkrrkkkkkkk",
      "kkkkkkkkkkossokkkkkkkkkk",
      "kkkkkkkkkkksyskkkkkkwkkk",
      "kkkkkwkkkkkkykkkkkkkkkkk",
      "kkkkkkkkkkkkkkkkkkkkkkkk",
      "kkkkkkkkkkkkkkkkkkkkkkkk"] },
  { id: "manzano", t: "El manzano", texto: "En otoño el manzano se llena de fruta. Cogemos las manzanas más rojas y la abuela prepara una tarta riquísima.",
    arte: ["........................",
      "........gggggggg........",
      "......ggggggggggggg.....",
      ".....gggrgggggggrggg....",
      "....gggggggggrgggggg....",
      "....ggrggggggggggggg....",
      "....gggggrgggggggrgg....",
      ".....ggggggggrgggggg....",
      "......gggggggggggg......",
      "..........nnnn..........",
      "..........nnnn..........",
      "..........nnnn..........",
      "..........nnnn....r.....",
      ".........nnnnnn.........",
      "gggggggggggggggggggggggg",
      "gggggggggggggggggggggggg"] },
  { id: "ballena", t: "La ballena", texto: "La ballena azul es el animal más grande del planeta. Nada despacio por el océano y canta para hablar con su familia.",
    arte: ["bbbbbbbbbbbbbbbbbbbbbbbb",
      "bbbbbbbbbwbbbbbbbbbbbbbb",
      "bbbbbbbbwbwbbbbbbbbbbbbb",
      "bbbbbbbbbwbbbbbbbbbbbbbb",
      "bbbbbiiiiiiiiibbbbbbbbbb",
      "bbbiiiiiiiiiiiiibbbbbiib",
      "bbiiikiiiiiiiiiiiibbiiib",
      "bbiiiiiiiiiiiiiiiiiiiibb",
      "bbwwwwiiiiiiiiiiiiiiibbb",
      "bbbwwwwwwwwwiiiiiiibbbbb",
      "bbbbbwwwwwwwwwiibbbbbbbb",
      "bbbbbbbbbbbbbbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbbbbbbbdbb",
      "bbdbbbbbbbbbbbdbbbbbbbbb",
      "bbbbbbbbbdbbbbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbbbbbbbbbb"] },
  { id: "casa", t: "La casa", texto: "Nuestra casa tiene una puerta verde y una chimenea que echa humo en invierno. Dentro siempre huele a pan recién hecho.",
    arte: ["...........kk.....ss....",
      "...........kk....ssss...",
      "......rrrrrrrrr...ss....",
      ".....rrrrrrrrrrr........",
      "....rrrrrrrrrrrrr.......",
      "...rrrrrrrrrrrrrrr......",
      "....mmmmmmmmmmmmm.......",
      "....mwwwmmmmmwwwm.......",
      "....mwiwmmmmmwiwm.......",
      "....mwwwmmmmmwwwm.......",
      "....mmmmmgggmmmmm.......",
      "....mmmmmgggmmmmm.......",
      "....mmmmmgggmmmmm.......",
      "....mmmmmgygmmmmm.......",
      "gggggggggggggggggggggggg",
      "gggggggggggggggggggggggg"] },
  { id: "velero", t: "El velero", texto: "El velero sale del puerto por la mañana. El viento hincha la vela y las gaviotas lo siguen hasta mar abierto.",
    arte: ["........................",
      "...........k............",
      "...........kw...........",
      "...........kww..........",
      "..........ykwww.........",
      ".........yykwwww....k.k.",
      "........yyykwwwww...kk..",
      ".......yyyykwwwwww......",
      "......yyyyykwwwwwww.....",
      "...........k............",
      "....rrrrrrrrrrrrrrrr....",
      ".....rrrrrrrrrrrrrr.....",
      "bbbbbbrrrrrrrrrrrbbbbbbb",
      "bbdbbbbbbbbbbbbbbbbbdbbb",
      "bbbbbbbbbdbbbbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbbbbbbbbbb"] },
  { id: "mariposa", t: "La mariposa", texto: "La mariposa tiene las alas de colores. Vuela de flor en flor y descansa un momento sobre una hoja del jardín.",
    arte: ["........................",
      ".........k...k..........",
      "..........k.k...........",
      "..rrrr....kkk.....rrrr..",
      ".rrrrrrr..kkk...rrrrrri.",
      ".rrryyrr.kkkkk.rryyrrrr.",
      ".rrryyrr.kkkkk.rryyrrrr.",
      "..rrrrrr.kkkkk.rrrrrrr..",
      "...iiiii.kkkkk.iiiii....",
      "..iiiyyi..kkk..iyyiii...",
      "..iiiii....k....iiiii...",
      "...iii.....k.....iii....",
      "...........k............",
      "............k...........",
      "........................",
      "........................"] }
];
const PALETA_DIBUJO = {".": "#e3ebfa", "s": "#fbf3cf", "w": "#ffffff", "r": "#b4574f", "k": "#141414", "y": "#fbeaa8", "g": "#e2f2e5", "b": "#dff1f0", "d": "#9fcfcb", "o": "#fcefd9", "p": "#fbe4e8", "m": "#fbe7de", "i": "#a9c1ec", "n": "#9a6b4f", "l": "#ebe5fa"};

const COLS_D = 24, FILAS_D = 16, CELDAS_D = COLS_D * FILAS_D;
let laminaElegida = null;
/* Orden fijo pero desordenado en que aparecen los píxeles de cada lámina */
function ordenPixeles(semilla) {
  const o = [...Array(CELDAS_D).keys()]; let s = semilla * 9301 + 49297;
  for (let i = o.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}
const estadoLamina = i => P().juegos["dib" + i] || 0; // 0 sin hacer, 1 completada, 2 sin errores
const siguienteLamina = () => { const i = LAMINAS.findIndex((l, k) => !estadoLamina(k)); return i < 0 ? 0 : i; };
function colorPixel(l, idx) { return PALETA_DIBUJO[l.arte[Math.floor(idx / COLS_D)][idx % COLS_D]] || "#ffffff"; }
function miniLamina(l, grises) {
  let h = "";
  for (let i = 0; i < CELDAS_D; i++) h += `<i style="background:${grises && grises.has(i) ? "#c9c9c7" : colorPixel(l, i)}"></i>`;
  return h;
}

JUEGOS.dibujo = {
  t: "El dibujo escondido",
  d: "Cada letra bien escrita pinta un trocito de un dibujo secreto. Si te equivocas, ese trocito se queda gris. No hay reloj: lo importante es escribir bien. Las láminas sin ningún error se guardan con marco dorado.",
  record: v => `${v} de ${LAMINAS.length} láminas completadas`,
  escrito: false,
  hud: () => `<span>Lámina <b id="dbNum">${(laminaElegida ?? siguienteLamina()) + 1} de ${LAMINAS.length}</b></span><span>Descubierto <b id="dbProg">0 %</b></span><span>Precisión <b id="dbPrec">100 %</b></span>`,
  opciones() {
    if (laminaElegida == null) laminaElegida = siguienteLamina();
    return `<div class="db-elegir" role="group" aria-label="Elige una lámina">${LAMINAS.map((l, i) => {
      const e = estadoLamina(i);
      return `<button data-op="${i}" class="${i === laminaElegida ? "on" : ""}${e === 2 ? " oro" : ""}" aria-label="Lámina ${i + 1}: ${e ? l.t + (e === 2 ? ", sin errores" : ", completada") : "sin descubrir"}">${e ? `<span class="db-mini" aria-hidden="true">${miniLamina(l)}</span>` : `<span class="db-num">${i + 1}</span>`}</button>`;
    }).join("")}</div>`;
  },
  opcion(b) {
    laminaElegida = +b.dataset.op;
    b.parentNode.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    $("dbNum").textContent = `${laminaElegida + 1} de ${LAMINAS.length}`;
  },
  empezar() {
    const i = laminaElegida ?? siguienteLamina(), l = LAMINAS[i];
    Object.assign(juego, { lamina: i, pos: 0, orden: ordenPixeles(i + 1), grises: new Set(), pintados: 0 });
    $("jCampo").innerHTML = `<div class="db">
      <div class="db-lienzo" role="img" aria-label="Dibujo escondido">${"<i></i>".repeat(CELDAS_D)}</div>
      <div class="db-lado"><p class="db-titulo">Lámina ${i + 1}</p><div class="db-texto" id="dbTexto" aria-hidden="true">${[...l.texto].map(c => `<span>${c === " " ? " " : esc(c)}</span>`).join("")}</div>
      <p class="db-ayuda">Escribe el texto. Las mayúsculas, tildes y signos cuentan.</p></div></div>`;
    juego.celdas = [...$("jCampo").querySelectorAll(".db-lienzo i")];
    juego.letras = [...$("dbTexto").children];
    juego.letras[0].className = "a";
    anunciar(`Escribe: ${l.texto}`);
  },
  tecla(ch) {
    if (juego.pos >= LAMINAS[juego.lamina].texto.length) return;
    const l = LAMINAS[juego.lamina], esperado = l.texto[juego.pos];
    if (ch !== esperado) {
      juego.errores++; sonarTecla("error");
      const sig = juego.orden[juego.pintados];
      if (sig != null && !juego.grises.has(sig)) juego.grises.add(sig);
      const a = juego.letras[juego.pos]; a.classList.remove("mal"); void a.offsetWidth; a.classList.add("mal");
      pintarDibujo(); return;
    }
    sonarTecla(ch === " " ? "espacio" : "ok");
    juego.aciertos++;
    juego.letras[juego.pos].className = "h";
    juego.pos++;
    if (juego.pos < l.texto.length) juego.letras[juego.pos].className = "a";
    pintarDibujo();
    if (juego.pos >= l.texto.length) finDibujo();
  }
};
function pintarDibujo() {
  const l = LAMINAS[juego.lamina], meta = Math.round(juego.pos / l.texto.length * CELDAS_D);
  while (juego.pintados < meta) {
    const idx = juego.orden[juego.pintados++], c = juego.celdas[idx];
    c.style.background = juego.grises.has(idx) ? "" : colorPixel(l, idx);
    c.className = juego.grises.has(idx) ? "gris" : "on";
  }
  const tot = juego.aciertos + juego.errores;
  $("dbProg").textContent = Math.round(juego.pos / l.texto.length * 100) + " %";
  $("dbPrec").textContent = (tot ? Math.round(juego.aciertos / tot * 100) : 100) + " %";
}
function finDibujo() {
  const i = juego.lamina, l = LAMINAS[i], p = P(), perfecta = juego.errores === 0;
  const tot = juego.aciertos + juego.errores, acc = Math.round(juego.aciertos / tot * 100);
  p.juegos["dib" + i] = Math.max(estadoLamina(i), perfecta ? 2 : 1);
  p.juegos.dibujo = LAMINAS.filter((x, k) => estadoLamina(k)).length;
  const grises = new Set(juego.grises);
  laminaElegida = siguienteLamina();
  setTimeout(() => finJuego(perfecta ? "Lámina perfecta" : "Lámina completada", p.juegos.dibujo,
    `<div class="db-final${perfecta ? " oro" : ""}" role="img" aria-label="${esc(l.t)}">${miniLamina(l, grises)}</div>
     <p><b>${esc(l.t)}</b> · ${acc} % de precisión${perfecta ? " · marco dorado" : ` · ${juego.errores} ${juego.errores === 1 ? "error" : "errores"}`}</p>`, { sinRecord: true }), menosMovimiento() ? 200 : 900);
}
