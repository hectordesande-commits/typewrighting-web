/* =========================================================
   PRUEBA CALIFICABLE (FP administrativa y clases)
   Pulsaciones netas, faltas y nota de 0 a 10 con la regla del profesor.
   - /clase?examen=<id>: el alumno hace un intento. El servidor le da el texto al empezar y corrige lo que
     ha escrito (cl_examen_empezar y cl_examen_acabar, en supabase-clases.sql).
   - /mis-clases: el panel usa notaExamen, notaFinal y textosExamen (clases.js).
   - /mecanografia-fp-administrativa: prueba abierta, sin cuenta; se corrige en el navegador y no se guarda.
   Regla: { dur, min, faltas, unidad: "min"|"pct", cuenta: "palabra"|"tecla", desc, sube, tope, intentos, final }
   ========================================================= */
const FALTA_ESPACIO = "¬"; // marca en lo escrito: faltó el espacio después de esa palabra (motor.js, escritoTexto)
const nES = (x, d = 1) => Number(x).toLocaleString("es-ES", { maximumFractionDigits: d });
const REGLA_FP = { dur: 180, min: 200, faltas: 1, unidad: "min", cuenta: "palabra", desc: 0, sube: .5, tope: 4, intentos: 3, final: "mejor" };

/* La misma cuenta que cl_examen_acabar: si se cambia una, cambiar la otra */
function medirExamen(texto, escrito, seg, teclas) {
  const w = texto.split(" "), e = escrito.split(" "), m = { segundos: seg, brutas: 0, correctas: 0, faltas: 0, teclas };
  e.forEach((x, i) => {
    const ultima = i === e.length - 1, n = [...x].length + (ultima ? 0 : 1);
    if (ultima && !x) return;
    m.brutas += n;
    if (ultima ? w[i].startsWith(x) : x === w[i]) m.correctas += n; else m.faltas++;
  });
  return m;
}
/* Nota de un intento. Los decimales que se comparan son los que se enseñan, para que el alumno pueda repetir la cuenta. */
function notaExamen(r, m) {
  const min = Math.max(Number(m.segundos) || 0, 1) / 60, faltas = Number(r.cuenta === "tecla" ? m.teclas : m.faltas) || 0;
  const netas = Math.max(0, Math.round(((Number(m.correctas) || 0) - r.desc * faltas) / min));
  const porMin = Math.round(faltas / min * 10) / 10, pct = Math.round(faltas / Math.max(1, Number(m.brutas) || 0) * 1000) / 10;
  const llega = netas >= r.min, precisa = (r.unidad === "pct" ? pct : porMin) <= r.faltas;
  let nota = llega ? Math.min(10, Math.round((5 + (netas - r.min) / 10 * r.sube) * 10) / 10) : Math.floor(netas / r.min * 50) / 10;
  if (!precisa) nota = Math.min(nota, r.tope);
  return { netas, faltas, porMin, pct, llega, precisa, nota };
}
const acabados = I => (Array.isArray(I) ? I : []).filter(i => i && i.acabado);
/* Nota que cuenta de todos los intentos: { nota, r } (r = el intento que se enseña), o null si no ha acabado ninguno */
function notaFinal(regla, intentos) {
  const L = acabados(intentos).map(i => notaExamen(regla, i));
  if (!L.length) return null;
  const mejor = L.reduce((a, b) => b.nota > a.nota || b.nota === a.nota && b.netas > a.netas ? b : a), ult = L[L.length - 1];
  if (regla.final === "ultimo") return { nota: ult.nota, r: ult };
  if (regla.final === "media") return { nota: Math.round(L.reduce((s, x) => s + x.nota, 0) / L.length * 10) / 10, r: mejor };
  return { nota: mejor.nota, r: mejor };
}
const FINAL_TXT = { mejor: "cuenta la mejor nota", media: "la nota es la media de los intentos", ultimo: "cuenta el último intento" };
const maxFaltasTxt = r => r.unidad === "pct" ? `un ${nES(r.faltas)} % de faltas` : `${nES(r.faltas)} ${r.faltas === 1 ? "falta" : "faltas"} por minuto`;
const faltasTxt = (r, x) => r.unidad === "pct" ? `${nES(x.pct)} %` : `${nES(x.porMin)} por min`;
const queFalta = r => r.cuenta === "tecla" ? "Cada tecla equivocada es una falta, aunque la corrijas." : "Cada palabra que quede mal escrita es una falta. Si corriges el error con la tecla de borrar, no cuenta.";
/* Cómo se pone la nota, en frases */
function reglaTxt(r) {
  return `Con ${r.min} pulsaciones netas por minuto tienes un 5.${r.sube ? ` Cada 10 de más suman ${nES(r.sube, 2)} puntos, hasta el 10.` : ""} Por debajo, la nota baja en proporción. Si pasas de ${maxFaltasTxt(r)}, la nota máxima es ${nES(r.tope)}.`
    + (r.desc ? ` Cada falta resta además ${r.desc} pulsaciones.` : "");
}

