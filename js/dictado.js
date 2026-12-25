/* =========================================================
   DICTADOS (/dictados)
   Lee un texto por fragmentos con la voz del navegador (speechSynthesis), el alumno lo escribe y se
   corrige palabra por palabra en su dispositivo. Los textos están en _fuente/dictados.json: generar.py
   los pinta en la página y aquí se leen de ahí. Un texto propio se comparte dentro del enlace (#t=...),
   que no llega ni al servidor ni a las estadísticas (analitica.js quita la almohadilla).
   ========================================================= */
(() => {
  if (!document.getElementById("dictado")) return;
  const CLAVE = "typewrighting-dictados", MAX = 1500;
  const NOMBRE_SIGNO = { ",": "coma", ".": "punto", ";": "punto y coma", ":": "dos puntos", "¿": "abre interrogación", "?": "cierra interrogación",
    "¡": "abre exclamación", "!": "cierra exclamación", "…": "puntos suspensivos", "\"": "comillas", "(": "abre paréntesis", ")": "cierra paréntesis", "—": "raya" };
  /* En un texto propio, un fragmento largo se corta delante de una de estas palabras, para no separar «la | casa».
     Se evita cortar delante de «de» si hay otro sitio, y no se separa «lo | que». Los dictados de la web llevan los cortes puestos a mano. */
  const PEGADAS = new Set("el la los las lo un una".split(" "));
  const CORTE = new Set("y e o u ni que de del con en por para porque hasta cuando a al sin como pero aunque sino donde mientras desde sobre entre si".split(" "));
  let act = null; // { id, titulo, texto, frag, i }

  /* ---------- Texto: fichas (palabras y signos) y fragmentos ---------- */
  const limpiar = s => s.normalize("NFC").replace(/\.{3}/g, "…").replace(/[«»“”„]/g, "\"").replace(/[’‘]/g, "'").replace(/[–―]/g, "—").replace(/\s+/g, " ").trim();
  function fichas(s) {
    const out = [], re = /\d+(?:[.,]\d+)*|[\p{L}\p{N}\p{M}]+(?:[-'][\p{L}\p{N}\p{M}]+)*|[^\s]/gu;
    let m, fin = 0;
    while ((m = re.exec(s))) { out.push({ v: m[0], signo: !/[\p{L}\p{N}]/u.test(m[0]), esp: m.index > fin, ini: m.index, fin: m.index + m[0].length }); fin = m.index + m[0].length; }
    return out;
  }
  function fragmentos(texto, max) {
    const out = [], partes = texto.match(/[^.!?…,;:]+(?:[.,](?=\d)[^.!?…,;:]+)*[.!?…,;:]*["')]*\s*|[.!?…,;:]+\s*/g) || [];
    for (const p of partes) {
      let w = p.trim().split(" ").filter(Boolean);
      while (w.length > max) {
        const objetivo = Math.min(max, Math.ceil(w.length / 2)); let mejor = 0, menor = Infinity;
        for (let i = 2; i <= max && i <= w.length - 2; i++) {
          const p = w[i].toLowerCase(), ant = w[i - 1].toLowerCase(), pena = Math.abs(i - objetivo) + (/^del?$/.test(p) ? 3 : 0);
          if (CORTE.has(p) && !CORTE.has(ant) && !PEGADAS.has(ant) && pena < menor) { mejor = i; menor = pena; }
        }
        let n = mejor || objetivo;
        if (!mejor) while (n > 2 && (PEGADAS.has(w[n - 1].toLowerCase()) || CORTE.has(w[n - 1].toLowerCase()))) n--;
        out.push(w.slice(0, n).join(" ")); w = w.slice(n);
      }
      if (!w.length) continue;
      // Un trozo muy corto («Después,») se une al anterior si es de la misma frase y cabe
      const ant = out[out.length - 1];
      if (ant && !/[.!?…;:]["')]*$/.test(ant) && w.length <= 2 && ant.split(" ").length + w.length <= max) out[out.length - 1] = ant + " " + w.join(" ");
      else out.push(w.join(" "));
    }
    return out;
  }
  function paraVoz(frag, signos, ultimo) {
    if (!signos) return frag;
    const fs = fichas(frag);
    return fs.map((f, i) => {
      if (!f.signo) return (f.esp ? " " : "") + f.v;
      if (f.v === "." && i === fs.length - 1) return ultimo ? ", punto final." : ", punto y seguido.";
      return NOMBRE_SIGNO[f.v] ? `, ${NOMBRE_SIGNO[f.v]}, ` : " " + f.v;
    }).join("").replace(/\s*,(\s*,)+/g, ",").replace(/^[\s,]+/, "");
  }

  /* ---------- Voz ---------- */
  const synth = window.speechSynthesis;
  let voces = [], frase = null, espera = 0, vigia = 0;
  function cargarVoces() {
    if (!synth) return;
    const pref = distribucion() === "la" ? /^es[-_](MX|US|419|AR|CO|CL)/i : /^es[-_]ES/i;
    const nota = v => (pref.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0); // la voz del propio equipo no envía el texto fuera
    voces = synth.getVoices().filter(v => /^es\b/i.test(v.lang.replace("_", "-"))).sort((a, b) => nota(b) - nota(a));
    const sel = $("dictVoz"), antes = sel.value;
    sel.innerHTML = voces.map(v => `<option value="${esc(v.voiceURI)}">${esc(v.name)}${v.localService ? "" : " (por internet)"}</option>`).join("");
    if (voces.some(v => v.voiceURI === antes)) sel.value = antes;
    $("dictVozCaja").hidden = voces.length < 2;
  }
  const aviso = t => { $("dictAviso").textContent = t; $("dictAviso").hidden = !t; };
  const SIN_VOZ = "No se oye el dictado: este navegador no tiene ninguna voz en español. Prueba con Chrome, Edge o Safari, instala una voz en los ajustes de idioma o pide a alguien que te lea el texto, que está bajo cada dictado.";
  const MUDA = "Tu navegador no ha reproducido la voz. Pulsa «Repetir», elige otra voz o prueba con Chrome, Edge o Safari. También puedes pedir a alguien que te lea el texto, que está bajo cada dictado.";
  const falloVoz = () => aviso(voces.length ? MUDA : SIN_VOZ);
  function callar() { clearTimeout(espera); clearTimeout(vigia); frase = null; if (synth) synth.cancel(); }
  function decir(t) {
    if (!synth) { aviso(SIN_VOZ); return; }
    callar();
    const u = frase = new SpeechSynthesisUtterance(t); // la variable de fuera evita que Chrome la descarte a medias
    const v = voces.find(x => x.voiceURI === $("dictVoz").value) || voces[0];
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "es-ES";
    u.rate = +$("dictVel").value;
    let sono = false;
    u.onstart = () => { sono = true; clearTimeout(vigia); aviso(""); };
    u.onend = () => { if (u === frase && !sono) falloVoz(); }; // algunos navegadores terminan la frase sin haberla leído
    u.onerror = e => { if (u === frase && !["canceled", "interrupted"].includes(e.error)) falloVoz(); };
    espera = setTimeout(() => synth.speak(u), 80); // justo después de cancel(), Chrome puede ignorar la frase
    vigia = setTimeout(() => { if (u === frase && !synth.speaking) falloVoz(); }, 4000);
  }

  /* ---------- Hacer el dictado ---------- */
  const signos = () => $("dictSignos").checked && !act.sueltas;
  function abrir(d) {
    callar(); aviso("");
    act = Object.assign({ i: -1 }, d);
    act.frag = d.sueltas || d.frag || fragmentos(d.texto, 7);
    $("dictTit").textContent = d.titulo;
    $("dictTxt").value = ""; $("dictRes").hidden = true; $("dictRes").innerHTML = "";
    $("dictEscribir").hidden = false; $("dictHoja").hidden = false; $("dictLista").hidden = true;
    $("dictSignos").closest("label").hidden = !!d.sueltas; $("dictSignos").disabled = false;
    $("dictSig").textContent = "Empezar"; $("dictSig").disabled = false; $("dictSig").classList.remove("ghost");
    $("dictRep").disabled = true; $("dictCorregir").disabled = true; $("dictCorregir").classList.add("ghost");
    $("dictPaso").textContent = d.sueltas ? `${act.frag.length} ${act.frag.length === 1 ? "palabra" : "palabras"}` : `${act.frag.length} fragmentos`;
    $("dictHoja").scrollIntoView({ block: "start" }); $("dictSig").focus({ preventScroll: true });
  }
  const oirActual = () => decir(paraVoz(act.frag[act.i], signos(), act.i === act.frag.length - 1));
  function siguiente() {
    if (!act) return;
    const n = act.frag.length;
    if (act.i >= n - 1) { $("dictPaso").textContent = "Era el último. Repasa el texto y pulsa «Corregir»."; $("dictTxt").focus({ preventScroll: true }); return; }
    act.i++;
    if (act.i === 0) { $("dictSignos").disabled = true; $("dictRep").disabled = false; $("dictCorregir").disabled = false; medirInicio("dictado-empezado", act.id, { dictado: act.id }); }
    else if (!/\s$/.test($("dictTxt").value) && $("dictTxt").value) $("dictTxt").value += " ";
    const ultimo = act.i === n - 1;
    $("dictSig").textContent = "Siguiente"; $("dictSig").disabled = ultimo; $("dictSig").classList.toggle("ghost", ultimo); $("dictCorregir").classList.toggle("ghost", !ultimo);
    $("dictPaso").textContent = `${act.i + 1} de ${n}${ultimo ? " (el último)" : ""}`;
    oirActual();
    const t = $("dictTxt"); t.focus({ preventScroll: true }); t.selectionStart = t.selectionEnd = t.value.length;
  }
  function repetir() { if (act && act.i >= 0) { oirActual(); $("dictTxt").focus({ preventScroll: true }); } }

  /* ---------- Corrección ---------- */
  const sinTilde = s => s.normalize("NFD").replace(/[\u0301\u0308]/g, "").normalize("NFC");
  function distancia(a, b) {
    let f = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const g = [i]; for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); f = g; }
    return f[b.length];
  }
  function coste(a, b) {
    if (a.v === b.v) return 0;
    if (a.signo !== b.signo) return 9;
    if (a.signo) return .9;
    const x = a.v.toLowerCase(), y = b.v.toLowerCase();
    if (sinTilde(x) === sinTilde(y)) return .2;
    return .3 + 1.6 * distancia(sinTilde(x), sinTilde(y)) / Math.max(x.length, y.length); // muy distintas: mejor «falta» y «sobra»
  }
  /* Empareja lo dictado con lo escrito con el menor coste. Devuelve pares [dictada|null, escrita|null] */
  function alinear(A, B) {
    const n = A.length, m = B.length, hueco = f => f.signo ? .5 : .9, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = 1; i <= n; i++) D[i][0] = D[i - 1][0] + hueco(A[i - 1]);
    for (let j = 1; j <= m; j++) D[0][j] = D[0][j - 1] + hueco(B[j - 1]);
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
      D[i][j] = Math.min(D[i - 1][j - 1] + coste(A[i - 1], B[j - 1]), D[i - 1][j] + hueco(A[i - 1]), D[i][j - 1] + hueco(B[j - 1]));
    const out = []; let i = n, j = m; const igual = (x, y) => Math.abs(x - y) < 1e-9;
    while (i || j) {
      if (i && j && igual(D[i][j], D[i - 1][j - 1] + coste(A[i - 1], B[j - 1]))) out.push([A[--i], B[--j]]);
      else if (i && igual(D[i][j], D[i - 1][j] + hueco(A[i - 1]))) out.push([A[--i], null]);
      else out.push([null, B[--j]]);
    }
    return out.reverse();
  }
  function corregir(texto, escrito, conSignos) {
    const ver = s => { const f = fichas(limpiar(s)); return conSignos ? f : f.filter(x => !x.signo); };
    const pares = alinear(ver(texto), ver(escrito)), c = { tildes: 0, ortografia: 0, mayusculas: 0, signos: 0, faltan: 0, sobran: 0 };
    let bien = 0, total = 0; const falladas = [];
    const filas = pares.map(([a, b]) => {
      const palabra = a && !a.signo; if (palabra) total++;
      let mal = false;
      if (!a) { c[b.signo ? "signos" : "sobran"]++; mal = true; }
      else if (!b) { c[a.signo ? "signos" : "faltan"]++; mal = true; }
      else if (a.v !== b.v) {
        if (a.signo) { c.signos++; mal = true; }
        else {
          const x = a.v.toLowerCase(), y = b.v.toLowerCase();
          if (sinTilde(x) !== sinTilde(y)) { c.ortografia++; mal = true; } else if (x !== y) { c.tildes++; mal = true; }
          if (conSignos && !mal && a.v !== b.v) { c.mayusculas++; mal = true; }
        }
      }
      if (palabra) { if (!mal) bien++; else if (b && a.v.toLowerCase() !== b.v.toLowerCase() || !b) falladas.push(a.v); }
      return { a, b, mal };
    });
    return { filas, c, bien, total, falladas: [...new Set(falladas)], pct: total ? Math.floor(bien / total * 100) : 0 };
  }
  const TIPOS = [["tildes", "tilde", "tildes"], ["ortografia", "falta de ortografía", "faltas de ortografía"], ["mayusculas", "mayúscula o minúscula", "mayúsculas o minúsculas"],
    ["signos", "signo de puntuación", "signos de puntuación"], ["faltan", "palabra que falta", "palabras que faltan"], ["sobran", "palabra que sobra", "palabras que sobran"]];
  function mostrar() {
    callar(); aviso("");
    const r = corregir(act.texto, $("dictTxt").value, signos());
    const sinFallos = !r.filas.some(f => f.mal);
    const lista = TIPOS.filter(([k]) => r.c[k]).map(([k, uno, varios]) => `<li><b>${r.c[k]}</b> ${r.c[k] === 1 ? uno : varios}</li>`).join("");
    const cuerpo = r.filas.map(({ a, b, mal }) => {
      const esp = (a || b).esp ? " " : "";
      if (!mal) return esp + esc(a.v);
      return esp + (b ? `<del><span class="sr">escrito: </span>${esc(b.v)}</del>` : "") + (a && b ? " " : "") + (a ? `<ins><span class="sr">correcto: </span>${esc(a.v)}</ins>` : "");
    }).join("");
    let marca = "";
    if (!act.sueltas && act.id !== "propio" && act.id !== "enlace") { const m = marcas(), antes = m[act.id]; if (!(antes >= r.pct)) guardarMarca(act.id, r.pct); if (antes >= 0) marca = ` · tu mejor resultado: ${Math.max(antes, r.pct)} %`; }
    $("dictRes").innerHTML = `<p class="dict-nota" tabindex="-1" id="dictNota"><b>${r.pct} %</b> de palabras correctas</p>
      <p class="nota">${r.bien} de ${r.total} palabras${marca}</p>
      ${sinFallos ? "<p>Sin errores.</p>" : `<ul class="dict-tipos">${lista}</ul>`}
      <p class="dict-corr">${cuerpo}</p>
      ${sinFallos ? "" : '<p class="nota">Tachado, lo que has escrito; subrayado, la forma correcta.</p>'}
      <div class="res-btns">${r.falladas.length ? '<button class="btn" type="button" data-d="falladas">Practicar las palabras falladas</button>' : ""}<button class="btn ghost" type="button" data-d="otra">Repetir el dictado</button></div>`;
    $("dictEscribir").hidden = true; $("dictRes").hidden = false;
    $("dictRes").onclick = e => {
      const que = e.target.closest("[data-d]")?.dataset.d, d = act;
      if (que === "falladas") abrir({ id: "falladas", titulo: "Palabras falladas", texto: r.falladas.join(" "), sueltas: r.falladas, vuelve: d.vuelve || d });
      if (que === "otra") abrir(d.vuelve || d);
    };
    medir("dictado-terminado", { dictado: act.id, aciertos: r.pct });
    $("dictHoja").scrollIntoView({ block: "start" }); $("dictNota").focus({ preventScroll: true });
  }
  function cerrar() {
    callar(); aviso(""); const id = act && act.id; act = null;
    $("dictHoja").hidden = true; $("dictLista").hidden = false; pintarMarcas();
    const b = document.querySelector(`[data-dictado="${id}"]`); if (b) { b.scrollIntoView({ block: "center" }); b.focus({ preventScroll: true }); } else window.scrollTo(0, 0);
  }

  /* ---------- Mejor resultado de cada dictado (solo en este navegador; no en los ordenadores de una clase) ---------- */
  function marcas() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } }
  function guardarMarca(id, pct) { if (BD.clase) return; try { localStorage.setItem(CLAVE, JSON.stringify(Object.assign(marcas(), { [id]: pct }))); } catch (e) {} }
  function pintarMarcas() { const m = marcas(); document.querySelectorAll("[data-marca]").forEach(s => { const v = m[s.dataset.marca]; s.textContent = v >= 0 ? `Tu mejor resultado: ${v} %` : ""; }); }

  /* ---------- Texto propio y enlace ---------- */
  const aEnlace = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  function deEnlace() {
    const m = location.hash.match(/^#t=([\w-]+)$/); if (!m) return null;
    try { const t = limpiar(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)))); return valido(t) ? t.slice(0, MAX) : null; } catch (e) { return null; }
  }
  const valido = t => /[\p{L}\p{N}]/u.test(t);
  const propio = () => { const t = limpiar($("dictPropio").value); if (valido(t)) return t; $("dictPropioMsg").textContent = "Escribe o pega antes un texto."; $("dictPropio").focus(); return null; };
  function abrirEnlace() { const t = deEnlace(); if (t) abrir({ id: "enlace", titulo: "Te han enviado un dictado", texto: t }); else if (/^#t=/.test(location.hash)) aviso("El enlace del dictado está incompleto. Pide que te lo envíen otra vez."); }

  $("dictLista").addEventListener("click", e => {
    const b = e.target.closest("[data-dictado]"); if (!b) return;
    const art = b.closest("article"), texto = art.querySelector("[data-texto]").textContent, w = texto.split(" ");
    abrir({ id: b.dataset.dictado, titulo: art.querySelector("h3").textContent, texto, frag: b.dataset.cortes.split(",").map(n => w.splice(0, +n).join(" ")) });
  });
  $("dictSig").onclick = siguiente; $("dictRep").onclick = repetir; $("dictCorregir").onclick = mostrar; $("dictSalir").onclick = cerrar;
  $("dictTxt").addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault(); if (e.repeat) return;
    if (e.shiftKey) repetir(); else siguiente();
  });
  $("dictOir").onclick = () => { const t = propio(); if (t) { $("dictPropioMsg").textContent = ""; abrir({ id: "propio", titulo: "Tu dictado", texto: t }); } };
  $("dictEnlace").onclick = async () => {
    const t = propio(); if (!t) return;
    const url = location.origin + "/dictados#t=" + aEnlace(t);
    try { await navigator.clipboard.writeText(url); $("dictPropioMsg").textContent = "Enlace copiado."; }
    catch (e) { $("dictPropioMsg").innerHTML = `Copia este enlace: <a href="${esc(url)}">${esc(url)}</a>`; }
    medir("dictado-enlace");
  };
  window.addEventListener("pagehide", callar);
  window.addEventListener("hashchange", abrirEnlace);
  if (synth) { cargarVoces(); synth.addEventListener?.("voiceschanged", cargarVoces); }
  pintarMarcas(); abrirEnlace();
})();
