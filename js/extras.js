/* =========================================================
   EXTRAS: reto diario, logros y certificado.
   (Las cuentas, la clasificación, Premium y el modo profesores
   se han quitado hasta que haya servidor y pagos. Su código está
   guardado en versiones/v8/js/extras.js para recuperarlo.)
   ========================================================= */

/* ================= RETO DIARIO ================= */
const numDia = (d = new Date()) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5);
function textoDelDia(d = new Date()) {
  const lista = TEXTOS.filter(t => t.n === 80 || t.n === 120);
  return lista[(numDia(d) * 2654435761) % lista.length];
}
function lunes(d = new Date()) { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
function diasSemana() { const l = lunes(); return Array.from({ length: 7 }, (_, i) => { const d = new Date(l); d.setDate(l.getDate() + i); return d; }); }

RUTAS.reto = () => {
  const p = P(), t = textoDelDia();
  $("rFecha").textContent = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  $("rTitulo").innerHTML = `Texto de hoy: <b>${esc(t.t)}</b>`;
  $("rRes").hidden = true;
  refrescarReto();
  motor = new Escritura({
    cont: $("rMotor"), teclado: $("rKb"), modo: "texto", texto: t.x, onTecla: anotarTecla,
    onCambio: d => { $("rPpm").textContent = d.ppm; $("rAcc").textContent = d.precision + "%"; },
    onReinicio: () => { $("rRes").hidden = true; },
    onFin: d => finReto(t, d),
    controles: true, onParar: () => paradaReto() // el reto tiene un solo texto al día: Reiniciar lo repite
  });
};
function paradaReto() {
  const r = $("rRes");
  r.innerHTML = `<h2>Intento detenido</h2><p>Los intentos detenidos no se tienen en cuenta. Puedes repetir el reto tantas veces como quieras.</p>
    <div class="res-btns"><button class="btn" data-a="rep">Repetir el reto</button></div>`;
  r.hidden = false; r.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function finReto(t, d) {
  const p = P(), ant = p.retos[hoy()];
  const valido = d.precision >= 85 && !d.pausa; // con pausa no cuenta para la marca del día
  if (valido && (!ant || d.ppm > ant.ppm)) p.retos[hoy()] = { ppm: d.ppm, acc: d.precision, id: t.id };
  registrar(Object.assign({ tipo: "reto", ppm: d.ppm, acc: d.precision, seg: d.segundos, titulo: t.t }, d.pausa ? { pausa: true } : {}));
  medir("reto-terminado", { ppm: d.ppm, precision: d.precision });
  const r = $("rRes");
  r.innerHTML = `<h2>${!valido ? "Intento no válido" : !ant ? "Reto de hoy completado" : d.ppm > ant.ppm ? "🏅 Has mejorado tu marca de hoy" : "Intento registrado"}</h2>
    <div class="res-nums"><div class="stat"><b>${d.ppm}</b><span>ppm</span></div><div class="stat"><b>${d.precision}%</b><span>precisión</span></div><div class="stat"><b>${p.retos[hoy()]?.ppm ?? "–"}</b><span>tu marca de hoy</span></div></div>
    <p>${valido ? "Puedes repetirlo tantas veces como quieras: se tiene en cuenta tu mejor intento. Mañana habrá un texto nuevo." : d.pausa ? "Los intentos con pausa no cuentan para la marca del día. Puedes volver a intentarlo sin pausas." : "Para que el intento cuente necesitas al menos un 85 % de precisión. Inténtalo de nuevo con más calma."}</p>
    <div class="res-btns"><button class="btn" data-a="rep">Repetir el reto</button>${valido ? `<button class="btn ghost" data-a="compartir">Compartir resultado</button>` : ""}${botonErrores()}</div>`;
  ultimoResultado = { ppm: d.ppm, cpm: d.cpm, acc: d.precision, modo: "reto" };
  anunciar(`Reto terminado: ${d.ppm} palabras por minuto y ${d.precision} % de precisión.`);
  r.hidden = false;
  refrescarReto();
  r.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function refrescarReto() {
  const p = P();
  $("rHoy").textContent = p.retos[hoy()] ? p.retos[hoy()].ppm + " ppm" : "–";
  const ini = "LMXJVSD";
  $("rSemana").innerHTML = diasSemana().map((d, i) => {
    const r = p.retos[hoy(d)], esHoy = hoy(d) === hoy();
    return `<div class="dia ${r ? "hecho" : ""} ${esHoy ? "hoy" : ""}" title="${d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric" })}"><span>${ini[i]}</span><b>${r ? r.ppm : esHoy ? "?" : "·"}</b></div>`;
  }).join("");
}
$("rRes").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.a === "compartir") { abrirCompartir(ultimoResultado); return; }
  if (b.dataset.a === "errores") { practicarErrores(); return; }
  motor.reiniciar(); motor.enfocar(); motor.encuadrar();
});
/* ================= LOGROS ================= */
const mejorPpm = (p, tipos = ["practica", "reto"]) => Math.max(0, ...p.tests.filter(t => tipos.includes(t.tipo) && t.acc >= 85 && !t.pausa && !t.bajaPrec).map(t => t.ppm));
const superadas = p => nivelesHechos(p);
const hechoNivel = (p, id) => { migrarCurso(p); return !!p.curso3?.[id]?.hecho; };
const LOGROS = [
  { id: "primera", ic: "1", t: "Primeros pasos", d: "Supera tu primer nivel del curso", ok: p => superadas(p) >= 1 },
  { id: "fila", ic: "F", t: "Fila central", d: "Aprueba el examen de la unidad 1", ok: p => hechoNivel(p, examenDe(1)) },
  { id: "abc", ic: "Ñ", t: "Abecedario completo", d: "Aprueba el examen de la unidad 3", ok: p => hechoNivel(p, examenDe(3)) },
  { id: "graduado", ic: "🎓", t: "Graduado", d: "Aprueba el examen final del curso", ok: p => hechoNivel(p, examenDe(10)) },
  { id: "perfecto", ic: "★", t: "Perfeccionista", d: "Consigue 3 estrellas en 10 niveles", ok: p => NIVELES.filter(l => p.curso3?.[l.id]?.estrellas === 3 && !p.curso3[l.id].migrado).length >= 10 },
  { id: "p30", ic: "30", t: "Buen ritmo", d: "Alcanza 30 ppm en una prueba", ok: p => mejorPpm(p) >= 30 },
  { id: "p50", ic: "50", t: "Veloz", d: "Alcanza 50 ppm en una prueba", ok: p => mejorPpm(p) >= 50 },
  { id: "p70", ic: "70", t: "Relámpago", d: "Alcanza 70 ppm en una prueba", ok: p => mejorPpm(p) >= 70 },
  { id: "preciso", ic: "✓", t: "Precisión total", d: "Completa una prueba de 40 palabras o más sin ningún error", ok: p => p.tests.some(t => t.tipo === "practica" && /^w/.test(t.modo) && t.modo !== "w20" && t.acc === 100) },
  { id: "racha3", ic: "3", t: "Constancia", d: "Practica 3 días seguidos", ok: p => racha(p) >= 3 },
  { id: "racha7", ic: "7", t: "Una semana entera", d: "Practica 7 días seguidos", ok: p => racha(p) >= 7 },
  { id: "retos", ic: "R", t: "Retador", d: "Completa 5 retos diarios", ok: p => Object.keys(p.retos).length >= 5 },
  { id: "maraton", ic: "M", t: "Maratón", d: "Completa una prueba de 10 minutos o de 400 palabras", ok: p => p.tests.some(t => t.tipo === "practica" && ["t600", "t1200", "w400", "w800"].includes(t.modo) && t.acc >= 85) },
  { id: "jugon", ic: "J", t: "Gran jugador", d: "Consigue 500 puntos en Lluvia de palabras", ok: p => (p.juegos.lluvia || 0) >= 500 }
];
function comprobarLogros() {
  const p = P(), nuevos = LOGROS.filter(l => !p.logros[l.id] && l.ok(p));
  if (!nuevos.length) return;
  nuevos.forEach(l => p.logros[l.id] = Date.now());
  guardar();
  aviso(`<span class="medalla on">${esc(nuevos[0].ic)}</span><span><b>Logro conseguido</b><br>${esc(nuevos[0].t)}${nuevos.length > 1 ? ` y ${nuevos.length - 1} más` : ""}</span>`);
}
function pintarLogros() {
  const p = P();
  $("eLogrosN").textContent = `${Object.keys(p.logros).length} de ${LOGROS.length} conseguidos`;
  $("eLogros").innerHTML = LOGROS.map(l => `<div class="logro ${p.logros[l.id] ? "on" : ""}" title="${esc(l.d)}"><span class="medalla ${p.logros[l.id] ? "on" : ""}">${esc(l.ic)}</span><b>${esc(l.t)}<span class="sr">${p.logros[l.id] ? " (conseguido)" : " (pendiente)"}</span></b><small>${esc(l.d)}</small></div>`).join("");
}

