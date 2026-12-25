/* =========================================================
   JUEGOS: base común + Lluvia de palabras y Teclas relámpago
   Cada juego se registra en JUEGOS (los infantiles están en
   juego-cantina.js, juego-dibujo.js, juego-tren.js y juego-carrera.js).

   Un juego es un objeto con:
     t, d          título y descripción (pantalla inicial)
     record(v)     texto del récord guardado en P().juegos[clave]
     hud()         HTML del marcador superior
     empezar()     prepara la partida (se llama al pulsar Comenzar)
     paso(dt)      un fotograma; dt en segundos (no se llama en pausa)
     tecla(ch)     un carácter escrito
     borrar()      Retroceso (opcional) · intro() Enter (opcional)
     opciones()    HTML extra en la pantalla inicial (opcional)
     opcion(btn)   clic en un botón [data-op] de esa pantalla (opcional)
     escrito       false = oculta la barra inferior de texto escrito
   Teclado: Esc pausa, Enter continúa, salir del área de juego también pausa.
   ========================================================= */
let juego = { tipo: "cantina", activo: false, pausa: false };
const JUEGOS = {};
const menosMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Color pastel del dedo que pulsa una letra (á→a, ñ se queda) */
const baseLetra = ch => { const l = ch.toLowerCase(); return l === "ñ" ? l : l.normalize("NFD")[0]; };
const colorDedo = ch => `var(--f-${DEDO_DE[baseLetra(ch)] || "pu"})`;

/* Juego abierto desde el curso (?hasta=1-6): solo salen las teclas aprendidas hasta ese nivel, al ritmo de ese nivel.
   Al ser más fácil, no cuenta para el récord. */
const JUEGO_CURSO = (() => {
  const l = nivelPorId(new URLSearchParams(location.search).get("hasta"));
  if (!l || !JUEGO_TRAS[l.id] || document.body.dataset.juego !== JUEGO_TRAS[l.id]) return null;
  const letras = [...l.conj].filter(esLetra);
  return { nivel: l, letras, propias: [...l.k].filter(esLetra), ritmo: Math.min(1, Math.max(.3, l.ppm / 25)) };
})();
function pieJuegoCurso() {
  const p = progreso(), sig = NIVELES[JUEGO_CURSO.nivel.g] || JUEGO_CURSO.nivel;
  return `<p class="j-curso"><a href="/curso-mecanografia${enlaceNivel(sig, p)}">Seguir con el curso: ${esc(sig.t)}</a></p>`;
}

