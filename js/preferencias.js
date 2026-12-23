/* =========================================================
   PREFERENCIAS DEL USUARIO
   Tema (claro/oscuro), sonido, distribución del teclado y
   objetivo diario. Se guardan dentro del perfil (p.prefs), así
   que viajan con la cuenta si el usuario tiene una.
   ========================================================= */
const PREFS_DEF = { tema: "auto", sonido: false, sonidoError: null, sonidoClic: false, teclado: "es", objetivo: 10, bloqueo: false, precMin: 85, manos: true, t: 0 };
function prefs() { const p = BD.perfiles[BD.activo]; return Object.assign({}, PREFS_DEF, p && p.prefs); }
function cambiarPref(clave, valor) {
  const p = P(), antes = prefs()[clave];
  p.prefs = Object.assign(prefs(), { [clave]: valor, t: Date.now() });
  guardar(); aplicarPrefs();
  if (clave === "teclado" && antes !== valor && vistaActual !== "inicio") ir(); // repinta teclados e indicaciones
  if (clave === "teclado" && vistaActual === "inicio") { pintarTeclado($("kbHero")); motor?.iluminar(); }
  if (clave === "objetivo" && vistaActual === "inicio") pintarObjetivo();
  if (clave === "sonido" && valor) sonidoTecla(false); // muestra de cómo suena
  if (clave === "sonidoError" && valor) sonidoError();
  pintarAjustes();
}
function aplicarPrefs() {
  const t = prefs().tema, r = document.documentElement;
  if (t === "claro") r.dataset.theme = "light"; else if (t === "oscuro") r.dataset.theme = "dark"; else delete r.dataset.theme;
}

/* ---------- Sonido (sintetizado con Web Audio, sin archivos ni licencias) ----------
   Tres interruptores independientes en Ajustes, todos apagados por defecto:
   - sonido      → teclas: clic de teclado mecánico en cada pulsación (el espacio suena más grave)
   - sonidoError → error: tono grave UNA vez por tecla equivocada (terminar una palabra mal escrita no vuelve a sonar)
   - sonidoClic  → clics: un toque suave al pulsar botones y enlaces
   Quien ya tenía activado el antiguo "Sonido al teclear" conserva teclas y error (sonidoError null = igual que sonido). */
let audioCtx = null, ruidoClic = null;
const sonidoErrorOn = () => { const p = prefs(); return p.sonidoError == null ? !!p.sonido : !!p.sonidoError; };
function audio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const n = Math.floor(audioCtx.sampleRate * 0.03);
    ruidoClic = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
    const d = ruidoClic.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5);
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
/* Tecla mecánica: chasquido agudo (ruido filtrado) + golpe grave corto al tocar fondo */
function sonidoTecla(espacio) {
  const a = audio(), t = a.currentTime, g = a.createGain(); g.connect(a.destination);
  const s = a.createBufferSource(), f = a.createBiquadFilter();
  f.type = "bandpass"; f.frequency.value = (espacio ? 1500 : 2600) + Math.random() * 500; f.Q.value = 1.4;
  g.gain.value = espacio ? 0.28 : 0.32; s.buffer = ruidoClic; s.connect(f).connect(g); s.start(t);
  const o = a.createOscillator(), go = a.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(espacio ? 120 : 180 + Math.random() * 30, t + 0.012);
  go.gain.setValueAtTime(0.0001, t); go.gain.exponentialRampToValueAtTime(espacio ? 0.18 : 0.1, t + 0.016); go.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(go).connect(a.destination); o.start(t); o.stop(t + 0.07);
}
function sonidoError() {
  const a = audio(), t = a.currentTime, g = a.createGain(), o = a.createOscillator();
  o.type = "triangle"; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.12);
  g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.15);
}
function sonidoClic() {
  const a = audio(), t = a.currentTime, g = a.createGain(), o = a.createOscillator();
  o.type = "sine"; o.frequency.setValueAtTime(1100, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.04);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.06);
}
/* tipo: "ok" (acierto), "error" (tecla equivocada), "espacio" (fin de palabra: nunca suena como error) */
function sonarTecla(tipo) {
  if (tipo === true) tipo = "ok"; else if (tipo === false) tipo = "error";
  try {
    if (tipo === "error") { if (sonidoErrorOn()) sonidoError(); else if (prefs().sonido) sonidoTecla(false); }
    else if (prefs().sonido) sonidoTecla(tipo === "espacio");
  } catch (e) {}
}
document.addEventListener("click", e => {
  if (!prefs().sonidoClic) return;
  const b = e.target.closest("button, a[href], summary, label.interruptor, label.check");
  if (!b || b.closest(".sheet") || b.disabled) return;
  try { sonidoClic(); } catch (err) {}
}, true);

