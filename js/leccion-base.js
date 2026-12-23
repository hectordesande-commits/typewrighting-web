/* =========================================================
   PRIMERA LECCIÓN (#primera-leccion): qué es la mecanografía, cómo sentarse y qué dedo va en cada tecla
   - Usa la pantalla de explicación del curso (#lecUnidad). Se puede poner como tarea con la ref "base".
   - Al terminar se anota en p.curso3.base, así que viaja con el progreso y la ve el profesor.
   - La web no puede saber qué dedo pulsa cada tecla. El paso 4 lo fuerza: con F y J mantenidas por los
     índices, las demás teclas hay que pulsarlas con otros dedos.
   ========================================================= */
const LB_FILA = ["f", "j", "d", "k", "s", "l", "a", "ñ"];
const LB_RETO = ["d", "k", "s", "l", "a", "ñ"];
const LB_SERIE = [..."fj dk sl añ jf kd ls ña fdsa jklñ"];
const LB_CODIGO = { f: "KeyF", j: "KeyJ", d: "KeyD", k: "KeyK", s: "KeyS", l: "KeyL", a: "KeyA", "ñ": "Semicolon", " ": "Space" };
const LB_TEST = [
  ["¿Con qué dedo se pulsa la S?", ["Con el índice", "Con el anular", "Con el que pille más cerca"], 1, "La S es del anular izquierdo. Los índices se quedan en F y J."],
  ["No recuerdas dónde está una letra. ¿Qué haces?", ["Miro el teclado", "Miro el dibujo de la pantalla"], 1, "El dibujo de la pantalla marca la tecla y el dedo. Si miras tus manos, nunca aprenderás la posición."],
  ["Con todos los dedos vas más lento que antes. ¿Qué haces?", ["Vuelvo a mis dos dedos", "Sigo despacio, sin fallar"], 1, "Ir más lento al principio es normal. Si vuelves a los dos dedos, empiezas de cero cada vez."]
];
let LB = null, lbAviso = null;
const lbNombre = t => t === " " ? "el espacio" : `la ${t.toUpperCase()}`;
const lbDedo = t => t === " " ? "un pulgar" : `el ${DEDOS[DEDO_DE[t]].nombre}`;
const lbEs = (e, t) => e.code === LB_CODIGO[t] || e.key.toLowerCase() === t;
const lbSiguiente = (txt, listo = true) => `<div class="res-btns">${LB.paso ? `<button class="btn ghost" data-lb="atras">Atrás</button>` : ""}<button class="btn" data-lb="sigue"${listo ? "" : " disabled"}>${txt} <kbd>Intro</kbd></button></div>`;
const lbFigura = t => `<figure class="ex-fig lb-fig"><div class="lb-manos">${manosSVG(new Set(t ? [DEDO_DE[t]] : Object.keys(DEDOS)))}</div><div class="kb dedos mini ex-kb" aria-hidden="true"></div></figure>`;
const LB_PASOS = [
  { t: "Qué es la mecanografía", html: () => `
      <p class="ex-breve">Es escribir con todos los dedos y sin mirar el teclado.</p>
      <div class="lb-dos"><div class="card"><h3>Con dos dedos</h3><p>Los índices recorren todo el teclado. Tienes que buscar cada letra con la vista, así que miras al teclado, a la pantalla y otra vez al teclado.</p></div>
      <div class="card"><h3>Con todos los dedos</h3><p>Cada dedo se encarga de unas pocas teclas y siempre vuelve al mismo sitio. La mano aprende el camino y la vista se queda en la pantalla.</p></div></div>
      <p><b>Al principio irás más lento que ahora.</b> Es normal: estás cambiando una costumbre. En este curso importa más usar el dedo correcto que ir rápido.</p>${lbSiguiente("Siguiente")}` },
  { t: "Siéntate bien", html: () => `
      <p class="ex-breve">Colócate y marca cada punto cuando lo tengas.</p>
      <div class="lb-lista">${["La espalda apoyada en el respaldo y los pies en el suelo.", "El teclado justo delante de ti, no a un lado.", "Los codos doblados y cerca del cuerpo.", "Las muñecas rectas, sin apoyar el peso en la mesa.", "La vista en la pantalla."].map(x => `<label><input type="checkbox"> <span>${x}</span></label>`).join("")}</div>${lbSiguiente("Siguiente", false)}` },
  { t: "Encuentra la F y la J sin mirar", teclas: ["f", "j", "f", "j"], html: () => `
      <p class="ex-breve">La F y la J tienen una rayita en relieve. Sirve para colocar las manos a ciegas.</p>
      <p>Mira a la pantalla y busca las rayitas con la yema de los dedos índices. Cuando las notes, pulsa.</p>
      <p class="lb-orden" id="lbOrden" role="status"></p>${lbFigura("f")}${lbSiguiente("Siguiente", false)}` },
  { t: "Un dedo para cada tecla", ancla: true, teclas: LB_RETO, html: () => `
      <p class="ex-breve">Pon los índices en F y J y deja caer los demás dedos al lado, uno en cada tecla.</p>
      <p><b>Reto:</b> mantén pulsadas la F y la J con los índices. Sin soltarlas, pulsa la tecla que se pide. Como los índices están ocupados, tendrás que usar los otros dedos.</p>
      <p class="lb-orden" id="lbOrden" role="status"></p>${lbFigura("d")}
      <p class="nota" id="lbPlanB" hidden>Algunos teclados no detectan tres teclas a la vez. Si el tuyo no responde, <button class="enlace" data-lb="sin-ancla">haz el reto sin mantener F y J</button>, con los índices apoyados encima.</p>${lbSiguiente("Siguiente", false)}` },
  { t: "Pulsa y vuelve a tu sitio", teclas: LB_SERIE, html: () => `
      <p class="ex-breve">Pulsa cada tecla con su dedo. Los demás no se levantan de su sitio.</p>
      <p>El espacio se pulsa con un pulgar. No hay prisa: aquí no se mide la velocidad.</p>
      <p class="lb-orden" id="lbOrden" role="status"></p><div class="barra barra-ej" aria-hidden="true"><i id="lbBarra" style="width:0"></i></div>${lbFigura("f")}${lbSiguiente("Siguiente", false)}` },
  { t: "Tres preguntas antes de empezar", html: () => `
      ${LB_TEST.map(([q, ops], i) => `<fieldset class="lb-preg" data-i="${i}"><legend>${i + 1}. ${q}</legend><div class="res-btns">${ops.map((o, j) => `<button class="btn ghost" type="button" data-lb="resp" data-j="${j}">${o}</button>`).join("")}</div><p role="status"></p></fieldset>`).join("")}${lbSiguiente("Terminar la lección", false)}` }
];
function pantallaBase() {
  LB = { paso: 0, i: 0, abajo: new Set(), ancla: true, ini: Date.now(), max: 0, bien: new Set() };
  $("lecIntro").hidden = true;
  $("lecTitulo").textContent = "Primera lección: coloca los dedos";
  pintarPasoBase();
}
function pintarPasoBase() {
  const s = LB_PASOS[LB.paso], hecho = LB.paso < LB.max; // un paso ya superado se puede volver a ver sin repetirlo
  LB.i = 0; LB.abajo.clear(); LB.ancla = !!s.ancla; LB.bien.clear(); clearTimeout(lbAviso);
  $("lecMiga").textContent = `Curso · Antes de empezar${etiquetaTarea("base")}`;
  $("lecMeta").innerHTML = `<div class="reglas-chips"><span>Paso <b>${LB.paso + 1}</b> de ${LB_PASOS.length}</span><span>Unos <b>5</b> min en total</span></div>`;
  const el = $("lecUnidad");
  el.innerHTML = `${LB.paso === 0 || s.teclas ? avisoTeclado() : ""}<h2 class="lb-tit" tabindex="-1">${s.t}</h2>${s.html()}`;
  const kb = el.querySelector(".ex-kb"); if (kb) pintarTeclado(kb);
  if (s.teclas) pedirTecla();
  if (s.ancla) lbAviso = setTimeout(() => { const x = $("lbPlanB"); if (x) x.hidden = false; }, 15000);
  if (hecho) lbListo();
  el.querySelector(".lb-tit").focus({ preventScroll: true });
  if (LB.paso) $("lecTitulo").scrollIntoView({ block: "nearest" });
}
const lbListo = () => { const b = $("lecUnidad").querySelector("[data-lb=sigue]"); if (b) b.disabled = false; };
function pedirTecla(mal) {
  const s = LB_PASOS[LB.paso], t = s.teclas[LB.i], o = $("lbOrden"), kb = $("lecUnidad").querySelector(".ex-kb");
  const falta = s.ancla && LB.ancla ? ["f", "j"].filter(k => !LB.abajo.has(k)) : [];
  kb.querySelectorAll(".k").forEach(k => { k.classList.toggle("next", k.dataset.k === t && !falta.length || falta.includes(k.dataset.k)); k.classList.toggle("nueva", !!s.ancla && LB.ancla && LB.abajo.has(k.dataset.k)); });
  if ($("lbBarra")) $("lbBarra").style.width = LB.i / s.teclas.length * 100 + "%";
  if (!t) {
    o.className = "lb-orden ok"; o.innerHTML = "<b>✓ Bien.</b> Puedes continuar.";
    $("lecUnidad").querySelector(".lb-manos").innerHTML = manosSVG(new Set(Object.keys(DEDOS)));
    if ($("lbPlanB")) $("lbPlanB").hidden = true;
    LB.max = Math.max(LB.max, LB.paso + 1); clearTimeout(lbAviso); lbListo(); return;
  }
  $("lecUnidad").querySelector(".lb-manos").innerHTML = manosSVG(new Set(falta.length ? falta.map(k => DEDO_DE[k]) : [DEDO_DE[t]]));
  o.className = "lb-orden" + (mal ? " mal" : "");
  o.innerHTML = falta.length ? `Mantén ${falta.length === 2 ? "pulsadas <b>F</b> y <b>J</b> con los índices" : `pulsada también <b>la ${falta[0].toUpperCase()}</b> con ${lbDedo(falta[0])}`}`
    : `${mal ? `Has pulsado ${esc(mal)}. ` : ""}Pulsa <b>${lbNombre(t)}</b> con <b>${lbDedo(t)}</b>${s.ancla && LB.ancla ? ", sin soltar F y J" : ""}`;
}
const lbActiva = () => LB && vistaActual === "leccion" && !$("lecUnidad").hidden && !hayModal() && LB_PASOS[LB.paso].teclas;
document.addEventListener("keydown", e => {
  if (!lbActiva() || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
  const s = LB_PASOS[LB.paso], t = s.teclas[LB.i];
  if (!t) return;
  e.preventDefault(); if (e.repeat) return;
  if (s.ancla && LB.ancla) {
    const base = ["f", "j"].find(k => lbEs(e, k));
    if (base) { LB.abajo.add(base); pedirTecla(); return; }
    if (LB.abajo.size < 2) { pedirTecla(); return; }
  }
  if (lbEs(e, t)) { LB.i++; pedirTecla(); }
  else pedirTecla(e.key === " " ? "el espacio" : `la ${e.key.toUpperCase()}`);
});
document.addEventListener("keyup", e => {
  if (!lbActiva() || !LB_PASOS[LB.paso].ancla) return;
  const b = ["f", "j"].find(k => lbEs(e, k)); if (b && LB.abajo.delete(b) && LB_RETO[LB.i]) pedirTecla();
});
window.addEventListener("blur", () => { if (lbActiva() && LB.abajo.size) { LB.abajo.clear(); if (LB_RETO[LB.i]) pedirTecla(); } });
$("lecUnidad").addEventListener("change", e => {
  if (!LB || !e.target.closest(".lb-lista")) return;
  if ([...$("lecUnidad").querySelectorAll(".lb-lista input")].every(x => x.checked)) { LB.max = Math.max(LB.max, LB.paso + 1); lbListo(); }
});
$("lecUnidad").addEventListener("click", e => {
  const b = e.target.closest("[data-lb]"); if (!b || !LB) return;
  const q = b.dataset.lb;
  if (q === "atras") { LB.paso--; pintarPasoBase(); }
  if (q === "sigue") { if (LB.paso === LB_PASOS.length - 1) finBase(); else { LB.paso++; LB.max = Math.max(LB.max, LB.paso); pintarPasoBase(); } }
  if (q === "sin-ancla") { LB.ancla = false; $("lbPlanB").hidden = true; pedirTecla(); $("lecUnidad").querySelector(".lb-tit").focus({ preventScroll: true }); }
  if (q === "resp") {
    const f = b.closest("fieldset"), i = +f.dataset.i, [, , buena, por] = LB_TEST[i], ok = +b.dataset.j === buena;
    f.querySelectorAll("button").forEach(x => x.classList.toggle("elegida", x === b));
    f.lastElementChild.innerHTML = ok ? `<b>✓ Correcto.</b> ${por}` : "No es esa. Prueba otra vez.";
    if (ok) LB.bien.add(i); else LB.bien.delete(i);
    $("lecUnidad").querySelector("[data-lb=sigue]").disabled = LB.bien.size < LB_TEST.length;
  }
});
function finBase() {
  const p = progreso(), nuevo = !p.curso3.base, seg = Math.min(1200, Math.round((Date.now() - LB.ini) / 1000));
  p.curso3.base = Object.assign({}, p.curso3.base, { hecho: true });
  p.tiempo += seg; if (!p.dias.includes(hoy())) p.dias.push(hoy());
  guardar(); pintarUsuario(); if (nuevo) medir("primera-leccion-terminada", { seg });
  const tf = finTarea("base", true), l = nivelActual(p); LB = null;
  $("lecMeta").innerHTML = "";
  $("lecUnidad").innerHTML = `<div class="resultado">${tf ? tf.arriba : ""}<h2>Lección terminada</h2>
    <p>Ya sabes dónde va cada dedo. A partir de ahora, antes de cada ejercicio: índices en F y J, y la vista en la pantalla.</p>${tf ? tf.abajo : ""}
    <div class="res-btns">${tf && tf.btns ? tf.btns : `<a class="btn" href="#nivel-${l.id}">Empezar: ${esc(l.t)} <kbd>Intro</kbd></a>`}<button class="btn ghost" data-a="repetir-base">Repetir la lección</button></div></div>`;
  $("lecUnidad").querySelector("[data-a=repetir-base]").addEventListener("click", pantallaBase);
  $("lecTitulo").scrollIntoView({ block: "nearest" });
  anunciar(`${$("lecUnidad").querySelector("h2").textContent}.`);
}
/* Móvil o tableta: el curso enseña a usar los diez dedos y necesita un teclado físico (vale uno Bluetooth) */
const avisoTeclado = () => TACTIL ? `<p class="aviso-libre aviso-teclado"><b>Para el curso necesitas un teclado físico.</b> En la pantalla táctil no se pueden colocar los diez dedos: ábrelo en un ordenador. <button type="button" class="enlace" data-enviar-curso>${navigator.share ? "Enviarme el enlace" : "Copiar el enlace"}</button></p>` : "";
document.addEventListener("click", e => { if (e.target.closest("[data-enviar-curso]")) enviarCurso(); });
/* Recordatorio al abrir un nivel de las unidades en las que se aprenden las letras */
function recordatorioDedos(l, p) {
  if (l.nivel || !l.m || l.m > 4) return "";
  return hechoCurso(p.curso3, "base") ? `<p class="consejo">Antes de empezar: índices en F y J, un dedo en cada tecla y la vista en la pantalla. <a href="#primera-leccion">Repasar cómo se colocan</a></p>`
    : `<p class="consejo"><b>¿Es tu primera vez?</b> Haz antes la <a href="#primera-leccion">primera lección</a>: en unos 5 minutos aprendes qué dedo va en cada tecla.</p>`;
}
