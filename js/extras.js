/* =========================================================
   EXTRAS: logros y certificado.
   (Las cuentas, la clasificación, Premium y el modo profesores
   se han quitado hasta que haya servidor y pagos. Su código está
   guardado en versiones/v8/js/extras.js para recuperarlo.)
   ========================================================= */

/* El ranking online (antes «reto diario» y «competición semanal») está en js/ranking.js */
/* ================= LOGROS =================
   Cada logro: g grupo · ic texto de la medalla · t nombre · d cómo se consigue · v(p) lo que llevas · m la meta.
   Se consigue cuando v llega a m; ok(p) lo sustituye si lo que cuenta es lo mejor de siempre y v es lo de ahora (rachas).
   u: unidad de lo que falta. sinClase: en una clase no se puede conseguir (el ranking está cerrado a los alumnos).
   Los conseguidos se guardan en p.logros[id] con su fecha y no se pierden. NO cambiar los id. */
const pruebaValida = t => t.acc >= 85 && !t.pausa && !t.sinTildes && !t.bajaPrec;
const mejorPpm = (p, tipos = ["practica", "reto"]) => Math.max(0, ...p.tests.filter(t => tipos.includes(t.tipo) && pruebaValida(t)).map(t => t.ppm));
const hechoNivel = (p, id) => { migrarCurso(p); return !!p.curso3?.[id]?.hecho; };
/* Diferencia entre la mejor prueba válida y la primera */
function mejoraPpm(p) {
  const l = p.tests.filter(t => ["practica", "reto"].includes(t.tipo) && pruebaValida(t));
  return l.length ? Math.max(...l.map(t => t.ppm)) - l[0].ppm : 0;
}
/* Pruebas seguidas con un 95 % o más: [la serie de ahora, la más larga] */
function seriePrecisa(p) {
  let n = 0, max = 0;
  p.tests.filter(t => t.tipo === "practica" && !t.sinTildes).forEach(t => { n = t.acc >= 95 ? n + 1 : 0; max = Math.max(max, n); });
  return [n, max];
}
/* La racha más larga de siempre (p.dias son fechas AAAA-MM-DD) */
function mejorRacha(p) {
  let n = 0, max = 0, ant = null;
  [...new Set(p.dias)].sort().forEach(d => { const x = Date.parse(d + "T00:00:00Z"); n = ant !== null && x - ant === 864e5 ? n + 1 : 1; ant = x; max = Math.max(max, n); });
  return max;
}
const JUEGOS_TODOS = ["tren", "cantina", "dibujo", "carrera", "lluvia", "teclas"];
const GRUPOS_LOGROS = { curso: "Curso", velocidad: "Velocidad", precision: "Precisión", constancia: "Constancia", pruebas: "Pruebas", juegos: "Juegos" };
const logroPpm = (n, t) => ({ id: "p" + n, g: "velocidad", ic: "" + n, t, d: `Alcanza ${n} palabras por minuto en una prueba`, v: p => mejorPpm(p), m: n, u: "palabras por minuto" });
const logroExamen = (id, ic, t, d, unidad) => ({ id, g: "curso", ic, t, d, v: p => +hechoNivel(p, examenDe(unidad)), m: 1 });
const logroRacha = (n, t) => ({ id: "racha" + n, g: "constancia", ic: "" + n, t, d: `Practica ${n} días seguidos`, v: p => racha(p), m: n, u: "días", ok: p => mejorRacha(p) >= n });
const LOGROS = [
  { id: "primera", g: "curso", ic: "1", t: "Primeros pasos", d: "Supera tu primer nivel del curso", v: p => nivelesHechos(p), m: 1 },
  logroExamen("fila", "F", "Fila central", "Aprueba el examen de la unidad 1", 1),
  logroExamen("abc", "Ñ", "Abecedario completo", "Aprueba el examen de la unidad 3", 3),
  { id: "perfecto", g: "curso", ic: "★", t: "Perfeccionista", d: "Consigue 3 estrellas en 10 niveles", v: p => { migrarCurso(p); return NIVELES.filter(l => p.curso3?.[l.id]?.estrellas === 3 && !p.curso3[l.id].migrado).length; }, m: 10, u: "niveles" },
  { id: "medio", g: "curso", ic: "½", t: "Medio curso", d: `Supera ${Math.ceil(NIVELES.length / 2)} niveles del curso`, v: p => nivelesHechos(p), m: Math.ceil(NIVELES.length / 2), u: "niveles" },
  logroExamen("graduado", "🎓", "Graduado", "Aprueba el examen final del curso", 10),
  { id: "completo", g: "curso", ic: "" + NIVELES.length, t: "Sin saltarse nada", d: `Supera los ${NIVELES.length} niveles del curso`, v: p => nivelesHechos(p), m: NIVELES.length, u: "niveles" },

  logroPpm(20, "En marcha"), logroPpm(30, "Buen ritmo"), logroPpm(40, "Con soltura"), logroPpm(50, "Veloz"), logroPpm(70, "Relámpago"), logroPpm(90, "Fuera de serie"),
  { id: "mejora", g: "velocidad", ic: "+10", t: "Cada vez mejor", d: "Supera tu primera prueba en 10 palabras por minuto", v: mejoraPpm, m: 10, u: "palabras por minuto de mejora" },

  { id: "serie", g: "precision", ic: "95", t: "Pulso firme", d: "Haz 5 pruebas seguidas con un 95 % de precisión o más", v: p => seriePrecisa(p)[0], m: 5, u: "pruebas seguidas", ok: p => seriePrecisa(p)[1] >= 5 },
  { id: "fino", g: "precision", ic: "98", t: "Mano segura", d: "Consigue un 98 % de precisión en una prueba de 3 minutos o más", v: p => +p.tests.some(t => t.tipo === "practica" && ["t180", "t300", "t600", "t1200"].includes(t.modo) && t.acc >= 98 && !t.sinTildes), m: 1 },
  { id: "preciso", g: "precision", ic: "✓", t: "Precisión total", d: "Completa una prueba de 40 palabras o más sin ningún error", v: p => +p.tests.some(t => t.tipo === "practica" && /^w/.test(t.modo) && t.modo !== "w20" && t.acc === 100), m: 1 },

  logroRacha(3, "Constancia"), logroRacha(7, "Una semana entera"), logroRacha(30, "Un mes entero"),
  { id: "dias10", g: "constancia", ic: "10", t: "Costumbre", d: "Practica 10 días, aunque no sean seguidos", v: p => new Set(p.dias).size, m: 10, u: "días" },
  { id: "hora1", g: "constancia", ic: "1 h", t: "La primera hora", d: "Suma 1 hora de práctica entre el curso y las pruebas", v: p => Math.floor((p.tiempo || 0) / 60), m: 60, u: "minutos" },
  { id: "hora10", g: "constancia", ic: "10 h", t: "Diez horas", d: "Suma 10 horas de práctica entre el curso y las pruebas", v: p => Math.floor((p.tiempo || 0) / 3600), m: 10, u: "horas" },

  { id: "prueba1", g: "pruebas", ic: "1", t: "Primera prueba", d: "Completa una prueba de velocidad", v: p => p.tests.filter(t => t.tipo === "practica").length, m: 1 },
  { id: "textos10", g: "pruebas", ic: "10", t: "Buen lector", d: "Escribe 10 textos distintos", v: p => new Set(p.tests.filter(t => t.tipo === "practica").map(textoDe).filter(Boolean)).size, m: 10, u: "textos" },
  { id: "retos", g: "pruebas", ic: "R", t: "Retador", d: "Completa 5 pruebas de ranking", v: p => Math.max(Object.keys(p.retos).length, p.tests.filter(t => t.rk).length), m: 5, u: "pruebas", sinClase: true },
  { id: "maraton", g: "pruebas", ic: "M", t: "Maratón", d: "Completa una prueba de 10 minutos o de 400 palabras", v: p => +p.tests.some(t => t.tipo === "practica" && ["t600", "t1200", "w400", "w800"].includes(t.modo) && t.acc >= 85), m: 1 },

  { id: "seis", g: "juegos", ic: "6", t: "Los seis juegos", d: "Consigue puntos en los seis juegos", v: p => JUEGOS_TODOS.filter(j => p.juegos[j] > 0).length, m: JUEGOS_TODOS.length, u: "juegos" },
  { id: "tren", g: "juegos", ic: "T", t: "Fin de trayecto", d: "Completa las 8 estaciones del Tren de las letras", v: p => p.juegos.tren || 0, m: 8, u: "estaciones" },
  { id: "laminas", g: "juegos", ic: "D", t: "Galería completa", d: "Descubre las 8 láminas del Dibujo escondido", v: p => p.juegos.dibujo || 0, m: 8, u: "láminas" },
  { id: "jugon", g: "juegos", ic: "J", t: "Gran jugador", d: "Consigue 500 puntos en Lluvia de palabras", v: p => p.juegos.lluvia || 0, m: 500, u: "puntos" }
];
const tieneLogro = (p, l) => !!p.logros[l.id];
const logrosVisibles = p => LOGROS.filter(l => !(l.sinClase && enClase()) || tieneLogro(p, l));
const cuentaLogros = p => { const l = logrosVisibles(p); return [l.filter(x => tieneLogro(p, x)).length, l.length]; };
const medallaHTML = (l, on) => `<span class="medalla${on ? " on" : ""}${l.ic.length > 2 ? " larga" : ""}" aria-hidden="true">${esc(l.ic)}</span>`;
let logrosNuevos = []; // conseguidos desde el último resultado, para enseñarlos en él
function comprobarLogros() {
  const p = P(), nuevos = LOGROS.filter(l => !tieneLogro(p, l) && (l.ok ? l.ok(p) : l.v(p) >= l.m));
  if (!nuevos.length) return;
  nuevos.forEach(l => { p.logros[l.id] = Date.now(); medir("logro-conseguido", { logro: l.id }); });
  logrosNuevos.push(...nuevos);
  guardar();
  aviso(`${medallaHTML(nuevos[0], true)}<span><b>Logro conseguido</b><br>${esc(nuevos[0].t)}${nuevos.length > 1 ? ` y ${nuevos.length - 1} más` : ""}</span>`);
}
/* Los pendientes que ya están empezados, del más cercano al más lejano */
const avanceLogro = (p, l) => Math.max(0, Math.min(l.m, l.v(p)));
function logrosCercanos(p, grupos) {
  return logrosVisibles(p).filter(l => l.m > 1 && !tieneLogro(p, l) && (!grupos || grupos.includes(l.g))).map(l => [l, avanceLogro(p, l)])
    .filter(([, n]) => n > 0).sort((a, b) => b[1] / b[0].m - a[1] / a[0].m).map(([l]) => l);
}
/* Bajo el resultado de una prueba, un nivel o una partida: lo recién conseguido y el siguiente más cercano */
function logrosResultado(...grupos) {
  const p = P(), nuevos = logrosNuevos, sig = logrosCercanos(p, grupos)[0];
  logrosNuevos = [];
  if (!nuevos.length && !sig) return "";
  const vistos = nuevos.slice(0, 3), resto = nuevos.length - vistos.length;
  return `<div class="res-logros">${vistos.map(l => `<p class="res-logro">${medallaHTML(l, true)}<span><b>Logro conseguido: ${esc(l.t)}</b><br>${esc(l.d)}</span></p>`).join("")}${resto ? `<p>Y ${pl(resto, "logro")} más.</p>` : ""}
    <p class="res-sig">${sig ? `Siguiente logro: <b>${esc(sig.t)}</b> (llevas ${avanceLogro(p, sig)} de ${sig.m} ${esc(sig.u)}). ` : ""}<a href="/estadisticas?ver=logros">Ver tus logros</a></p></div>`;
}
function pintarLogros() {
  comprobarLogros(); // de los cercanos se enseña uno por grupo; los logros añadidos después se reconocen a quien ya los tenía hechos
  const p = P(), [n, total] = cuentaLogros(p), cerca = logrosCercanos(p).filter((l, i, L) => L.findIndex(x => x.g === l.g) === i).slice(0, 3), ancho = innerWidth > 640;
  const ficha = l => {
    const on = tieneLogro(p, l), a = avanceLogro(p, l);
    return `<li class="logro${on ? " on" : ""}">${medallaHTML(l, on)}<div><b>${esc(l.t)}</b><small>${esc(l.d)}</small>${on
      ? `<small class="logro-pie">Conseguido el ${new Date(p.logros[l.id]).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}</small>`
      : l.m > 1 ? `<span class="barra" aria-hidden="true"><i style="width:${a / l.m * 100}%"></i></span><small class="logro-pie">${a} de ${l.m} ${esc(l.u)}</small>` : `<small class="logro-pie">Pendiente</small>`}</div></li>`;
  };
  $("eLogrosN").textContent = `${n} de ${total} conseguidos`;
  $("eLogros").innerHTML = (cerca.length ? `<h3>Los que tienes más cerca</h3><ul class="logros">${cerca.map(ficha).join("")}</ul>` : "") +
    Object.entries(GRUPOS_LOGROS).map(([g, t]) => {
      const L = logrosVisibles(p).filter(l => l.g === g);
      return `<details class="logros-g"${ancho ? " open" : ""}><summary><b>${t}</b> <span>${L.filter(l => tieneLogro(p, l)).length} de ${L.length}</span></summary><ul class="logros">${L.map(ficha).join("")}</ul></details>`;
    }).join("");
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