function pararJuego() {
  juego.activo = false; juego.pausa = false;
  cancelAnimationFrame(juego.raf);
}
function marcarMejores() {
  const j = P().juegos;
  document.querySelectorAll("[data-best]").forEach(el => {
    const g = JUEGOS[el.dataset.best], v = j[el.dataset.best];
    el.textContent = g && v ? g.record(v) : "";
  });
}
function elegirJuego(tipo) {
  if (!JUEGOS[tipo]) return;
  juego.tipo = tipo;
  $("jSel").querySelectorAll(".jcard").forEach(x => x.classList.toggle("on", x.dataset.j === tipo));
  prepararJuego();
}
RUTAS.juegos = () => {
  marcarMejores();
  const q = new URLSearchParams(location.search).get("juego") || document.body.dataset.juego; // páginas propias de cada juego
  // En la lista de juegos no hay ninguno abierto: cada tarjeta lleva a su página
  $("jArea").hidden = !(q && JUEGOS[q]);
  if ($("jArea").hidden) { $("jSel").querySelectorAll(".jcard").forEach(x => x.classList.remove("on")); return; }
  if (q && JUEGOS[q]) elegirJuego(q); else elegirJuego(juego.tipo);
};
function prepararJuego(resultado) {
  pararJuego();
  const g = JUEGOS[juego.tipo], clave = juego.tipo, best = P().juegos[clave];
  $("jArea").dataset.juego = clave;
  $("jCampo").innerHTML = ""; $("jEscrito").innerHTML = "&nbsp;";
  $("jEscrito").hidden = g.escrito === false;
  $("jHud").innerHTML = g.hud();
  const extra = g.opciones ? g.opciones() : "", enCurso = JUEGO_CURSO && clave === JUEGO_TRAS[JUEGO_CURSO.nivel.id];
  $("jTapa").innerHTML = resultado
    ? `<h2>${resultado.titulo}</h2><div class="j-res">${resultado.texto}</div>${extra}<button class="btn big" id="jEmpezar">Jugar de nuevo</button>${enCurso ? pieJuegoCurso() : ""}${resultado.pie || ""}`
    : enCurso ? `<h2>${g.t}</h2><p>${clave === "lluvia" ? "Escribe cada palabra antes de que toque el suelo." : "Aparece una letra: púlsala con su dedo. Tienes 30 segundos."} Solo salen las teclas que ya has aprendido: <b>${esc(JUEGO_CURSO.letras.join(" ").toUpperCase())}</b></p><button class="btn big" id="jEmpezar">Comenzar</button>${pieJuegoCurso()}`
    : `${dibujoJuego(clave)}${document.body.dataset.juego ? "" : `<h2>${g.t}</h2>`}<p>${g.d}</p>${best ? `<p class="j-res">${g.record(best)}</p>` : ""}${extra}<button class="btn big" id="jEmpezar">Comenzar</button>`;
  $("jTapa").classList.toggle("j-portada", !resultado);
  $("jTapa").hidden = false;
}
/* Portada del juego: el mismo dibujo de su tarjeta, en grande */
function dibujoJuego(clave) {
  const d = $("jSel").querySelector(`[data-j="${clave}"] .jico`);
  return d ? d.outerHTML.replace("jico", "jico j-dibujo") : "";
}
const PAGINA_JUEGO = { tren: "/juego-tren-de-las-letras", cantina: "/juego-cantina-de-los-monstruos", dibujo: "/juego-dibujo-escondido", carrera: "/juego-carrera-de-mecanografia", lluvia: "/juego-lluvia-de-palabras", teclas: "/juego-teclas-relampago" };
$("jSel").addEventListener("click", e => {
  const b = e.target.closest(".jcard"); if (!b) return;
  if (b.dataset.j !== document.body.dataset.juego) { location.href = PAGINA_JUEGO[b.dataset.j]; return; }
  $("jArea").scrollIntoView({ block: "nearest", behavior: "smooth" });
});
$("jArea").addEventListener("click", e => {
  const id = e.target.closest("button")?.id;
  if (id === "jEmpezar") { empezarJuego(); return; }
  if (id === "jSeguir") { reanudarJuego(); return; }
  if (id === "jSalir") { prepararJuego(); $("jEmpezar").focus({ preventScroll: true }); return; }
  const op = e.target.closest("[data-op]");
  if (op && JUEGOS[juego.tipo].opcion) { JUEGOS[juego.tipo].opcion(op); return; }
  if (juego.activo && !juego.pausa) $("jInp").focus({ preventScroll: true });
});
function bucleJuego(ts) {
  if (!juego.activo) return;
  const dt = juego.t0 ? Math.min(0.05, (ts - juego.t0) / 1000) : 0; juego.t0 = ts;
  if (!juego.pausa) JUEGOS[juego.tipo].paso?.(dt);
  if (juego.activo) juego.raf = requestAnimationFrame(bucleJuego);
}
function empezarJuego() {
  $("jTapa").hidden = true;
  $("jInp").value = ""; espejoJ = ""; $("jInp").focus({ preventScroll: true });
  if (TACTIL) $("jArea").scrollIntoView({ block: "start" }); // el teclado del móvil tapa media pantalla: el juego sube arriba
  Object.assign(juego, { activo: true, pausa: false, t0: 0, puntos: 0, buffer: "", aciertos: 0, errores: 0 });
  $("jHud").innerHTML = JUEGOS[juego.tipo].hud();
  $("jCampo").innerHTML = ""; $("jEscrito").innerHTML = "&nbsp;";
  medirInicio("juego-empezado", juego.tipo, { juego: juego.tipo });
  JUEGOS[juego.tipo].empezar();
  if (juego.activo) juego.raf = requestAnimationFrame(bucleJuego);
}
function pausarJuego() {
  if (!juego.activo || juego.pausa) return;
  juego.pausa = true;
  $("jTapa").classList.remove("j-portada");
  $("jTapa").innerHTML = `<h2>Pausa</h2><p>El juego está detenido. Pulsa Continuar o la tecla Enter para seguir.</p><div class="j-botones"><button class="btn big" id="jSeguir">Continuar</button><button class="btn ghost" id="jSalir">Salir del juego</button></div>`;
  $("jTapa").hidden = false;
  $("jSeguir").focus({ preventScroll: true });
  anunciar("Juego en pausa");
}
function reanudarJuego() {
  if (!juego.activo || !juego.pausa) return;
  juego.pausa = false; juego.t0 = 0;
  $("jTapa").hidden = true;
  $("jInp").focus({ preventScroll: true });
}
/* opciones: { sinRecord: true } si el juego guarda su propio récord */
function finJuego(titulo, valor, texto, opciones = {}) {
  pararJuego();
  const p = P(), clave = juego.tipo, ant = p.juegos[clave] || 0;
  const mejora = !opciones.sinRecord && !JUEGO_CURSO && valor > ant;
  if (mejora) p.juegos[clave] = valor;
  if (!p.dias.includes(hoy())) p.dias.push(hoy());
  guardar(); comprobarLogros(); marcarMejores();
  medir("juego-terminado", Object.assign({ juego: clave, puntos: valor }, JUEGO_CURSO ? { curso: JUEGO_CURSO.nivel.id } : {}));
  prepararJuego({ titulo: mejora && ant ? "Nuevo récord" : titulo, texto, pie: logrosResultado("juegos") });
  $("jEmpezar").focus({ preventScroll: true }); // el foco no se pierde al terminar la partida
  anunciar(`${$("jTapa").querySelector("h2").textContent}. ${$("jTapa").querySelector(".j-res")?.textContent || ""}`);
}
function marcaMal(el) { el.classList.remove("mal"); void el.offsetWidth; el.classList.add("mal"); setTimeout(() => el.classList.remove("mal"), 220); }