/* ---------- Textos ----------
   Trozos de los textos largos de la práctica, cortados por frases: así cada intento lleva uno distinto.
   450 pulsaciones por minuto de prueba: más de lo que nadie escribe en clase. */
function textosExamen(dur, cuantos) {
  const meta = dur / 60 * 450, usados = [], salen = [];
  const largos = TEXTOS.filter(t => t.n >= 600).map(t => t.x.split(/(?<=[.!?]"?) (?=[A-ZÁÉÍÓÚÑ¿¡"])/));
  for (let k = 0; k < cuantos; k++) {
    let elegido = null;
    for (let v = 0; v < 300; v++) {
      const i = Math.floor(Math.random() * largos.length), F = largos[i], a = Math.floor(Math.random() * F.length);
      let b = a, n = 0; while (b < F.length && n < meta) n += F[b++].length + 1;
      if (n < meta) continue;
      const x = { i, a, b, x: F.slice(a, b).join(" ") };
      elegido = elegido || x; // si no quedan trozos sin usar, se repite parte de alguno
      if (!usados.some(u => u.i === i && a < u.b && b > u.a)) { elegido = x; break; }
    }
    usados.push(elegido); salen.push(elegido.x);
  }
  return salen;
}

/* ---------- Hacer la prueba ---------- */
let exEnCurso = false; // mientras se escribe, nada repinta la página (ver RUTAS.clase)
function correrExamen(el, op) { // op: { texto, dur, alEmpezar(), onTecla(), alAcabar(escrito, segundos, teclas) }
  el.innerHTML = `<div class="stats"><div class="stat time"><b data-ex="t">${op.dur}</b><span>segundos restantes</span></div><div class="stat"><b data-ex="p">0</b><span>pulsaciones por minuto</span></div></div>
    <div data-ex="motor"></div>`;
  const q = k => el.querySelector(`[data-ex=${k}]`);
  if (motor) motor.destruir();
  exEnCurso = true;
  motor = new Escritura({
    cont: q("motor"), modo: "tiempo", dur: op.dur, texto: op.texto, examen: true, onTecla: op.onTecla, onEmpezar: op.alEmpezar,
    onCambio: d => { q("t").textContent = d.restante; q("p").textContent = d.cpm; },
    onFin: d => op.alAcabar(motor.escritoTexto(), Math.round(d.segundos * 10) / 10, d.fallos)
  });
  motor.preparar();
}
/* Lo escrito, con cada falta tachada y la palabra correcta al lado */
function verEscrito(texto, escrito) {
  const w = texto.split(" "), e = String(escrito || "").split(" ");
  return `<p class="dict-corr">${e.map((x, i) => {
    const ult = i === e.length - 1;
    if (!x) return "";
    if (x === w[i] || ult && (w[i] || "").startsWith(x)) return esc(x);
    return x === w[i] + FALTA_ESPACIO ? `${esc(w[i])}<ins title="Falta el espacio">␣</ins>` : `<del>${esc(x.replace(FALTA_ESPACIO, ""))}</del> <ins>${esc(w[i] || "")}</ins>`;
  }).join(" ")}</p>`;
}
const cifras = (r, x, nota) => `<div class="res-nums"><div class="stat"><b>${nES(nota)}</b><span>nota sobre 10</span></div><div class="stat"><b>${x.netas}</b><span>pulsaciones netas por minuto</span></div><div class="stat"><b>${r.unidad === "pct" ? nES(x.pct) + " %" : nES(x.porMin)}</b><span>${r.unidad === "pct" ? "de faltas" : "faltas por minuto"}</span></div></div>`;
/* Qué le ha faltado, en una frase */
function porQue(r, x) {
  const f = `${x.precisa ? "" : `Has pasado del máximo de faltas (${maxFaltasTxt(r)}), así que la nota no puede ser más de ${nES(r.tope)}.`}`;
  if (x.llega) return x.precisa ? `Has llegado al mínimo de ${r.min} sin pasarte de faltas.` : `Has llegado a ${r.min} pulsaciones, pero la precisión no basta. ${f}`;
  return `Te faltan ${r.min - x.netas} pulsaciones por minuto para llegar a ${r.min}. ${f}`;
}