/* ---------- Objetivo diario ---------- */
const minutosHoy = p => p.tests.filter(t => hoy(new Date(t.d)) === hoy()).reduce((s, t) => s + (t.seg || 0), 0) / 60;
function comprobarObjetivo(segNuevos) {
  const obj = prefs().objetivo; if (!obj) return;
  const ahora = minutosHoy(P()), antes = ahora - (segNuevos || 0) / 60;
  if (antes < obj && ahora >= obj) {
    const espera = $("toast").classList.contains("on") ? 4400 : 300;
    setTimeout(() => aviso(`<span>🎯</span><span><b>Objetivo de hoy cumplido</b><br>${obj} minutos de práctica</span>`), espera);
  }
}
function pintarObjetivo() {
  const el = $("objetivoHoy"); if (!el) return;
  const obj = prefs().objetivo;
  if (!obj) { el.hidden = true; return; }
  const m = minutosHoy(P()), pct = Math.min(100, Math.round(m / obj * 100)), hecho = m >= obj;
  el.hidden = false;
  el.innerHTML = `<div class="obj-txt"><b>${hecho ? "🎯 Objetivo de hoy cumplido" : "Objetivo de hoy"}</b><span>${m < 1 && m > 0 ? "menos de 1" : Math.floor(m)} de ${obj} min</span><button class="enlace" data-a="ajustes">Cambiar</button></div>
    <div class="obj-barra" role="progressbar" aria-label="Minutos de práctica de hoy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
}

/* ---------- Ventana de ajustes ---------- */
function abrirAjustes() { pintarAjustes(); $("mAjustes").hidden = false; }
function pintarAjustes() {
  const pr = prefs();
  document.querySelectorAll("#mAjustes .seg[data-pref]").forEach(s => s.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === String(pr[s.dataset.pref]))));
  $("ajSonido").checked = !!pr.sonido; $("ajSonidoError").checked = sonidoErrorOn(); $("ajSonidoClic").checked = !!pr.sonidoClic;
  $("ajBloqueo").checked = !!pr.bloqueo;
  if (typeof pintarCuentaAjustes === "function") pintarCuentaAjustes();
  if (typeof pintarRankingAjustes === "function") pintarRankingAjustes();
}
$("mAjustes").addEventListener("click", e => {
  const b = e.target.closest(".seg[data-pref] button"); if (!b) return;
  const clave = b.parentElement.dataset.pref;
  cambiarPref(clave, clave === "objetivo" || clave === "precMin" ? +b.dataset.v : b.dataset.v);
});
$("ajSonido").addEventListener("change", e => {
  if (prefs().sonidoError == null) cambiarPref("sonidoError", sonidoErrorOn()); // separa el error del antiguo interruptor único
  cambiarPref("sonido", e.target.checked);
});
$("ajSonidoError").addEventListener("change", e => cambiarPref("sonidoError", e.target.checked));
$("ajSonidoClic").addEventListener("change", e => cambiarPref("sonidoClic", e.target.checked));
$("ajBloqueo").addEventListener("change", e => cambiarPref("bloqueo", e.target.checked));
document.addEventListener("click", e => { if (e.target.closest("[data-a=ajustes]")) abrirAjustes(); });
