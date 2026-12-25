/* =========================================================
   MOTOR DE ESCRITURA
   Se usa en el curso y en la práctica. Muestra el texto,
   comprueba cada tecla, mueve el cursor, ilumina el teclado
   y calcula palabras por minuto (PPM) y precisión.
   ========================================================= */

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Teclado en pantalla: España o Latinoamérica ----------
   La distribución la elige el usuario en Ajustes (preferencia "teclado").
   Las teclas de la misma posición comparten dedo (ver DEDOS en datos.js). */
const distribucion = () => (typeof prefs === "function" && prefs().teclado === "la") ? "la" : "es";
const FILAS_ES = [
  ["º", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "'", "¡", ["⌫", "w18", "bk"]],
  [["Tab", "w15", "tab"], "q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "`", "+"],
  [["Bloq", "w18", "caps"], "a", "s", "d", "f", "g", "h", "j", "k", "l", "ñ", "´", "ç"],
  [["⇧", "w15", "shl"], "<", "z", "x", "c", "v", "b", "n", "m", ",", ".", "-", ["⇧", "w23", "shr"]],
  [["Ctrl", "w15", "ctl"], ["Alt", "w12", "alt"], [" ", "sp", " "], ["AltGr", "w15", "altgr"]]
];
const FILAS_LA = [
  ["|", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "'", "¿", ["⌫", "w18", "bk"]],
  [["Tab", "w15", "tab"], "q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "´", "+"],
  [["Bloq", "w18", "caps"], "a", "s", "d", "f", "g", "h", "j", "k", "l", "ñ", "{", "}"],
  [["⇧", "w15", "shl"], "<", "z", "x", "c", "v", "b", "n", "m", ",", ".", "-", ["⇧", "w23", "shr"]],
  [["Ctrl", "w15", "ctl"], ["Alt", "w12", "alt"], [" ", "sp", " "], ["AltGr", "w15", "altgr"]]
];
function pintarTeclado(el) {
  el.innerHTML = (distribucion() === "la" ? FILAS_LA : FILAS_ES).map(f => `<div class="row">${f.map(k => {
    const [l, c, id] = Array.isArray(k) ? k : [k, "", k];
    const dedo = DEDO_DE[id] || "";
    return `<div class="k ${c} d-${dedo} ${id === "f" || id === "j" ? "home" : ""}" data-k="${esc(id)}">${l === " " ? "espacio" : esc(l.toUpperCase())}</div>`;
  }).join("")}</div>`).join("");
}
/* Teclas que hay que pulsar para un carácter */
const COMBOS_ES = { "á": ["´", "a"], "é": ["´", "e"], "í": ["´", "i"], "ó": ["´", "o"], "ú": ["´", "u"], "ü": ["´", "shl", "u"],
  "¿": ["¡", "shl"], "?": ["'", "shl"], "!": ["1", "shr"], ":": [".", "shl"], ";": [",", "shl"], "%": ["5", "shr"], "\"": ["2", "shr"],
  "/": ["7", "shl"], "(": ["8", "shl"], ")": ["9", "shl"], "=": ["0", "shl"], "&": ["6", "shl"], "$": ["4", "shr"], "*": ["+", "shl"],
  "@": ["2", "altgr"], "#": ["3", "altgr"], "€": ["e", "altgr"] };
/* En el latinoamericano cambian estas: ¿ tiene tecla propia, ¡ es Mayús + ¿, @ es AltGr + Q y # es Mayús + 3 */
const COMBOS_LA = Object.assign({}, COMBOS_ES, { "¿": ["¿"], "¡": ["¿", "shl"], "@": ["q", "altgr"], "#": ["3", "shr"] });
const combos = () => distribucion() === "la" ? COMBOS_LA : COMBOS_ES;
function teclasPara(ch) {
  const C = combos();
  if (C[ch]) return C[ch].slice();
  const lo = ch.toLowerCase();
  if (C[lo]) { const k = C[lo].slice(); k.push(manoIzq(k[k.length - 1]) ? "shr" : "shl"); return k; }
  if (ch !== lo) return [lo, manoIzq(lo) ? "shr" : "shl"];
  return [ch];
}
function manoIzq(k) { return ["mi", "ai", "ci", "ii"].includes(DEDO_DE[k]); }

/* Atajo para reiniciar: Ctrl + Enter (⌘ + Enter en Mac). Ninguna de las dos teclas sale en los textos. */
const ES_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const ATAJO_REINICIO = ES_MAC ? "⌘ + Enter" : "Ctrl + Enter";
/* Atajo para pausar y reanudar: Ctrl + P (⌘ + P en Mac); la web evita que se abra el cuadro de impresión */
const ATAJO_PAUSA = ES_MAC ? "⌘ + P" : "Ctrl + P";
/* Palabras que se pintan de golpe: los textos largos (hasta 4000 palabras) se van añadiendo
   a medida que se escribe, para que la página no se vuelva lenta. */
const LOTE_PALABRAS = 300;
/* En móviles y tabletas no hay Esc ni atajos: los avisos hablan de tocar y de los botones */
const TACTIL = window.matchMedia?.("(hover: none) and (pointer: coarse)").matches || false;
const ANDROID = /Android/i.test(navigator.userAgent);
const AVISO_INICIO = op => op.controles ? "El tiempo empieza a contar con la primera letra que escribas." : TACTIL ? "Toca aquí para comenzar" : "Haz clic aquí o pulsa una tecla para comenzar";
const AVISO_OTRA = TACTIL ? "Pulsa Reiniciar para comenzar otra" : `Pulsa Esc o ${ATAJO_REINICIO} para comenzar otra`;

/* ---------- Clase principal ---------- */
class Escritura {
  /* op: { cont, teclado, dedo, manos (dibujarlas sobre el teclado, ver manos.js), modo:"texto"|"tiempo", dur, texto, generar(), onFin(res), onCambio(st), onTecla(esperado, ok),
         examen (prueba calificable: sin pausa, sin repetir, sin pegar y sin bloqueo de errores),
         inicioLibre (curso: las teclas erróneas de antes de empezar no cuentan), controles (botones Pausar, Detener y Reiniciar), onParar(res), alReiniciar() (si no está, se repite el mismo texto) } */
  constructor(op) {
    this.op = op;
    op.cont.innerHTML = `<div class="sheet">
      <div class="view"><div class="words"></div><div class="caret"></div></div>
      <div class="hint"><span class="hint-t"></span>${op.controles ? `<button type="button" class="btn hint-btn">Empezar <kbd>Intro</kbd></button>` : ""}</div>
      <input class="inp" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Escribe aquí el texto de la prueba" aria-describedby="ayudaEscritura">
    </div>${op.controles ? `<div class="ctrl">
      <button type="button" class="ctl-pausa" disabled title="Pausar la prueba (${ATAJO_PAUSA})"><span>Pausar</span> <kbd>${ATAJO_PAUSA}</kbd></button>
      <button type="button" class="ctl-parar" disabled title="Detener la prueba (Esc)">Detener <kbd>Esc</kbd></button>
      <button type="button" class="ctl-reini" title="Empezar de nuevo (${ATAJO_REINICIO})">Reiniciar <kbd>${ATAJO_REINICIO}</kbd></button>
    </div>` : ""}`;
    const q = s => op.cont.querySelector(s);
    this.sheet = q(".sheet"); this.view = q(".view"); this.wordsEl = q(".words");
    this.caret = q(".caret"); this.hint = q(".hint"); this.hintT = q(".hint-t"); this.hintBtn = q(".hint-btn"); this.inp = q(".inp");
    this.btnParar = q(".ctl-parar"); this.btnReini = q(".ctl-reini"); this.btnPausa = q(".ctl-pausa");
    if (op.teclado) pintarTeclado(op.teclado);
    this.enlazar();
    this.ro = new ResizeObserver(() => this.colocar());
    this.ro.observe(this.view);
    this.reiniciar();
  }
  reiniciar(texto) {
    clearInterval(this.timer);
    if (texto) this.op.texto = texto;
    this.palabras = (this.op.texto || this.op.generar()).split(/\s+/).filter(Boolean);
    this.escrito = []; this.marcas = {}; this.wi = 0; this.errPalabra = false; this.empezado = false; this.fin = false; this.parado = false;
    this.pausado = false; this.huboPausa = false; this.tPausa = 0; this.msPausa = 0;
    this.sheet.classList.remove("pausa");
    this.registro = []; this.falladas = new Set(); this.sinEspacio = new Set(); this.msPalabra = []; this.tPalabra = 0; // para analisis()
    this.pulsaciones = 0; this.aciertos = 0; this.t0 = 0; this.tFin = 0; this.limite = false;
    this.previa = null; this.wordsEl.innerHTML = ""; this.pintadas = 0; this.espejo = []; this.inp.value = "";
    this.pintarHasta(LOTE_PALABRAS);
    this.sheet.classList.remove("typing");
    this.aviso(AVISO_INICIO(this.op));
    this.cambio();
    this.op.onReinicio?.();
    requestAnimationFrame(() => this.colocar());
  }
  aLaVista() { const r = this.sheet.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; }
  enfocar() { this.inp.focus({ preventScroll: true }); }
  /* Mueve la página para que se vean enteros los marcadores, el texto y el teclado en pantalla.
     Se hace ANTES de escribir: al elegir o abrir el ejercicio, al enfocar el área de escritura, al pasar de ronda
     o al reiniciar. Nunca mientras se escribe ni al entrar en la página sin elegir nada (se leen las instrucciones).
     El salto es instantáneo, para que no haya nada moviéndose cuando empieza la prueba. Devuelve true si ha movido. */
  encuadrar() {
    if (this.enMarcha() || this.destruido) return false;
    const wrap = this.op.cont.closest(".wrap"); if (!wrap) return false;
    const ve = e => e && e.getClientRects().length > 0;
    const stats = wrap.querySelector(".stats"), kb = this.op.teclado;
    const arriba = (ve(stats) ? stats : this.sheet).getBoundingClientRect().top;
    const abajo = (ve(kb) ? kb : this.sheet).getBoundingClientRect().bottom;
    const barra = document.querySelector("header.top");
    const cab = barra && getComputedStyle(barra).position === "sticky" ? barra.getBoundingClientRect().bottom : 0;
    const alto = (window.visualViewport ? visualViewport.height : innerHeight), m = 12;
    if (arriba - m >= cab && abajo + m <= alto) return false; // ya se ve todo
    const libre = alto - cab - (abajo - arriba);
    let dy = arriba - cab - Math.max(m, libre / 2);      // cabe: zona centrada en la ventana
    if (libre < 2 * m) dy = arriba - m / 2 - cab;         // no cabe: marcadores (tiempo) y texto arriba; se recorta el teclado
    if (Math.abs(dy) < 4) return false;
    window.scrollBy({ top: dy, behavior: "instant" });
    return true;
  }
  /* Con botones (práctica), antes de empezar se ve el botón «Empezar» (o Intro): coloca la pantalla y pone el foco.
     Elegir opciones (duración, tipo, texto) ya NO mueve la página. */
  aviso(t) {
    this.hintT.textContent = t; this.hint.hidden = !t;
    if (this.hintBtn) this.hintBtn.hidden = this.empezado || this.fin || this.pausado;
  }
  preparar() { if (this.empezado || this.fin) return; this.encuadrar(); this.enfocar(); }
  /* Añade al final las palabras que faltan hasta la número n (sin repintar las que ya están) */
  pintarHasta(n) {
    const hasta = Math.min(n, this.palabras.length), desde = this.pintadas;
    if (hasta <= desde) return;
    this.wordsEl.insertAdjacentHTML("beforeend", '<span class="w"></span>'.repeat(hasta - desde));
    this.pintadas = hasta;
    for (let i = desde; i < hasta; i++) this.pintarPalabra(i);
  }
  enMarcha() { return this.empezado && !this.fin; }
  /* Pausa: el cronómetro se detiene y el texto se oculta, para que no se pueda leer por adelantado.
     Se pausa también sola si el usuario sale del área de escritura (clic fuera, otra pestaña...). */
  pausar(motivo) {
    if (!this.enMarcha() || this.pausado) return;
    clearInterval(this.timer); this.pausado = true; this.huboPausa = true; this.tPausa = performance.now();
    this.sheet.classList.add("pausa"); this.sheet.classList.remove("typing");
    this.aviso(`${this.op.controles ? "Prueba en pausa" : "Ejercicio en pausa"}${motivo ? " " + motivo : ""}. ${TACTIL ? "Toca aquí" : `Pulsa ${this.op.controles ? ATAJO_PAUSA + ", " : ""}cualquier tecla o haz clic aquí`} para reanudar${this.op.controles ? "la" : "lo"}`);
    this.cambio();
  }
  reanudar() {
    if (!this.pausado) return;
    this.msPausa += performance.now() - this.tPausa; this.pausado = false;
    this.sheet.classList.remove("pausa"); this.sheet.classList.add("typing"); this.hint.hidden = true;
    this.arrancarReloj(); this.enfocar(); this.colocar(); this.cambio();
  }
  alternarPausa() { if (this.pausado) this.reanudar(); else { this.pausar(); this.enfocar(); } }
  arrancarReloj() {
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.cambio();
      if (this.op.modo === "tiempo" && this.datos().restante <= 0) this.terminar();
    }, 250);
  }
  /* Detener: termina la prueba en el momento. El resultado se muestra pero no se guarda (lo decide onParar). */
  parar() {
    if (!this.enMarcha()) return;
    if (this.pausado) { this.msPausa += performance.now() - this.tPausa; this.pausado = false; }
    clearInterval(this.timer); this.fin = true; this.parado = true; this.tFin = performance.now();
    this.sheet.classList.remove("typing", "pausa");
    const d = this.datos();
    this.cambio(); this.iluminar();
    this.aviso(`Prueba detenida. ${AVISO_OTRA}`);
    (this.op.onParar || this.op.onFin)?.(d);
  }
  /* Reiniciar: en la práctica pone un texto nuevo (alReiniciar); si no, repite el mismo */
  pedirReinicio() {
    if (this.op.examen) return; // prueba calificable: ni se repite ni se detiene
    if (this.op.alReiniciar) { this.op.alReiniciar(); return; }
    this.reiniciar(); this.enfocar(); this.encuadrar();
  }
  /* Esc con botones: si la prueba está en marcha, la detiene; si no, comienza otra */
  teclaEsc() {
    if (this.op.examen) return;
    if (!this.op.controles) { this.reiniciar(); this.enfocar(); return; }
    if (this.enMarcha()) this.parar(); else this.pedirReinicio();
  }
  destruir() { this.destruido = true; clearInterval(this.timer); this.ro.disconnect(); this.op.cont.innerHTML = ""; }

  /* Encima de cada letra equivocada se ve, pequeña, la tecla que se pulsó (data-t, la pinta el CSS).
     Un espacio a destiempo se marca con un símbolo de espacio (clase "sp").
     Cada tecla errónea se guarda en this.marcas[palabra][posición]: si se corrige (o, con el bloqueo,
     se pulsa después la correcta) la marca sigue ahí, más tenue (clase "f"), para ver dónde se falló. */
  pintarPalabra(i) {
    const w = this.palabras[i], t = this.escrito[i] || "", el = this.wordsEl.children[i];
    if (!el) return;
    const m = this.marcas[i], pasada = i < this.wi;
    const marca = ch => ch === " " ? " sp\" data-t=\"" : `" data-t="${esc(ch)}`;
    let h = "";
    for (let j = 0; j < w.length; j++) {
      const c = t[j];
      let cls = c === undefined ? "" : c === w[j] ? " c" : " x", extra = "";
      if (c !== undefined && c !== w[j]) extra = marca(c);
      else if (m && m[j] !== undefined) { cls += " f"; extra = marca(m[j]); }
      h += `<span class="l${cls}${extra}">${esc(w[j])}</span>`;
    }
    for (let j = w.length; j < t.length; j++) h += `<span class="l extra">${esc(t[j])}</span>`;
    el.innerHTML = h;
    el.classList.toggle("bad", pasada && t !== w);
    /* Con bloqueo, una letra pulsada donde tocaba el espacio se marca al final de la palabra */
    const fin = m && m[w.length];
    if (fin !== undefined) el.dataset.t = fin; else delete el.dataset.t;
  }
  colocar() {
    const el = this.wordsEl.children[this.wi]; if (!el) return;
    const t = this.escrito[this.wi] || "", ls = el.children;
    const lh = parseFloat(getComputedStyle(this.view).lineHeight) || 40;
    const r = t.length < ls.length ? ls[t.length] : ls[ls.length - 1];
    const left = el.offsetLeft + (t.length < ls.length ? r.offsetLeft : r.offsetLeft + r.offsetWidth); // .w es position:relative: las letras miden desde su palabra
    const top = el.offsetTop;
    const shift = Math.max(0, Math.round(top / lh) - 1) * lh;
    this.wordsEl.style.transform = `translateY(${-shift}px)`;
    this.caret.style.left = left + "px";
    this.caret.style.top = (top - shift + lh * 0.2) + "px";
    this.iluminar();
  }
  siguienteCaracter() {
    const t = this.escrito[this.wi] || "", w = this.palabras[this.wi] || "";
    if (t !== w.slice(0, t.length)) return "⌫";
    return t.length >= w.length ? " " : w[t.length];
  }
  iluminar() {
    const kb = this.op.teclado; if (!kb) return;
    kb.querySelectorAll(".k.next").forEach(e => e.classList.remove("next"));
    if (this.fin) { if (this.op.dedo) this.op.dedo.textContent = ""; if (this.op.manos) pintarManos(kb); return; }
    const ch = this.siguienteCaracter();
    const ks = ch === "⌫" ? ["bk"] : teclasPara(ch);
    ks.forEach(k => kb.querySelector(`.k[data-k="${CSS.escape(k)}"]`)?.classList.add("next"));
    if (this.op.manos) pintarManos(kb, ks);
    if (this.op.dedo) {
      const principal = ks.find(k => !["shl", "shr", "altgr"].includes(k)) || ks[0];
      const d = DEDOS[DEDO_DE[principal]];
      const nombre = ch === " " ? "espacio" : ch === "⌫" ? "borrar" : ch;
      this.op.dedo.innerHTML = d ? `<span class="muestra" style="background:var(--f-${DEDO_DE[principal]})"></span>Siguiente: <b>${esc(nombre)}</b> · usa el <b>${esc(d.nombre)}</b>${ks.includes("shl") || ks.includes("shr") ? " + Mayús con la otra mano" : ""}${ks.includes("altgr") ? " + AltGr con el pulgar derecho" : ""}` : "";
    }
  }
  datos() {
    let c = 0;
    for (let i = 0; i < this.wi; i++) if (this.escrito[i] === this.palabras[i]) c += this.palabras[i].length + (this.sinEspacio.has(i) ? 0 : 1);
    const t = this.escrito[this.wi] || "", w = this.palabras[this.wi] || "";
    for (let j = 0; j < t.length; j++) if (t[j] === w[j]) c++;
    const ahora = this.tFin || (this.pausado ? this.tPausa : performance.now());
    const seg = this.empezado ? Math.max(0, ahora - this.t0 - this.msPausa) / 1000 : 0;
    const min = Math.max(seg / 60, 1 / 60);
    return {
      ppm: this.empezado ? Math.round(c / 5 / min) : 0,
      cpm: this.empezado ? Math.round(c / min) : 0,
      precision: this.pulsaciones ? Math.round(this.aciertos / this.pulsaciones * 100) : 100,
      segundos: seg,
      restante: this.op.modo === "tiempo" ? Math.max(0, this.op.dur - Math.floor(seg)) : null,
      progreso: this.op.modo === "texto" ? Math.round(this.wi / this.palabras.length * 100) : null,
      palabras: this.wi,
      correctos: c, // caracteres correctos (incluidos los espacios); lo usa el ranking
      fallos: this.pulsaciones - this.aciertos,
      limite: this.limite,
      pausa: this.huboPausa
    };
  }
  /* Prueba calificable: lo que queda escrito, palabra a palabra. «¬» = faltó el espacio detrás de esa palabra. */
  escritoTexto() {
    return this.palabras.slice(0, this.wi + 1).map((w, i) => (this.escrito[i] || "") + (this.sinEspacio.has(i) ? "¬" : "")).join(" ");
  }
  /* Segundos de escritura (sin contar las pausas) hasta ahora */
  segundosActivos() { return Math.max(0, (this.tFin || performance.now()) - this.t0 - this.msPausa) / 1000; }
  anotar(ok) { this.registro.push([this.segundosActivos(), ok]); if (!ok) this.falladas.add(this.wi); }
  /* Resumen de la prueba para la pantalla de resultado (solo en memoria, no se guarda):
     - serie: ppm (pulsaciones correctas / 5) de cada tramo de la prueba, con un máximo de 12 tramos
     - falladas: palabras en las que se pulsó alguna tecla errónea, aunque se corrigiera
     - lentas: palabras de 4 letras o más, sin errores, escritas a menos del 65 % de la velocidad propia */
  analisis() {
    const seg = this.op.modo === "tiempo" && this.datos().restante <= 0 ? this.op.dur : this.segundosActivos();
    const paso = [1, 2, 3, 5, 10, 15, 30, 60, 120, 300].find(p => seg / p <= 12) || Math.ceil(seg / 12);
    const n = Math.max(1, Math.round(seg / paso)), serie = [];
    for (let i = 0; i < n; i++) {
      const a = i * paso, b = i === n - 1 ? seg : a + paso;
      const c = this.registro.filter(([t, ok]) => ok && t >= a && (t < b || i === n - 1)).length;
      serie.push({ a, b, ppm: Math.round(c / 5 / Math.max(b - a, 0.5) * 60) });
    }
    const limpia = i => this.palabras[i].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    const unicas = l => { const v = new Set(); return l.filter(w => w && !v.has(w.toLowerCase()) && v.add(w.toLowerCase())); };
    const falladas = unicas([...this.falladas].filter(i => i < this.palabras.length).map(limpia));
    const ritmo = this.msPalabra.map((ms, i) => ms && this.escrito[i] === this.palabras[i] ? ms / (this.palabras[i].length + 1) : 0);
    const validos = ritmo.filter(Boolean).sort((x, y) => x - y), mediana = validos[validos.length >> 1] || 0;
    const lentas = validos.length < 8 ? [] : unicas(ritmo.map((r, i) => [r, i])
      .filter(([r, i]) => i > 0 && r > mediana / 0.65 && !this.falladas.has(i) && limpia(i).length >= 4)
      .sort((x, y) => y[0] - x[0]).map(([, i]) => limpia(i))).filter(w => !falladas.some(f => f.toLowerCase() === w.toLowerCase()));
    return { serie, falladas, lentas: lentas.slice(0, 5), pulsaciones: this.pulsaciones, errores: this.pulsaciones - this.aciertos, seg };
  }
  cambio() {
    if (this.btnParar) this.btnParar.disabled = !this.enMarcha();
    if (this.btnPausa) {
      this.btnPausa.disabled = !this.enMarcha();
      this.btnPausa.firstElementChild.textContent = this.pausado ? "Reanudar" : "Pausar";
      this.btnPausa.title = `${this.pausado ? "Reanudar" : "Pausar"} la prueba (${ATAJO_PAUSA})`;
      this.btnPausa.classList.toggle("on", this.pausado);
    }
    this.op.onCambio?.(this.datos());
  }
  empezar() {
    this.empezado = true; this.t0 = performance.now(); this.sheet.classList.add("typing");
    this.arrancarReloj();
    this.op.onEmpezar?.();
  }
  terminar() {
    if (this.fin) return;
    clearInterval(this.timer); this.fin = true; this.tFin = performance.now(); this.sheet.classList.remove("typing");
    const d = this.datos();
    if (this.op.modo === "tiempo" && d.restante <= 0) d.segundos = this.op.dur;
    this.cambio(); this.iluminar();
    this.aviso(this.op.examen ? "Prueba terminada" : this.limite ? "Ejercicio interrumpido: has superado el máximo de errores" : this.op.controles ? `Prueba finalizada. ${AVISO_OTRA}` : TACTIL ? "Ejercicio finalizado. Toca aquí para repetirlo" : "Ejercicio finalizado. Pulsa Esc o haz clic para repetirlo");
    this.op.onFin?.(d);
  }
  /* Curso: el aviso dice «pulsa una tecla para comenzar», así que cualquier tecla quita el aviso, pero el ejercicio
     no empieza (ni cuenta errores ni tiempo) hasta la primera letra del texto. Excepción: si tras una tecla errónea
     llega la segunda letra, es que ya se estaba escribiendo: se empieza con ese primer error, para no perder el hilo. */
  arranca(ch) {
    const w = this.palabras[0], antes = this.previa;
    this.hint.hidden = true;
    if (ch === " ") return false;
    this.previa = null;
    if (ch === w[0]) return true;
    if (antes && ch === w[1] && !ANDROID && !(typeof prefs === "function" && prefs().bloqueo)) { this.empezar(); this.escribir(antes); return true; }
    this.previa = ch;
    return false;
  }
  escribir(ch) {
    if (this.fin) return;
    if (this.pausado) this.reanudar();
    if (!this.empezado && this.op.inicioLibre && !this.arranca(ch)) return;
    if (!this.empezado) this.empezar();
    this.hint.hidden = true;
    const w = this.palabras[this.wi], t = this.escrito[this.wi] || "";
    /* Bloquear en el error (Ajustes): una tecla equivocada cuenta como error, pero no se escribe
       y el cursor no avanza hasta que se pulsa la correcta. */
    const bloqueo = typeof prefs === "function" && prefs().bloqueo && !this.op.examen; // en una prueba calificable todos escriben con la misma regla
    if (bloqueo && !(ch === " " && !t.length)) { // un espacio al principio de una palabra no hace nada, igual que sin bloqueo
      const correcto = ch === " " ? t === w : w[t.length] === ch;
      if (!correcto) {
        this.pulsaciones++; this.anotar(false); this.fallo();
        const pos = ch === " " ? t.length : (w[t.length] === undefined ? w.length : t.length);
        (this.marcas[this.wi] ||= {})[pos] = ch;
        this.pintarPalabra(this.wi);
        if (typeof sonarTecla === "function") sonarTecla(ch === " " && this.errPalabra ? "espacio" : "error");
        this.errPalabra = true;
        this.op.onTecla?.(ch === " " ? " " : (w[t.length] ?? ""), false);
        if (this.pasaLimite()) return;
        this.cambio(); return;
      }
    }
    if (ch === " ") {
      if (!t.length) return;
      /* Con todas las letras puestas, el espacio está bien pulsado aunque la palabra lleve un error, que ya se contó en su letra */
      this.pulsaciones++; const ok = t === w || t.length >= w.length; if (ok) this.aciertos++; this.anotar(ok);
      const ahoraS = this.segundosActivos(); this.msPalabra[this.wi] = (this.msPalabra[this.wi] || 0) + (ahoraS - this.tPalabra) * 1000; this.tPalabra = ahoraS;
      /* El error suena UNA vez: si ya sonó al fallar una letra de esta palabra, el espacio suena como una tecla normal */
      if (typeof sonarTecla === "function") sonarTecla(ok || this.errPalabra ? "espacio" : "error");
      this.errPalabra = false;
      if (!ok && t.length < w.length) (this.marcas[this.wi] ||= {})[t.length] = " "; // espacio antes de acabar la palabra
      this.op.onTecla?.(" ", ok);
      if (this.pasaLimite()) return;
      this.wi++; this.pintarPalabra(this.wi - 1);
      if (this.wi >= this.palabras.length) { this.terminar(); return; }
      if (this.wi + 100 > this.pintadas) this.pintarHasta(this.wi + LOTE_PALABRAS);
      if (this.op.modo === "tiempo" && this.op.generar && this.wi >= this.palabras.length - 40) this.anadirMas();
    } else {
      const esperado = w[t.length]; const ok = esperado === ch;
      this.pulsaciones++; this.anotar(ok); if (ok) this.aciertos++; else { this.fallo(); this.errPalabra = true; if (t.length < w.length) (this.marcas[this.wi] ||= {})[t.length] = ch; }
      if (typeof sonarTecla === "function") sonarTecla(ok ? "ok" : "error");
      this.op.onTecla?.(esperado ?? "", ok);
      if (this.pasaLimite()) return;
      if (t.length < w.length + 6) this.escrito[this.wi] = t + ch;
      this.reenganchar();
      this.pintarPalabra(this.wi);
      if (this.wi === this.palabras.length - 1 && this.escrito[this.wi] === this.palabras[this.wi] && !(this.op.modo === "tiempo" && this.op.generar)) {
        this.wi++; this.terminar(); return;
      }
      /* Portada: al llegar a la última letra se acaba aunque haya errores (no hay que adivinar que falta un espacio) */
      if (this.op.portada && this.wi === this.palabras.length - 1 && this.escrito[this.wi]?.length >= w.length) { this.wi++; this.terminar(); return; }
    }
    this.colocar(); this.cambio();
  }
  /* Un espacio olvidado (o cambiado por otra letra) dejaba el texto corrido una palabra: desde ahí todo salía mal
     hasta borrar lo escrito. Si lo tecleado de más es el principio de la palabra siguiente, se pasa a ella.
     El descuido cuenta como un solo error y no puntúa el espacio que falta. */
  reenganchar() {
    if (ANDROID) return; // sincronizarAndroid lleva la cuenta de las letras de cada palabra
    const w = this.palabras[this.wi], t = this.escrito[this.wi], sig = this.palabras[this.wi + 1];
    if (!sig || sig.length < 2) return;
    const n = Math.min(3, sig.length), ini = sig.slice(0, n);
    let queda, perdona;
    if (t.startsWith(w) && t.slice(w.length) === ini) { queda = w; perdona = n - 1; this.sinEspacio.add(this.wi); }   // «casapor»
    else if (t.startsWith(w) && t.slice(w.length + 1) === ini) { queda = t.slice(0, w.length + 1); perdona = n; }       // «casaxpor»
    // Ya iba una palabra por delante: solo en las pruebas, y solo si la anterior quedó mal
    else if (this.op.controles && n === 3 && t === ini && !w.startsWith(t[0]) && this.wi && this.escrito[this.wi - 1] !== this.palabras[this.wi - 1]) { queda = ""; perdona = n; }
    else return;
    this.escrito[this.wi] = queda; this.escrito[this.wi + 1] = ini;
    this.aciertos += perdona;
    this.registro.slice(-perdona).forEach(r => { r[1] = true; });
    delete this.marcas[this.wi + 1]; if (!queda) delete this.marcas[this.wi];
    this.tPalabra = this.segundosActivos(); this.errPalabra = false;
    this.pintarPalabra(this.wi); this.wi++;
    if (this.wi + 100 > this.pintadas) this.pintarHasta(this.wi + LOTE_PALABRAS);
  }
  /* Si hay un máximo de fallos y se supera, la ronda se corta */
  pasaLimite() {
    if (this.op.maxFallos == null || this.pulsaciones - this.aciertos <= this.op.maxFallos) return false;
    this.limite = true; this.pintarPalabra(this.wi); this.terminar(); return true;
  }
  anadirMas() {
    this.palabras.push(...this.op.generar().split(/\s+/).filter(Boolean));
    this.pintarHasta(this.wi + LOTE_PALABRAS);
  }
  borrar(todo) {
    if (this.fin) return;
    const t = this.escrito[this.wi] || "";
    if (t.length) { this.escrito[this.wi] = todo ? "" : t.slice(0, -1); this.pintarPalabra(this.wi); }
    else if (this.wi > 0 && this.escrito[this.wi - 1] !== this.palabras[this.wi - 1]) { this.wi--; this.pintarPalabra(this.wi); this.pintarPalabra(this.wi + 1); }
    this.colocar();
  }
  fallo() {
    const n = this.op.teclado?.querySelector(".k.next");
    if (n) { n.classList.add("miss"); setTimeout(() => n.classList.remove("miss"), 180); }
  }
  /* Android: el teclado agrupa las letras de cada palabra (composición) y solo las entrega al pulsar espacio,
     así que no se veía nada mientras se escribía. Aquí se compara el contenido del campo con lo último visto y se
     aplica la diferencia letra a letra. El campo no se vacía hasta reiniciar: vaciarlo confunde al teclado.
     espejo = [letra, si el motor la aceptó]; al borrar una letra que no se aceptó no se borra nada en el motor. */
  sincronizarAndroid() {
    const nuevo = [...this.inp.value], viejo = this.espejo;
    let i = 0; while (i < nuevo.length && i < viejo.length && nuevo[i] === viejo[i][0]) i++;
    while (viejo.length > i) { if (viejo.pop()[1]) this.borrar(); }
    for (const ch of nuevo.slice(i)) {
      const antes = this.wi + "|" + (this.escrito[this.wi] || "").length;
      this.escribir(ch);
      if (this.espejo !== viejo) return; // se ha reiniciado
      viejo.push([ch, antes !== this.wi + "|" + (this.escrito[this.wi] || "").length]);
    }
  }
  enlazar() {
    const inp = this.inp;
    if (ANDROID) inp.style.width = "100%"; // con 1 px de ancho, el cursor vuelve al principio al aceptar una palabra
    this.sheet.addEventListener("click", () => { if (this.fin) { this.pedirReinicio(); return; } if (this.pausado) { this.reanudar(); return; } this.enfocar(); });
    // Botones: no quitan el foco del área de escritura al pulsarlos con el ratón
    [this.btnParar, this.btnReini, this.btnPausa].forEach(b => b?.addEventListener("mousedown", e => e.preventDefault()));
    this.btnPausa?.addEventListener("click", () => this.alternarPausa());
    this.btnParar?.addEventListener("click", () => { this.parar(); this.enfocar(); });
    this.btnReini?.addEventListener("click", () => this.pedirReinicio());
    this.hintBtn?.addEventListener("click", e => { e.stopPropagation(); this.preparar(); });
    inp.addEventListener("focus", () => { if (!this.fin && !this.pausado) this.hint.hidden = true; if (!this.empezado) this.encuadrar(); });
    // En el móvil, al abrirse el teclado la ventana visible se encoge: se vuelve a encuadrar
    window.visualViewport?.addEventListener("resize", () => {
      if (document.activeElement !== inp || this.fin || this.empezado) return; // nunca se mueve mientras se escribe
      clearTimeout(this.tEnc); this.tEnc = setTimeout(() => this.encuadrar(), 150);
    });
    // Al salir del área de escritura, la prueba se pausa de verdad (antes el reloj seguía corriendo)
    inp.addEventListener("blur", () => {
      if (this.fin || this.destruido) return;
      if (this.op.examen && this.empezado) { this.aviso("El tiempo sigue corriendo. Haz clic aquí o pulsa una tecla para continuar"); return; }
      if (this.enMarcha()) this.pausar("porque has salido del área de escritura");
      else this.aviso(AVISO_INICIO(this.op));
    });
    inp.addEventListener("keydown", e => {
      if (e.key === "Backspace") { e.preventDefault(); this.borrar(e.ctrlKey || e.altKey); }
      else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.pedirReinicio(); return; }
      else if (e.key === "Escape") { e.preventDefault(); this.teclaEsc(); return; }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") { e.preventDefault(); if (this.op.controles) this.alternarPausa(); return; }
      else if (e.key === "Tab") {
        // Con botones, Tab no saca el foco mientras se escribe (un Tab sin querer no estropea la prueba);
        // con la prueba parada o sin empezar, Tab funciona normal para llegar a los botones.
        // En el curso (sin botones) Tab sale del área de escritura con normalidad: nada de trampas de teclado.
        if (this.op.controles && this.enMarcha()) e.preventDefault();
        return;
      }
      const kb = this.op.teclado; if (!kb) return;
      const k = e.key === "Backspace" ? "bk" : e.key === "Shift" ? (e.code === "ShiftRight" ? "shr" : "shl") : e.key === "Dead" ? "´" : e.key.toLowerCase();
      const el = kb.querySelector(`.k[data-k="${CSS.escape(k)}"]`);
      if (el) { el.classList.add("press"); setTimeout(() => el.classList.remove("press"), 110); }
    });
    if (this.op.examen) ["paste", "drop"].forEach(t => inp.addEventListener(t, e => e.preventDefault()));
    inp.addEventListener("input", e => {
      if (ANDROID) { this.sincronizarAndroid(); return; }
      if (e.isComposing || e.inputType === "insertCompositionText") return;
      for (const ch of (e.data || inp.value)) this.escribir(ch);
      inp.value = "";
    });
    inp.addEventListener("compositionend", e => { if (ANDROID) return; for (const ch of (e.data || "")) this.escribir(ch); inp.value = ""; });
  }
}