/* ---------- Alumno: /clase?examen=<id> ---------- */
const CLAVE_EX = "typewrighting-examen"; // intento acabado que todavía no ha llegado al servidor
const leerEx = () => { try { return JSON.parse(localStorage.getItem(CLAVE_EX)); } catch (e) { return null; } };
const quitarEx = () => { try { localStorage.removeItem(CLAVE_EX); } catch (e) {} };
const exId = () => new URLSearchParams(location.search).get("examen");
const exTarea = id => enClase() && (BD.clase.tareas || []).find(t => t.id === id && t.examen);
const ERR_EX = { intentos: "Ya has usado todos los intentos de esta prueba.", tarea: "Tu profesor ha quitado esta prueba.", codigo: "Tu código ya no es válido. Pide el nuevo a tu profesor.",
  limite: "Ha habido demasiados códigos equivocados desde esta conexión. Avisa a tu profesor.", intento: "Tu profesor ha anulado este intento.", tiempo: "El servidor no ha aceptado el intento porque ha durado menos de lo previsto. Avisa a tu profesor.", datos: "El servidor no ha podido leer el intento. Avisa a tu profesor." };
function filasIntentos(r, I, conNumero) {
  return I.map(i => {
    if (!i.acabado) return `<tr><td>${conNumero(i)}</td><td class="n" colspan="3">Sin terminar</td></tr>`;
    const x = notaExamen(r, i);
    return `<tr><td>${conNumero(i)}</td><td class="n" data-l="Nota"><b>${nES(x.nota)}</b></td><td class="n" data-l="Netas">${x.netas}</td><td class="n" data-l="Faltas">${faltasTxt(r, x)}</td></tr>`;
  }).join("");
}
const tablaIntentos = filas => `<table class="stack ex-tabla"><thead><tr><th>Intento</th><th class="n">Nota</th><th class="n">Netas por min</th><th class="n">Faltas</th></tr></thead><tbody>${filas}</tbody></table>`;
function resumenIntentos(t) { // para la lista de tareas del alumno
  const f = notaFinal(t.examen, t.intentos), quedan = Math.max(0, t.examen.intentos - (t.intentos || []).length);
  return `${f ? `Nota: ${nES(f.nota)} · ` : ""}${quedan ? `${quedan === 1 ? "queda 1 intento" : `quedan ${quedan} intentos`}` : "sin intentos"}`;
}
function pintarExamen(el) {
  const t = exTarea(exId()), volver = `<a class="volver" href="/clase">← Mis tareas</a>`;
  if (!t) { el.innerHTML = `${volver}<h1>Esta prueba no está en tu clase</h1><p>Puede que tu profesor la haya quitado.</p>`; return; }
  const r = t.examen, I = t.intentos || [], quedan = Math.max(0, r.intentos - I.length), pend = leerEx();
  if (pend && pend.codigo === BD.clase.codigo && pend.tarea === t.id) { pintarPendiente(el, t, pend); return; }
  const f = notaFinal(r, I);
  el.innerHTML = `${volver}<h1>${esc(t.titulo)}</h1>${t.nota ? `<p class="tarea-nota">${esc(t.nota)}</p>` : ""}
    <div class="card ex-regla"><h2>Antes de empezar</h2><ul>
      <li>Dura <b>${pl(r.dur / 60, "minuto")}</b> y no se puede pausar. El tiempo empieza con tu primera tecla.</li>
      <li>Para aprobar: <b>${r.min} pulsaciones netas por minuto</b> y ${maxFaltasTxt(r)} como máximo.</li>
      <li>${queFalta(r)}</li><li>${reglaTxt(r)}</li>
      <li>Tienes ${pl(r.intentos, "intento")}${r.intentos > 1 ? `: ${FINAL_TXT[r.final]}` : ""}. El intento se gasta al empezar, aunque cierres la página.</li></ul>
      ${quedan ? `<div class="res-btns"><button class="btn big" data-ex="empezar">Empezar el intento ${I.length + 1} de ${r.intentos}</button></div><p class="nota">Necesitas un teclado físico y conexión a internet para empezar.</p>` : `<p><b>Has usado todos los intentos.</b></p>`}</div>
    ${I.length ? `<h2>Tus intentos</h2>${tablaIntentos(filasIntentos(r, I, i => `Intento ${i.n}`))}${f ? `<p>Nota de la prueba: <b>${nES(f.nota)}</b>${I.length > 1 ? ` (${FINAL_TXT[r.final]})` : ""}.</p>` : ""}` : ""}`;
}
async function empezarExamen(el, b) {
  const t = exTarea(exId()); b.disabled = true;
  let r; try { r = await rpcCl("cl_examen_empezar", { p_codigo: BD.clase.codigo, p_tarea: t.id }); }
  catch (e) { b.disabled = false; aviso("No se ha podido conectar. No has gastado ningún intento salvo que aparezca en la lista: recarga la página para comprobarlo."); return; }
  if (r.error) { aviso(ERR_EX[r.error] || "No se ha podido empezar."); refrescarClase(); b.disabled = false; return; }
  (t.intentos = t.intentos || []).push({ id: r.id, n: r.n, dur: r.dur, acabado: null }); Almacen.guardar(BD);
  el.innerHTML = `<h1>${esc(t.titulo)}</h1><p class="nota">Intento ${t.intentos.length} de ${t.examen.intentos} · ${t.examen.min} netas por minuto y ${maxFaltasTxt(t.examen)} como máximo</p><div data-ex="zona"></div>`;
  window.scrollTo(0, 0);
  correrExamen(el.querySelector("[data-ex=zona]"), { texto: r.texto, dur: r.dur, onTecla: anotarTecla,
    alAcabar: (escrito, seg, teclas) => {
      const p = { codigo: BD.clase.codigo, tarea: t.id, id: r.id, texto: r.texto, escrito, seg, teclas };
      try { localStorage.setItem(CLAVE_EX, JSON.stringify(p)); } catch (e) {}
      const m = medirExamen(r.texto, escrito, seg, teclas);
      registrar({ tipo: "propio", modo: "propio", txt: "p_e_" + t.id, ppm: Math.round(m.correctas / 5 / (seg / 60)), acc: motor.datos().precision, seg, pal: escrito.split(" ").length });
      mandarExamen(el, t, p);
    } });
}
function pintarPendiente(el, t, p) {
  el.innerHTML = `<h1>${esc(t.titulo)}</h1><p class="aviso-libre" role="status">Tu intento está guardado en este navegador, pero todavía no ha llegado a tu profesor. No cierres la página ni salgas de la clase.</p>
    <div class="res-btns"><button class="btn" data-ex="mandar">Enviar ahora</button></div>`;
}
async function mandarExamen(el, t, p) {
  exEnCurso = true; // hasta que conteste el servidor, nada repinta la página
  el.innerHTML = `<h1>${esc(t.titulo)}</h1><p role="status">Enviando tu intento…</p>`;
  let r; try { r = await rpcCl("cl_examen_acabar", { p_codigo: p.codigo, p_intento: p.id, p_escrito: p.escrito, p_teclas: p.teclas, p_segundos: p.seg }); }
  catch (e) { exEnCurso = false; pintarPendiente(el, t, p); return; }
  exEnCurso = false; quitarEx();
  if (r.error) { aviso(ERR_EX[r.error] || "El servidor no ha aceptado el intento. Avisa a tu profesor."); await refrescarClase(); pintarExamen(el); return; }
  BD.clase.tareas = r.tareas; Almacen.guardar(BD); pintarMenu();
  const n = exTarea(t.id) || t, x = notaExamen(n.examen, r.intento), I = n.intentos || [], quedan = Math.max(0, n.examen.intentos - I.length), f = notaFinal(n.examen, I);
  el.innerHTML = `<div class="resultado ex-res"><h1 tabindex="-1">Resultado del intento ${r.intento.n}</h1>${cifras(n.examen, x, x.nota)}<p>${porQue(n.examen, x)}</p>
    <p>${I.length > 1 && f ? `Nota de la prueba ahora: <b>${nES(f.nota)}</b> (${FINAL_TXT[n.examen.final]}). ` : ""}Tu profesor ya lo ve.</p>
    <div class="res-btns"><a class="btn" href="/clase">Volver a mis tareas</a>${quedan ? `<a class="btn ghost" href="/clase?examen=${n.id}">Hacer el intento ${I.length + 1} de ${n.examen.intentos}</a>` : ""}</div>
    <h2>Lo que has escrito</h2>${verEscrito(p.texto, p.escrito)}</div>`;
  el.querySelector("h1").focus({ preventScroll: true }); window.scrollTo(0, 0);
  anunciar(`Nota ${nES(x.nota)}. ${x.netas} pulsaciones netas por minuto.`);
}
if (document.getElementById("claseBody")) $("claseBody").addEventListener("click", e => {
  const b = e.target.closest("button[data-ex]"); if (!b || !enClase()) return;
  const el = $("claseBody"), t = exTarea(exId());
  if (b.dataset.ex === "empezar") empezarExamen(el, b);
  if (b.dataset.ex === "mandar" && t) { b.disabled = true; mandarExamen(el, t, leerEx()); }
});
/* Si quedó un intento sin enviar y el alumno vuelve a su lista de tareas, se envía solo */
window.addEventListener("load", async () => {
  const p = leerEx(); if (!p || !enClase() || BD.clase.codigo !== p.codigo || exId()) return;
  try { await rpcCl("cl_examen_acabar", { p_codigo: p.codigo, p_intento: p.id, p_escrito: p.escrito, p_teclas: p.teclas, p_segundos: p.seg }); quitarEx(); refrescarClase(); } catch (e) {}
});
window.addEventListener("beforeunload", e => { if (exEnCurso && enClase()) e.preventDefault(); });

