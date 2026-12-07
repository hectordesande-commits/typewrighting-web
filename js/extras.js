/* =========================================================
   EXTRAS: logros y certificado.
   (Las cuentas, la clasificación, Premium y el modo profesores
   se han quitado hasta que haya servidor y pagos. Su código está
   guardado en versiones/v8/js/extras.js para recuperarlo.)
   ========================================================= */

/* El ranking online (antes «reto diario» y «competición semanal») está en js/ranking.js */
/* ================= LOGROS ================= */
const mejorPpm = (p, tipos = ["practica", "reto"]) => Math.max(0, ...p.tests.filter(t => tipos.includes(t.tipo) && t.acc >= 85 && !t.pausa && !t.sinTildes && !t.bajaPrec).map(t => t.ppm));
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
  { id: "retos", ic: "R", t: "Retador", d: "Completa 5 pruebas de ranking", ok: p => Object.keys(p.retos).length >= 5 || p.tests.filter(t => t.rk).length >= 5 },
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
  return p.tests.filter(t => t.tipo === "practica" && t.modo === "t60" && t.acc >= 90 && !t.pausa && !t.sinTildes && !t.bajaPrec).sort((a, b) => b.ppm - a.ppm)[0];
}
function pintarTarjetaCertificado() {
  const p = P(), m = mejorTest60(p), fc = datosFinCurso(p);
  $("eCert").innerHTML = `<h2>Certificado de velocidad</h2>
    ${m ? `<p class="cert-num"><b>${m.ppm}</b> ppm · ${m.acc} % de precisión</p><p class="nota">Tu mejor prueba de 1 minuto con al menos un 90 % de precisión.</p>
      <button class="btn" data-a="cert">Ver mi certificado</button>`
    : `<p>Demuestra tu velocidad con un certificado con tu nombre. Para obtenerlo, realiza una prueba de <b>1 minuto</b> con al menos un <b>90 % de precisión</b>.</p>
      <button class="btn ghost" id="eIrCert">Realizar la prueba de 1 minuto</button>`}
    <h2 class="cert-sub">Certificado de fin de curso</h2>
    ${fc ? `<p class="nota">Has completado los ${NIVELES.length} niveles del curso con ${fc.estrellas} de ${fc.max} estrellas.</p><button class="btn" data-a="cert-curso">Ver mi certificado de fin de curso</button>`
      : `<p class="nota">Se obtiene al superar los ${NIVELES.length} niveles del curso (llevas ${nivelesHechos(p)}). La práctica libre no cuenta.</p><a class="btn ghost" href="/curso-mecanografia">Ir al curso</a>`}
`;
  const b = $("eIrCert");
  if (b) b.onclick = () => { pTipo = "tiempo"; pValor = 60; practicaEspecial = null; location.hash = "practica"; };
}
let CERT_TIPO = "velocidad"; // "velocidad" (mejor prueba de 1 minuto) o "curso" (fin de curso)
function abrirCertificado(tipo = "velocidad") {
  const p = P();
  if (tipo === "curso" && !datosFinCurso(p)) { aviso(`El certificado de fin de curso se obtiene al superar los ${NIVELES.length} niveles del curso.`); return; }
  if (tipo === "velocidad" && !mejorTest60(p)) { aviso("Primero debes realizar una prueba de 1 minuto con al menos un 90 % de precisión."); return; }
  CERT_TIPO = tipo;
  $("certNombre").value = p.certNombre || (p.invitado ? "" : p.nombre);
  dibujarCertificado();
  $("mCert").hidden = false;
  medir("certificado-abierto", { tipo });
  if (!$("certNombre").value) $("certNombre").focus();
}
function dibujarCertificado() {
  const p = P(), curso = CERT_TIPO === "curso", m = curso ? datosFinCurso(p) : mejorTest60(p), nombre = $("certNombre").value.trim() || "Tu nombre";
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
  x.fillStyle = GRIS; x.font = `500 24px ${F}`; x.fillText(curso ? "CERTIFICADO DE FIN DE CURSO" : "CERTIFICADO DE MECANOGRAFÍA", W / 2, 240);
  x.fillStyle = GRIS; x.font = `400 32px ${F}`; x.fillText("Se certifica que", W / 2, 370);
  x.fillStyle = TINTA; x.font = `600 80px ${F}`; x.fillText(nombre, W / 2, 470, W - 260);
  if (curso) {
    x.fillStyle = GRIS; x.font = `400 32px ${F}`; x.fillText("ha completado el curso de mecanografía al tacto", W / 2, 560);
    x.fillStyle = TINTA; x.font = `600 88px ${F}`; x.fillText(`${MUNDOS.length} unidades · ${NIVELES.length} niveles`, W / 2, 690, W - 260);
    x.fillStyle = TINTA; x.font = `400 32px ${F}`; x.fillText(`con ${m.estrellas} de ${m.max} estrellas${m.ppm ? ` y ${m.ppm} palabras por minuto en el examen final` : ""}.`, W / 2, 780, W - 260);
  } else {
    x.fillStyle = GRIS; x.font = `400 32px ${F}`; x.fillText("ha alcanzado una velocidad de escritura de", W / 2, 560);
    x.fillStyle = TINTA; x.font = `600 112px ${F}`; x.fillText(`${m.ppm} palabras por minuto`, W / 2, 700, W - 260);
    x.fillStyle = TINTA; x.font = `400 32px ${F}`; x.fillText(`con un ${m.acc} % de precisión en una prueba de 1 minuto.`, W / 2, 780);
  }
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
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = CERT_TIPO === "curso" ? "certificado-fin-de-curso-typewrighting.png" : "certificado-typewrighting.png";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
});
document.addEventListener("click", e => { if (e.target.closest("[data-a=cert-curso]")) abrirCertificado("curso"); });
