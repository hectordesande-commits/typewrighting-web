/* =========================================================
   PRUEBA DE LA PORTADA
   Una frase corta que se escribe en la propia portada, sin elegir nada
   ni cambiar de página. Al acabar se ve la velocidad y UN siguiente paso:
     - teclado y menos de PPM_PORTADA (o mucha imprecisión): el curso
     - teclado y más velocidad: el test de 1 minuto
     - móvil o tableta: el test de 1 minuto, y enviarse el enlace al ordenador
   No se guarda en estadísticas, récords ni logros: una frase es una muestra
   demasiado corta. Eventos de Umami: portada-empezada, portada-terminada
   y portada-siguiente {destino}.
   ========================================================= */
/* Sin tildes, mayúsculas ni signos: se pueden escribir con cualquier teclado y nivel */
const FRASES_PORTADA = [
  "cada tarde el gato vuelve a casa por el mismo tejado",
  "con un poco de calma los dedos aprenden solos el camino",
  "hoy me siento a escribir y dejo el reloj para luego"
];
const PPM_PORTADA = 40; // lo habitual con mecanografía es 40-60 (preguntas frecuentes de la portada)
let fraseN = 0, finPortadaT = -1e9;

function iniciarPortada() {
  if (motor) motor.destruir();
  const caja = $("hpCaja"), res = $("hpRes");
  caja.hidden = false; res.hidden = true;
  $("hpAyuda").textContent = TACTIL ? "Toca la frase y escríbela. Verás tu velocidad al terminar." : "Escribe esta frase. El tiempo empieza con la primera letra.";
  motor = new Escritura({
    cont: $("hpMotor"), teclado: $("kbHero"), dedo: $("hpDedo"), modo: "texto",
    texto: FRASES_PORTADA[fraseN % FRASES_PORTADA.length],
    portada: true, // ver motor.js (acaba aunque la última palabra tenga errores) y app.js (teclas fuera del recuadro)
    onReinicio: () => { caja.hidden = false; res.hidden = true; },
    onEmpezar: () => medirInicio("portada-empezada", "", { tactil: TACTIL }),
    onFin: finPortada
  });
}

function finPortada(d) {
  medir("portada-terminada", { ppm: d.ppm, precision: d.precision, tactil: TACTIL });
  const impreciso = d.precision < 85, cursoHecho = nivelesHechos(progreso()) > 0;
  const test = { a: "/test-de-mecanografia-1-minuto", b: "Hacer el test de 1 minuto", id: "test" };
  const curso = cursoHecho ? { a: `/curso-mecanografia${enlaceNivel(nivelActual(P()))}`, b: "Continuar el curso", id: "curso" }
    : { a: "/curso-mecanografia#primera-leccion", b: "Empezar la primera lección", id: "curso" };
  let sig, txt;
  if (TACTIL) {
    sig = test;
    txt = "Es tu velocidad con el teclado táctil. El curso para escribir con todos los dedos necesita un teclado físico: ábrelo en un ordenador.";
  } else if (impreciso || d.ppm < PPM_PORTADA) {
    sig = curso;
    txt = (impreciso ? "Con tantos errores conviene ganar precisión antes que velocidad. " : "Con mecanografía es habitual llegar a 40-60 palabras por minuto. ")
      + (cursoHecho ? "Sigue donde lo dejaste." : "La primera lección dura unos 5 minutos y enseña qué dedo va en cada tecla.");
  } else {
    sig = test;
    txt = "Vas a buen ritmo, pero una frase es una muestra corta. El test de 1 minuto da una medida más fiable y después puedes retar a un amigo.";
  }
  const res = $("hpRes");
  res.innerHTML = `<h2 tabindex="-1">Tu resultado</h2>
    <div class="res-nums"><div class="stat"><b>${d.ppm}</b><span>palabras por minuto</span></div><div class="stat"><b>${d.precision} %</b><span>precisión</span></div></div>
    <p>${txt}</p>
    <div class="res-btns"><a class="btn" href="${sig.a}" data-hp="${sig.id}">${sig.b}</a><button type="button" class="btn ghost" data-hp="otra">Otra frase</button></div>
    ${TACTIL ? `<button type="button" class="enlace hp-enviar" data-hp="enviar">${navigator.share ? "Enviarme el enlace para abrirlo en el ordenador" : "Copiar el enlace para abrirlo en el ordenador"}</button>` : ""}`;
  $("hpCaja").hidden = true; res.hidden = false;
  /* El foco va al título y no al botón: así una tecla de más (espacio, Intro) no activa nada */
  res.querySelector("h2").focus({ preventScroll: true });
  anunciar(`${d.ppm} palabras por minuto y ${d.precision} % de precisión.`);
  finPortadaT = performance.now();
  if (res.getBoundingClientRect().top < 0) res.scrollIntoView({ block: "start" }); // móvil: al cerrarse el teclado
}

/* Quien termina suele pulsar espacio o Intro por costumbre: durante un segundo y medio no bajan la página ni activan nada */
document.addEventListener("keydown", e => {
  if ((e.key === " " || e.key === "Enter") && performance.now() - finPortadaT < 1500) e.preventDefault();
}, true);
$("hpRes")?.addEventListener("click", async e => {
  const b = e.target.closest("[data-hp]"); if (!b) return;
  const q = b.dataset.hp;
  if (q === "otra") { fraseN++; iniciarPortada(); motor.enfocar(); return; }
  if (q !== "enviar") { medir("portada-siguiente", { destino: q }); return; }
  if (await enviarCurso()) medir("portada-siguiente", { destino: "enviar" });
});
/* Enviarse o copiar el enlace del curso para abrirlo en el ordenador (portada y aviso de teclado físico del curso) */
async function enviarCurso() {
  const url = "https://www.typewrighting.es/curso-mecanografia";
  try {
    if (navigator.share) await navigator.share({ title: "Curso de mecanografía gratis", url });
    else { await navigator.clipboard.writeText(url); aviso("Enlace copiado"); }
    return true;
  } catch (x) { if (x.name !== "AbortError") aviso("No se ha podido compartir. La dirección es typewrighting.es"); }
  return false;
}