/* ---------- Prueba abierta de /mecanografia-fp-administrativa ---------- */
const FP = { meta: 200, dur: 60 };
function iniciarFp() {
  const el = document.getElementById("fpPrueba"); if (!el) return;
  const regla = () => ({ ...REGLA_FP, min: FP.meta, dur: FP.dur });
  const seg = (k, tit, ops) => `<div class="fp-op"><span id="fp-${k}">${tit}</span><div class="seg" role="group" aria-labelledby="fp-${k}">${ops.map(([v, t]) => `<button type="button" data-fp="${k}" data-v="${v}" class="${FP[k] === v ? "on" : ""}" aria-pressed="${FP[k] === v}">${t}</button>`).join("")}</div></div>`;
  const inicio = () => {
    exEnCurso = false; if (motor) { motor.destruir(); motor = null; }
    el.innerHTML = `<div class="fp-ops">${seg("meta", "Pulsaciones que te piden", [[120, "120"], [150, "150"], [170, "170"], [200, "200"]])}${seg("dur", "Duración", [[60, "1 min"], [180, "3 min"], [300, "5 min"], [600, "10 min"]])}</div>
      <div class="res-btns"><button type="button" class="btn big" data-fp="empezar">Empezar la prueba</button></div><p class="nota">Sin registro. No se guarda ni se envía el resultado.${TACTIL ? " Hazla en un ordenador: con el teclado del móvil la medida no sirve." : ""}</p>`;
  };
  const empezar = () => {
    const texto = textosExamen(FP.dur, 1)[0], r = regla();
    correrExamen(el, { texto, dur: FP.dur, alEmpezar: () => medirInicio("fp-empezada", "", { meta: FP.meta, dur: FP.dur }), alAcabar: (escrito, s, teclas) => {
      exEnCurso = false;
      const x = notaExamen(r, medirExamen(texto, escrito, s, teclas));
      medir("fp-terminada", { meta: FP.meta, dur: FP.dur, netas: x.netas, nota: x.nota });
      motor.destruir(); motor = null;
      el.innerHTML = `<div class="ex-res"><h3 tabindex="-1">Tu resultado</h3>${cifras(r, x, x.nota)}<p>${porQue(r, x)}</p>
        <p class="nota">${reglaTxt(r)} ${queFalta(r)} Es una regla de ejemplo: la de tu profesor puede ser distinta.</p>
        <div class="res-btns"><button type="button" class="btn" data-fp="otra">Repetir con otro texto</button>${x.llega ? "" : `<a class="btn ghost" href="/curso-mecanografia">Ir al curso</a>`}</div>
        ${x.faltas ? `<h4>Tus faltas</h4>${verEscrito(texto, escrito)}` : ""}</div>`;
      el.querySelector("h3").focus({ preventScroll: true }); el.scrollIntoView({ block: "nearest" });
      anunciar(`Nota ${nES(x.nota)}. ${x.netas} pulsaciones netas por minuto.`);
    } });
  };
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-fp]"); if (!b) return;
    const k = b.dataset.fp;
    if (k === "empezar" || k === "otra") empezar();
    else { FP[k] = +b.dataset.v; inicio(); el.querySelector(`[data-fp=${k}].on`).focus(); }
  });
  inicio();
}
iniciarFp();