/* ---------- Lluvia de palabras ---------- */
const PAL_JUEGO = (JUEGO_CURSO ? palabrasCon(JUEGO_CURSO.letras.join("")) : PALABRAS).filter(w => w.length >= 3 && w.length <= 9);
JUEGOS.lluvia = {
  t: "Lluvia de palabras",
  d: "Las palabras caen desde arriba. Escríbelas antes de que toquen el suelo. Si no consigues escribir tres a tiempo, la partida termina. Cada 8 palabras aumenta el nivel.",
  record: v => `Tu récord: ${v} puntos`,
  hud: () => `<span>Puntos <b id="jPuntos">0</b></span><span>Vidas <b id="jVidas">♥♥♥</b></span><span>Nivel <b id="jNivel">1</b></span>`,
  empezar() { Object.assign(juego, { caen: [], vidas: 3, nivel: 1, espera: 99 }); },
  paso(dt) {
    const campo = $("jCampo"), H = campo.clientHeight;
    const lento = JUEGO_CURSO ? JUEGO_CURSO.ritmo : 1, vel = (26 + juego.nivel * 9) * lento, cada = Math.max(0.65, 2.3 - juego.nivel * 0.17) / lento;
    juego.espera += dt;
    if (juego.espera > cada || !juego.caen.length) {
      juego.espera = 0;
      let txt; do { txt = azar(PAL_JUEGO); } while (juego.caen.some(c => c.txt === txt));
      const el = document.createElement("span"); el.className = "cae"; el.textContent = txt;
      el.style.left = (4 + Math.random() * 72) + "%";
      campo.appendChild(el);
      juego.caen.push({ txt, el, y: -10 });
    }
    for (const c of [...juego.caen]) {
      c.y += vel * dt; c.el.style.transform = `translateY(${c.y}px)`;
      if (c.y > H - 34) {
        c.el.remove(); juego.caen.splice(juego.caen.indexOf(c), 1);
        juego.vidas--; $("jVidas").textContent = "♥".repeat(juego.vidas) + "♡".repeat(3 - juego.vidas);
        $("jCampo").classList.add("golpe"); setTimeout(() => $("jCampo").classList.remove("golpe"), 250);
        if (juego.caen.every(x => !x.txt.startsWith(juego.buffer))) juego.buffer = "";
        if (juego.vidas <= 0) { finJuego("Fin de la partida", juego.puntos, `<b>${juego.puntos}</b> ${juego.puntos === 1 ? "punto" : "puntos"} · ${pl(juego.aciertos, "palabra")} · nivel ${juego.nivel}`); return; }
      }
    }
    pintarLluvia();
  },
  tecla(ch) { letraLluvia(ch.toLowerCase()); },
  borrar() { juego.buffer = juego.buffer.slice(0, -1); pintarLluvia(); },
  intro() { letraLluvia(" "); }
};
function objetivoLluvia() {
  const c = juego.caen.filter(x => juego.buffer && x.txt.startsWith(juego.buffer));
  return c.sort((a, b) => b.y - a.y)[0];
}
function pintarLluvia() {
  const o = objetivoLluvia();
  for (const c of juego.caen) {
    const html = c === o ? `<u>${esc(juego.buffer)}</u>${esc(c.txt.slice(juego.buffer.length))}` : esc(c.txt);
    if (c.el.dataset.h !== html) { c.el.innerHTML = html; c.el.dataset.h = html; }
    c.el.classList.toggle("obj", c === o);
  }
  $("jEscrito").innerHTML = juego.buffer ? esc(juego.buffer) : "&nbsp;";
}
function letraLluvia(ch) {
  if (ch === " ") { juego.buffer = ""; pintarLluvia(); return; }
  const nb = juego.buffer + ch;
  if (!juego.caen.some(c => c.txt.startsWith(nb))) { juego.errores++; sonarTecla("error"); marcaMal($("jEscrito")); return; }
  sonarTecla("ok");
  juego.buffer = nb;
  const hecho = juego.caen.find(c => c.txt === nb);
  if (hecho) {
    hecho.el.classList.add("pum"); setTimeout(() => hecho.el.remove(), 180);
    juego.caen.splice(juego.caen.indexOf(hecho), 1);
    juego.puntos += hecho.txt.length * 10 * juego.nivel; juego.aciertos++; juego.buffer = "";
    if (juego.aciertos % 8 === 0) juego.nivel++;
    $("jPuntos").textContent = juego.puntos; $("jNivel").textContent = juego.nivel;
  }
  pintarLluvia();
}