/* ================= CERTIFICADO ================= */
function mejorTest60(p) {
  return p.tests.filter(t => t.tipo === "practica" && t.modo === "t60" && t.acc >= 90 && !t.pausa && !t.bajaPrec).sort((a, b) => b.ppm - a.ppm)[0];
}
function pintarTarjetaCertificado() {
  const p = P(), m = mejorTest60(p);
  $("eCert").innerHTML = `<h2>Certificado de velocidad</h2>
    ${m ? `<p class="cert-num"><b>${m.ppm}</b> ppm · ${m.acc} % de precisión</p><p class="nota">Tu mejor prueba de 1 minuto con al menos un 90 % de precisión.</p>
      <button class="btn" data-a="cert">Ver mi certificado</button>`
    : `<p>Demuestra tu velocidad con un certificado con tu nombre. Para obtenerlo, realiza una prueba de <b>1 minuto</b> con al menos un <b>90 % de precisión</b>.</p>
      <button class="btn ghost" id="eIrCert">Realizar la prueba de 1 minuto</button>`}
`;
  const b = $("eIrCert");
  if (b) b.onclick = () => { pTipo = "tiempo"; pValor = 60; practicaEspecial = null; location.hash = "practica"; };
}
function abrirCertificado() {
  const p = P(), m = mejorTest60(p);
  if (!m) { aviso("Primero debes realizar una prueba de 1 minuto con al menos un 90 % de precisión."); return; }
  $("certNombre").value = p.certNombre || (p.invitado ? "" : p.nombre);
  dibujarCertificado();
  $("mCert").hidden = false;
  medir("certificado-abierto");
  if (!$("certNombre").value) $("certNombre").focus();
}
function dibujarCertificado() {
  const p = P(), m = mejorTest60(p), nombre = $("certNombre").value.trim() || "Tu nombre";
  const c = $("certCanvas"), x = c.getContext("2d"), W = c.width, H = c.height;
  const F = "Inter, system-ui, sans-serif", M = "'IBM Plex Mono', ui-monospace, monospace";
  const TINTA = "#141414", GRIS = "#7a7a7a", ACENTO = "#b4574f";
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  x.strokeStyle = TINTA; x.lineWidth = 2; x.strokeRect(60, 60, W - 120, H - 120);
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.font = `500 40px ${M}`;
  const partes = [["Typew", TINTA], ["right", ACENTO], ["ing", TINTA]];
  const ancho = partes.reduce((s, [t]) => s + x.measureText(t).width, 0);
  let px = W / 2 - ancho / 2; x.textAlign = "left";
  partes.forEach(([t, c]) => { x.fillStyle = c; x.fillText(t, px, 190); px += x.measureText(t).width; });
  x.textAlign = "center";
  x.fillStyle = GRIS; x.font = `500 24px ${F}`; x.fillText("CERTIFICADO DE MECANOGRAFÍA", W / 2, 240);
  x.fillStyle = GRIS; x.font = `400 32px ${F}`; x.fillText("Se certifica que", W / 2, 370);
  x.fillStyle = TINTA; x.font = `600 80px ${F}`; x.fillText(nombre, W / 2, 470, W - 260);
  x.fillStyle = GRIS; x.font = `400 32px ${F}`; x.fillText("ha alcanzado una velocidad de escritura de", W / 2, 560);
  x.fillStyle = TINTA; x.font = `600 112px ${F}`; x.fillText(`${m.ppm} palabras por minuto`, W / 2, 700, W - 260);
  x.fillStyle = TINTA; x.font = `400 32px ${F}`; x.fillText(`con un ${m.acc} % de precisión en una prueba de 1 minuto.`, W / 2, 780);
  x.strokeStyle = "#e2e2e2"; x.lineWidth = 2; x.beginPath(); x.moveTo(140, H - 210); x.lineTo(W - 140, H - 210); x.stroke();
  const f = new Date(m.d).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  const cod = "TW-" + (m.d % 1e8).toString(36).toUpperCase();
  x.font = `400 24px ${M}`; x.fillStyle = GRIS;
  x.textAlign = "left"; x.fillText(f, 140, H - 160);
  x.textAlign = "right"; x.fillText(cod, W - 140, H - 160);
  $("certDescargar").disabled = !$("certNombre").value.trim();
}
$("certNombre").addEventListener("input", () => { P().certNombre = $("certNombre").value.trim(); guardar(); dibujarCertificado(); });
$("certDescargar").addEventListener("click", () => {
  $("certCanvas").toBlob(b => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "certificado-typewrighting.png";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
});