/* ---------- Teclas relámpago ---------- */
const LETRAS_JUEGO = "asdfghjklñqwertyuiopzxcvbnm";
JUEGOS.teclas = {
  t: "Teclas relámpago",
  d: "Aparece una letra: púlsala lo más rápido posible. Tienes 30 segundos. Ideal para aprender dónde está cada tecla.",
  record: v => `Tu récord: ${v} aciertos`,
  hud: () => `<span>Aciertos <b id="jPuntos">0</b></span><span>Tiempo <b id="jVidas">30</b></span>`,
  empezar() { juego.resta = 30; juego.letra = ""; nuevaLetra(); },
  paso(dt) {
    juego.resta -= dt;
    const r = Math.max(0, Math.ceil(juego.resta));
    if ($("jVidas").textContent != r) $("jVidas").textContent = r;
    if (juego.resta <= 0) {
      const tot = juego.aciertos + juego.errores, acc = tot ? Math.round(juego.aciertos / tot * 100) : 0;
      finJuego("Tiempo agotado", juego.aciertos, `<b>${juego.aciertos}</b> aciertos · ${acc} % de precisión`);
    }
  },
  tecla(ch) {
    if (ch.toLowerCase() === juego.letra) { juego.aciertos++; sonarTecla("ok"); $("jPuntos").textContent = juego.aciertos; nuevaLetra(); }
    else if (ch !== " ") { juego.errores++; sonarTecla("error"); $("jCampo").classList.add("golpe"); setTimeout(() => $("jCampo").classList.remove("golpe"), 200); }
  }
};
function nuevaLetra() {
  // En el curso, la mitad de las veces sale una tecla de las últimas aprendidas
  let l; do { l = azar(!JUEGO_CURSO ? [...LETRAS_JUEGO] : Math.random() < .5 ? JUEGO_CURSO.propias : JUEGO_CURSO.letras); } while (l === juego.letra);
  juego.letra = l;
  $("jCampo").innerHTML = `<div class="letra-grande">${l.toUpperCase()}</div><p class="letra-dedo">${esc(DEDOS[DEDO_DE[l]].nombre)}</p>`;
}

/* ---------- Entrada de teclado de los juegos ---------- */
const inpJ = $("jInp");
function teclaJuego(ch) { if (juego.activo && !juego.pausa) JUEGOS[juego.tipo].tecla(ch); }
inpJ.addEventListener("keydown", e => {
  if (!juego.activo) return;
  const g = JUEGOS[juego.tipo];
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); pausarJuego(); return; }
  if (juego.pausa) return;
  if (e.key === "Backspace") { e.preventDefault(); g.borrar?.(); }
  if (e.key === "Enter") { e.preventDefault(); g.intro?.(); }
});
/* Android agrupa las letras de cada palabra y no las da por escritas hasta el espacio: se compara el campo
   con lo que ya se había enviado al juego (espejoJ) y cada letra cuenta en cuanto aparece */
let espejoJ = "";
function sincronizarJuegoAndroid() {
  const nuevo = inpJ.value;
  let i = 0; while (i < nuevo.length && nuevo[i] === espejoJ[i]) i++;
  for (let k = espejoJ.length; k > i; k--) if (juego.activo && !juego.pausa) JUEGOS[juego.tipo].borrar?.();
  espejoJ = nuevo;
  for (const ch of nuevo.slice(i)) teclaJuego(ch);
}
inpJ.addEventListener("input", e => {
  if (ANDROID) { sincronizarJuegoAndroid(); return; }
  if (e.isComposing || e.inputType === "insertCompositionText") return;
  for (const ch of (e.data || inpJ.value)) teclaJuego(ch);
  inpJ.value = "";
});
inpJ.addEventListener("compositionend", e => { if (ANDROID) return; for (const ch of (e.data || "")) teclaJuego(ch); inpJ.value = ""; });
/* Salir del área de juego (Tab, clic fuera, otra pestaña, una ventana de ajustes) pausa la partida */
inpJ.addEventListener("blur", () => setTimeout(() => { if (juego.activo && !juego.pausa && document.activeElement !== inpJ) pausarJuego(); }, 0));
document.addEventListener("visibilitychange", () => { if (document.hidden) pausarJuego(); });
document.addEventListener("keydown", e => {
  if (vistaActual !== "juegos" || hayModal() || $("jArea").hidden) return;
  const enBoton = document.activeElement?.tagName === "BUTTON";
  if (juego.activo && juego.pausa && e.key === "Escape") { e.preventDefault(); reanudarJuego(); return; }
  if (juego.activo && juego.pausa && e.key === "Enter" && !enBoton) { e.preventDefault(); reanudarJuego(); return; }
  if (!juego.activo && e.key === "Enter" && !$("jTapa").hidden && !enBoton) { empezarJuego(); e.preventDefault(); return; }
  if (juego.activo && !juego.pausa && document.activeElement !== inpJ && e.key.length === 1) inpJ.focus({ preventScroll: true });
});
