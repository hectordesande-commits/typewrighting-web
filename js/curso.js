/* =========================================================
   CURSO: unidades (MUNDOS en el código), niveles y rondas
   - Genera un ejercicio nuevo en cada ronda (nunca se repite igual).
   - Las filas de letras y la de números se trabajan dedo a dedo (tipo "dedos").
   - Las rondas insisten en tus teclas débiles y en las que fallaste en la ronda anterior.
   - Si pasas del máximo de errores, la ronda se corta.
   - Progreso en p.curso3 / p.desbloq3. El curso anterior (p.curso2 / p.desbloq2,
     hasta diciembre de 2026) se migra solo: nadie pierde unidades desbloqueadas.
   ========================================================= */

/* ---------- Preparar la lista de niveles ---------- */
const NIVELES = [];
let _palCache = {};
const PUNT_FILA = ",.-";
(function () {
  let conj = "", dig = "";
  MUNDOS.forEach(m => m.niveles.forEach((l, i) => {
    l.m = m.id; l.s = i + 1; l.id = `${m.id}-${i + 1}`; l.g = NIVELES.length + 1;
    if (l.tipo === "dedos" || l.tipo === "examen") {
      const num = /\d/.test(l.k);
      const prev = num ? dig : conj;
      l.nuevas = [...l.k].filter(c => !prev.includes(c));
      if (num) { dig += l.nuevas.join(""); l.conj = dig; l.num = true; }
      else { conj += l.nuevas.join(""); l.conj = conj; l.letras = conj; }
      // Sin palabras reales posibles (inicio de la fila guía) no hay ronda de palabras; sin teclas
      // conocidas de antes (primer nivel) tampoco hay ronda de mezcla: serían repeticiones de lo mismo.
      const hayPalabras = num || palabrasCon(conj.replace(/[,.\-]/g, "")).length >= 8;
      l.plan = l.tipo === "examen" ? ["examen"]
        : ["reconocer", "alternar", "mezcla", "palabras", "todo"].filter(k => (k !== "reconocer" || l.nuevas.length)
            && (k !== "palabras" || hayPalabras) && (k !== "mezcla" || l.nuevas.length < l.conj.length)).slice(-l.rondas);
      if (l.plan.length !== l.rondas) console.warn("Rondas del nivel " + l.id + " no coinciden con su plan", l.plan);
    } else if (m.id <= 3) l.letras = conj;
    if (l.tipo === "numeros") l.digitos = dig || "0123456789";
    l.marca = l.tipo === "dedos" ? [...l.k]
      : l.tipo === "mayus" ? (l.lado === "izq" ? ["shl"] : l.lado === "der" ? ["shr"] : ["shl", "shr"])
      : l.tipo === "tildes" ? (l.k === "ü" ? ["´", "shl", "u"] : ["´"])
      : l.tipo === "signos" && l.k !== "todo" && l.k !== ".," ? [...l.k]
      : l.tipo === "simbolos" && l.k !== "todo" ? [...l.k] : [];
    NIVELES.push(l);
  }));
})();
const nivelPorId = id => NIVELES.find(l => l.id === id);
const mundoDe = l => MUNDOS[l.m - 1];
const NOMBRE_RONDA = { reconocer: "Reconocimiento", mezcla: "Con las que ya sabes", examen: "Examen" };
function nombreRonda(l, r) {
  if (l.jefe) return "Examen";
  if (!l.plan) return `Ronda ${r + 1}`;
  const k = l.plan[r];
  if (k === "alternar") return l.nuevas.length ? "Solo las teclas nuevas" : l.k.length >= 10 ? "Toda la fila" : "Alternancia de dedos";
  if (k === "palabras") return l.num ? "Números y palabras" : palabrasNivel(l, true).length >= 8 ? "Palabras" : "Grupos de letras";
  if (k === "todo") return l.num ? "Cantidades" : "Todo junto";
  return NOMBRE_RONDA[k] || `Ronda ${r + 1}`;
}
const QUE_RONDA = {
  reconocer: "las teclas nuevas, despacio y en patrones fijos, saliendo de la fila guía y volviendo a ella",
  alternar: "solo las teclas del nivel, mezcladas al azar",
  mezcla: "las teclas del nivel junto con las que ya conoces",
  palabras: "palabras reales que contienen las teclas del nivel",
  todo: "un ejercicio más largo con todo lo aprendido hasta ahora"
};

/* ---------- Estado del alumno y migración del curso anterior ---------- */
const CURSO_V2 = [7, 7, 7, 6, 5, 6, 7, 8, 6, 6]; // niveles por unidad del curso anterior (hasta la v21)
const estadoNuevo = () => ({ ronda: 0, suma: 0, estrellas: 0, ppm: 0, acc: 0, intentos: 0, fallidas: 0, foco: [], hecho: false });
/* Traslada el avance del curso anterior: se conservan las unidades completadas (todos sus niveles
   quedan superados con la nota media que tenías) y el punto hasta el que estaba desbloqueado.
   Es idempotente y solo sube el progreso: se puede llamar tantas veces como haga falta. */
function migrarCurso(p) {
  if (!p) return p;
  p.curso3 = p.curso3 || {};
  if (typeof p.desbloq3 !== "number") p.desbloq3 = 0;
  const viejo = p.curso2 || {};
  let d2 = p.desbloq2 || 0;
  if (!d2 && (p.desbloq || 1) > 1) { // quien venía del primer curso de 24 lecciones
    const d = p.desbloq, u = d <= 6 ? 1 : d <= 12 ? 2 : d <= 18 ? 3 : 4;
    d2 = CURSO_V2.slice(0, u - 1).reduce((a, b) => a + b, 0) + 1;
  }
  const hechos = Object.keys(viejo).filter(k => viejo[k]?.hecho).sort();
  const firma = d2 + ":" + hechos.join(",");
  if (p.migrado2 === firma) return p;
  let base = 0;
  for (let u = 1; u <= 10; u++) {
    const n = CURSO_V2[u - 1], niv = MUNDOS[u - 1].niveles;
    if (d2 > base && d2 <= base + n) { // el nivel desbloqueado más alto estaba en esta unidad
      const k = d2 - base - 1, idx = Math.round(k / (n - 1) * (niv.length - 1));
      p.desbloq3 = Math.max(p.desbloq3, niv[idx].g);
    }
    if (n === niv.length && !viejo[`${u}-${n}`]?.hecho) { // unidad con los mismos niveles que antes: se copian uno a uno
      niv.forEach((l, i) => {
        const o = viejo[`${u}-${i + 1}`]; if (!o?.hecho) return;
        const c = p.curso3[l.id] || (p.curso3[l.id] = estadoNuevo());
        if (!c.hecho) { c.hecho = true; c.estrellas = Math.max(c.estrellas || 0, o.estrellas || 1); c.migrado = true; }
      });
    }
    if (viejo[`${u}-${n}`]?.hecho) { // examen aprobado: la unidad entera cuenta como completada
      const notas = Array.from({ length: n }, (_, i) => viejo[`${u}-${i + 1}`]).filter(c => c?.hecho).map(c => c.estrellas || 1);
      const est = Math.max(1, Math.round(notas.reduce((a, b) => a + b, 0) / notas.length));
      niv.forEach(l => {
        const c = p.curso3[l.id] || (p.curso3[l.id] = estadoNuevo());
        if (!c.hecho) { c.hecho = true; c.estrellas = Math.max(c.estrellas || 0, est); c.migrado = true; }
      });
      p.desbloq3 = Math.max(p.desbloq3, (MUNDOS[u] ? MUNDOS[u].niveles[0] : niv[niv.length - 1]).g);
    }
    base += n;
  }
  p.migrado2 = firma;
  return p;
}
function progreso() {
  const p = migrarCurso(P());
  if (!p.desbloq3) p.desbloq3 = 1;
  return p;
}
/* PRÁCTICA LIBRE: un nivel de una unidad aún bloqueada se puede practicar, pero sus rondas se guardan
   en ESTADO_LIBRE (solo en memoria): no dan estrellas, no desbloquean nada y no cambian el progreso. */
let LIBRE = false;
const ESTADO_LIBRE = {};
function estado(l) {
  if (LIBRE) return ESTADO_LIBRE[l.id] || (ESTADO_LIBRE[l.id] = estadoNuevo());
  const p = progreso();
  return p.curso3[l.id] || (p.curso3[l.id] = estadoNuevo());
}
/* CERTIFICADO DE FIN DE CURSO: exige los 74 niveles superados en p.curso3. La práctica libre guarda en
   ESTADO_LIBRE (nunca en p.curso3) y la prueba de nivel solo desbloquea, así que ninguna de las dos lo da.
   Los niveles traídos del curso anterior (migrado) sí cuentan: se aprobaron de verdad en aquella versión. */
const cursoCompleto = p => { migrarCurso(p); return NIVELES.every(l => p.curso3?.[l.id]?.hecho); };
function datosFinCurso(p) {
  if (!cursoCompleto(p)) return null;
  if (!p.cursoFin) { p.cursoFin = Date.now(); guardar(); } // quien ya lo tenía completo antes de existir el certificado
  const ex = p.curso3[NIVELES[NIVELES.length - 1].id];
  return { d: p.cursoFin, estrellas: estrellasCurso(p), max: NIVELES.length * 3, ppm: ex.ppm || 0, acc: ex.acc || 0 };
}
const nivelesHechos = p => { migrarCurso(p); return NIVELES.filter(l => p.curso3?.[l.id]?.hecho).length; };
const estrellasCurso = p => NIVELES.reduce((s, l) => s + (p.curso3?.[l.id]?.estrellas || 0), 0);
function nivelActual(p) {
  progreso();
  // En una clase, el profesor puede abrir niveles más adelantados: el actual es el primero sin hacer
  if (enClase()) return NIVELES.find(l => l.g <= p.desbloq3 && !p.curso3[l.id]?.hecho && !saltado(p, l)) || NIVELES[Math.min(p.desbloq3, NIVELES.length) - 1];
  return NIVELES[Math.min(p.desbloq3, NIVELES.length) - 1];
}
const examenDe = m => MUNDOS[m - 1].niveles[MUNDOS[m - 1].niveles.length - 1].id;
/* SALTAR UNIDADES CON EL EXAMEN. El examen de una unidad abierta se puede hacer sin pasar por sus niveles; los de las
   filas de letras (1 a 3) están siempre abiertos, porque cada uno incluye también las letras de las unidades anteriores.
   Aprobarlo abre la unidad siguiente. Los niveles que quedan sin hacer son «saltados»: no se guarda nada aparte (se
   deduce del examen aprobado), no dan estrellas y no cuentan como superados (tareas de clase y certificado). */
const ULTIMA_LETRAS = 3;
const examenAbierto = (p, l) => !!l.jefe && (l.m <= ULTIMA_LETRAS || mundoDe(l).niveles[0].g <= p.desbloq3);
const unidadAprobada = (p, m) => MUNDOS.some(u => (u.id === m || m <= ULTIMA_LETRAS && u.id > m && u.id <= ULTIMA_LETRAS) && p.curso3?.[examenDe(u.id)]?.hecho);
const saltado = (p, l) => !p.curso3?.[l.id]?.hecho && unidadAprobada(p, l.m);
/* Niveles que se ahorra quien apruebe ahora el examen l */
const queSalta = (p, l) => NIVELES.filter(x => (x.m === l.m || l.m <= ULTIMA_LETRAS && x.m < l.m) && x !== l && !p.curso3?.[x.id]?.hecho && !unidadAprobada(p, x.m));
const unidadesDe = L => { const u = [...new Set(L.map(x => x.m))]; return u.length > 1 ? `las unidades ${u.slice(0, -1).join(", ")} y ${u[u.length - 1]}` : `la unidad ${u[0]}`; };
const datosExamen = l => `${l.ppm} palabras por minuto como mínimo y ${l.fallos} errores como máximo`;
const nivelesQue = n => pl(n, "nivel", "niveles");
/* Una unidad sin empezar se abre por su pantalla de explicación (probar solo el examen no la da por empezada) */
const unidadEmpezada = (p, m) => MUNDOS[m - 1].niveles.some(l => p.curso3?.[l.id]?.hecho || !l.jefe && p.curso3?.[l.id]?.hecho || p.curso3?.[l.id]?.ronda || p.curso3?.[l.id]?.intentos);
const enlaceNivel = (l, p = progreso()) => l.s === 1 && !unidadEmpezada(p, l.m) ? `#unidad-${l.m}` : `#nivel-${l.id}`;

/* ---------- Generadores de ejercicios ---------- */
const rnd = n => Math.floor(Math.random() * n);
const VOCALES = "aeiou";
const esLetra = c => /[a-zñ]/.test(c);
function palabrasCon(letras) {
  if (_palCache[letras]) return _palCache[letras];
  const ok = new Set(letras);
  const todas = [...new Set(BANCO.concat(PALABRAS, FRECUENTES, LARGAS))];
  return (_palCache[letras] = todas.filter(w => [...w].every(c => ok.has(c))));
}
/* Palabras reales del nivel: solo con teclas conocidas y, si se pide, con alguna tecla del nivel */
function palabrasNivel(l, conFoco) {
  const pal = palabrasCon(l.conj.replace(/[,.\-]/g, ""));
  const foco = [...l.k].filter(esLetra);
  return conFoco && foco.length ? pal.filter(w => foco.some(c => w.includes(c))) : pal;
}
function elegirPesado(lista, prioridad) {
  const bolsa = lista.flatMap(w => Array(1 + prioridad.reduce((s, [cs, peso]) => s + (cs.some(c => w.includes(c)) ? peso : 0), 0)).fill(w));
  return azar(bolsa);
}
const MALSONANTES = new Set("caca cacas culo culos pedo pedos puta puto putas putos teta tetas polla pene coño mierda cojon joder follar mear meo".split(" "));
function pseudo(conocidas, foco, intento = 0) {
  const v = conocidas.filter(c => VOCALES.includes(c)), co = conocidas.filter(c => !VOCALES.includes(c));
  const len = 2 + rnd(3); let s = "";
  for (let i = 0; i < len; i++) {
    const pool = v.length && co.length ? (i % 2 ? v : co) : conocidas;
    const fp = foco.filter(c => pool.includes(c));
    s += Math.random() < .5 && fp.length ? azar(fp) : azar(pool);
  }
  if (foco.length && !foco.some(c => s.includes(c))) s = s.slice(0, -1) + azar(foco);
  return MALSONANTES.has(s) && intento < 5 ? pseudo(conocidas, foco, intento + 1) : s;
}
/* Coloca los signos de la fila inferior donde se escriben de verdad: coma y punto al final, guion en medio */
function conSignos(letras, signos, relleno) {
  let w = letras || relleno();
  signos.forEach(s => {
    if (s === "-") w = w + "-" + relleno(); // el guion une dos palabras: sur-este, franco-alemán
    else if (!/[,.]$/.test(w)) w += s;
  });
  return w;
}
function anadirSignos(w, l, prob) {
  const punt = [...(l.conj || l.letras || "")].filter(c => PUNT_FILA.includes(c));
  if (!punt.length || Math.random() > prob) return w;
  const delNivel = [...(l.k || "")].filter(c => punt.includes(c));
  const c = delNivel.length && Math.random() < .7 ? azar(delNivel) : azar(punt);
  return conSignos(w, [c], () => pseudo([...l.conj].filter(esLetra), []));
}
/* Elige teclas repartiendo por igual: la menos usada tiene más probabilidad de salir */
function repartidor(teclas, extra = []) {
  const uso = Object.fromEntries(teclas.map(t => [t, 0]));
  return () => {
    if (extra.length && Math.random() < .25) return azar(extra);
    const min = Math.min(...Object.values(uso)), cand = teclas.filter(t => uso[t] <= min + 1);
    const t = azar(cand); uso[t]++; return t;
  };
}
function numeroCon(dig, foco) {
  const len = 2 + rnd(3); let s = "";
  for (let i = 0; i < len; i++) s += Math.random() < .5 && foco.length ? azar(foco) : azar(dig);
  if (foco.length && !foco.some(c => s.includes(c))) s = s.slice(0, -1) + azar(foco);
  if (s.length > 1 && s[0] === "0") s = (azar(dig.filter(d => d !== "0")) || "1") + s.slice(1);
  return s;
}
/* Genera palabras hasta llegar a unos c caracteres. rep: cuántas veces seguidas se escribe cada
   grupo (jfkd jfkd jfkd): la repetición inmediata es lo que automatiza el gesto de cada dedo. */
function hastaCaracteres(c, siguiente, rep = 1) {
  const out = []; let len = 0, guard = 0, ultimo = "", i = 0;
  while (len < c && guard++ < 800) {
    const w = siguiente(i);
    if (!w || w === ultimo) continue;
    i++; ultimo = w;
    for (let k = 0; k < rep && len < c; k++) { out.push(w); len += w.length + 1; }
  }
  return out.join(" ");
}
const REPETIR = { reconocer: 4, alternar: 3, mezcla: 2, palabras: 2, todo: 1, examen: 1 };
/* Niveles por dedos: cinco tipos de ronda (ver QUE_RONDA) */
const ANCLA = { r: "f", t: "f", y: "j", u: "j", e: "d", i: "k", w: "s", o: "l", q: "a", p: "ñ", v: "f", b: "f", n: "j", m: "j", c: "d", x: "s", z: "a",
  4: "f", 5: "f", 6: "j", 7: "j", 3: "d", 8: "k", 2: "s", 9: "l", 1: "a", 0: "ñ" };
function rondaDedos(l, r, foco) {
  const tipo = l.plan[Math.min(r, l.plan.length - 1)];
  const k = [...l.k], letrasK = k.filter(c => esLetra(c) || /\d/.test(c)), signosK = k.filter(c => PUNT_FILA.includes(c));
  const conj = [...l.conj], conocLetras = conj.filter(esLetra);
  const focoOk = foco.filter(c => conj.includes(c));
  const debiles = l.num ? [] : teclasDebiles(P(), l.conj);
  const relleno = () => pseudo(conocLetras.length ? conocLetras : ["a"], []);
  const c = l.c || 120, R = REPETIR[tipo] || 1;
  if (l.num) return rondaNumeros(l, tipo, c, letrasK, focoOk);
  if (tipo === "reconocer") {
    const nuevas = l.nuevas.filter(esLetra), sig = l.nuevas.filter(c => PUNT_FILA.includes(c));
    const intro = [];
    nuevas.forEach(x => { intro.push(x.repeat(3)); const a = ANCLA[x]; if (a && a !== x && conj.includes(a)) intro.push(a + x + a, x + a + x); });
    const par = [];
    for (const x of nuevas) for (const y of nuevas) if (x !== y) par.push(x + y, x + x + y, x + y + x);
    sig.forEach(s => { const base = nuevas[0] || azar(conocLetras); intro.push(conSignos(base + base, [s], relleno)); });
    const pool = intro.concat(par.length ? par : nuevas.map(x => x + azar(conocLetras.length ? conocLetras : [x]) + x));
    return hastaCaracteres(c, i => i < intro.length ? intro[i]
      : Math.random() < .2 && sig.length ? conSignos(Array.from({ length: 2 + rnd(2) }, () => azar(nuevas.length ? nuevas : conocLetras)).join(""), [azar(sig)], relleno)
      : azar(pool), R);
  }
  if (tipo === "alternar") {
    // Con una sola letra nueva (C, X, Z) se alterna con la tecla de la fila guía del mismo dedo
    const base = letrasK.length >= 2 ? letrasK : letrasK.length ? [...new Set(letrasK.concat(letrasK.map(x => ANCLA[x]).filter(a => a && conj.includes(a))))] : conocLetras;
    const pick = repartidor(base, focoOk);
    return hastaCaracteres(c, () => {
      const g = Array.from({ length: 2 + rnd(4) }, pick).join("");
      return signosK.length && Math.random() < .3 ? conSignos(g, [azar(signosK)], relleno) : g;
    }, R);
  }
  if (tipo === "mezcla") {
    const fk = letrasK.concat(focoOk);
    return hastaCaracteres(c, () => {
      const w = pseudo(conocLetras, fk);
      return signosK.length && Math.random() < .3 ? conSignos(w, [azar(signosK)], relleno) : anadirSignos(w, l, .1);
    }, R);
  }
  const prio = [[letrasK, 4], [debiles, 2], [focoOk, 4]];
  if (tipo === "palabras") {
    const pal = palabrasNivel(l, true), todas = palabrasNivel(l, false);
    const palabra = () => todas.length ? azar(todas) : relleno();
    return hastaCaracteres(c, () => {
      let w = pal.length >= 8 && Math.random() < .8 ? elegirPesado(pal, prio) : todas.length >= 8 && Math.random() < .4 ? azar(todas) : pseudo(conocLetras, letrasK.concat(focoOk));
      return signosK.length && Math.random() < .3 ? conSignos(w, [azar(signosK)], palabra) : anadirSignos(w, l, .12);
    }, R);
  }
  // todo y examen: sobre todo palabras reales, con algún grupo inventado y los signos conocidos
  const todas = palabrasNivel(l, false), prioT = tipo === "examen" ? [[debiles, 2], [focoOk, 4]] : prio;
  return hastaCaracteres(c, () => {
    const w = todas.length >= 8 && Math.random() < .75 ? elegirPesado(todas, prioT) : pseudo(conocLetras, tipo === "examen" ? focoOk : letrasK.concat(focoOk));
    return signosK.length && Math.random() < .25 ? conSignos(w, [azar(signosK)], relleno) : anadirSignos(w, l, .15);
  });
}
function rondaNumeros(l, tipo, c, nuevasK, foco) {
  const dig = [...l.conj], fk = nuevasK.concat(foco.filter(d => /\d/.test(d)));
  const palabras = FRECUENTES.slice(0, 80);
  if (tipo === "reconocer") {
    const intro = [];
    l.nuevas.forEach(x => { intro.push(x.repeat(3)); const a = ANCLA[x]; intro.push(a + x + a); });
    const par = []; for (const x of l.nuevas) for (const y of l.nuevas) if (x !== y) par.push(x + y, x + x + y, x + y + x);
    return hastaCaracteres(c, i => i < intro.length ? intro[i] : azar(par.length ? par : intro), REPETIR.reconocer);
  }
  if (tipo === "alternar") { const pick = repartidor(nuevasK.length ? nuevasK : dig, foco); return hastaCaracteres(c, () => Array.from({ length: 2 + rnd(3) }, pick).join(""), REPETIR.alternar); }
  if (tipo === "mezcla") return hastaCaracteres(c, () => numeroCon(dig, fk), REPETIR.mezcla);
  if (tipo === "palabras") return hastaCaracteres(c, i => i % 2 ? numeroCon(dig, fk) : azar(palabras), REPETIR.palabras);
  const frases = CANTIDADES.map(f => f.replace(/\{n\}/g, () => numeroCon(dig, fk)).replace("{mes}", azar(MESES)));
  return frasesHastaCar(frases, c);
}
function frasesHastaCar(lista, c) {
  let out = "", usadas = mezclar(lista), i = 0;
  while (out.length < c) { out += (out ? " " : "") + usadas[i % usadas.length]; i++; if (i % usadas.length === 0) usadas = mezclar(lista); }
  return out;
}

const GEN = {
  dedos(l, n, r, foco) { return rondaDedos(l, r, foco); },
  examen(l, n, r, foco) { return rondaDedos(l, 0, foco); },
  palabras(l, n, r, foco) {
    const letras = l.letras.replace(/[,.\-]/g, ""), conoc = [...letras];
    const pal = palabrasCon(letras);
    const prio = [[teclasDebiles(P(), l.letras), 3], [foco, 4]];
    const out = [];
    while (out.length < n) {
      let w = pal.length > 6 && Math.random() < .85 ? elegirPesado(pal, prio) : pseudo(conoc, foco);
      w = anadirSignos(w, l, .12);
      if (out[out.length - 1] !== w) out.push(w);
    }
    return out.join(" ");
  },
  silabas(l, n) {
    return repetidas(n, () => Math.random() < .5 ? azar(SILABAS) : azar(SILABAS) + azar(SILABAS), 2);
  },
  frecuentes(l, n, r, foco) {
    const lista = FRECUENTES.slice(l.de, l.a);
    return repetidas(n, () => elegirPesado(lista, [[foco, 3]]), 2);
  },
  largas(l, n, r, foco) {
    const lista = LARGAS.filter(w => w.length >= 7);
    return mezclar(lista).concat(mezclar(lista)).slice(0, n).join(" ");
  },
  pares(l, n) {
    let out = [];
    while (out.length < n) out = out.concat(azar(PARES).split(" "));
    return out.join(" ");
  },
  mayus(l, n) {
    if (l.lado === "frases") return frasesHasta(FRASES_MAYUS, n);
    const der = "yuiophjklñnm", izq = "qwertasdfgzxcvb";
    const cap = w => w[0].toUpperCase() + w.slice(1);
    const sinTilde = PALABRAS.filter(w => /^[a-zñ]+$/.test(w));
    let candidatos;
    if (l.lado === "nombres") candidatos = NOMBRES.concat(LUGARES);
    else {
      const lado = l.lado === "izq" ? der : izq;
      candidatos = NOMBRES.concat(LUGARES).filter(w => lado.includes(w[0].toLowerCase()))
        .concat(sinTilde.filter(w => lado.includes(w[0])).map(cap));
    }
    return repetidas(n, () => Math.random() < .7 ? azar(candidatos) : azar(sinTilde), l.lado === "nombres" ? 1 : 2);
  },
  tildes(l, n) {
    let lista;
    if (l.k === "ü") lista = DIERESIS;
    else if (l.k === "frecuentes") lista = TILDES_FREC;
    else lista = TILDES.concat(PALABRAS).filter(w => [...l.k].some(c => w.includes(c)));
    const normales = PALABRAS.filter(w => /^[a-zñ]+$/.test(w));
    return repetidas(n, () => Math.random() < .65 ? azar(lista) : azar(normales), 2);
  },
  signos(l, n) { return frasesHasta(SIGNOS[l.k], n); },
  numeros(l, n) {
    const fechas = [
      () => `el ${1 + rnd(28)} de ${azar(MESES)}`, () => `a las ${rnd(24)}:${String(rnd(12) * 5).padStart(2, "0")}`,
      () => `${1 + rnd(28)} de ${azar(MESES)} de ${1950 + rnd(80)}`, () => `en ${1900 + rnd(130)}`, () => `de ${8 + rnd(4)}:00 a ${13 + rnd(8)}:30`];
    const cantidades = () => azar(CANTIDADES).replace(/\{n\}/g, () => String(2 + rnd(Math.random() < .5 ? 20 : 900))).replace("{mes}", azar(MESES));
    const lista = Array.from({ length: 24 }, (_, i) => i % 2 ? cantidades() : azar(fechas)() + ".");
    return frasesHasta(lista, n);
  },
  simbolos(l, n) {
    const rellenar = s => s.replace(/\{n\}/g, () => String(1 + rnd(99))).replace(/\{nombre\}/g, () => azar(NOMBRES).toLowerCase());
    const lista = SIMBOLOS[l.k];
    if (l.k === "todo") return frasesHasta(lista.map(rellenar), n);
    const normales = FRECUENTES.slice(0, 60), out = [];
    while (out.length < n) {
      if (Math.random() < .7) out.push(...rellenar(azar(lista)).split(" ")); else out.push(azar(normales));
    }
    return out.slice(0, n + 3).join(" ");
  },
  frases(l, n) { return frasesHasta(l.pool === "tildes" ? FRASES_TILDE : FRASES_CURSO.concat(FRASES_EXTRA), n); },
  texto(l) {
    const lista = TEXTOS.filter(t => t.n === l.n), prev = estado(l).ultimoTexto;
    const t = azar(lista.filter(x => x.id !== prev).length ? lista.filter(x => x.id !== prev) : lista);
    estado(l).ultimoTexto = t.id;
    return t.x;
  },
  /* Examen de las unidades temáticas: mezcla los niveles anteriores */
  mezcla(l, n, r, foco) {
    const m = mundoDe(l);
    const otros = m.niveles.filter(x => !x.jefe);
    let out = [];
    while (out.length < n) { const o = azar(otros); out = out.concat(GEN[o.tipo](o, 8, o.plan ? o.plan.length - 1 : 2, foco).split(" ")); }
    return out.slice(0, n).join(" ");
  }
};
/* n palabras, cada una escrita rep veces seguidas */
function repetidas(n, siguiente, rep) {
  const out = []; let ultimo = "", guard = 0;
  while (out.length < n && guard++ < 2000) { const w = siguiente(); if (w === ultimo) continue; ultimo = w; for (let k = 0; k < rep && out.length < n; k++) out.push(w); }
  return out.join(" ");
}
function frasesHasta(lista, n) {
  let out = [], usadas = mezclar(lista), i = 0;
  while (out.length < n) { out = out.concat(usadas[i % usadas.length].split(" ")); i++; if (i % usadas.length === 0) usadas = mezclar(lista); }
  return out.join(" ");
}
function generarRonda(l, r) {
  const c = estado(l), foco = c.foco || [];
  const n = l.jefe || l.tipo === "texto" || l.c ? l.n : l.n + r * 3;
  return GEN[l.tipo](l, n, r, foco);
}

/* ---------- Juegos dentro del curso ----------
   Tras estos niveles se ofrece un juego que solo usa las teclas aprendidas hasta ahí (?hasta=nivel, ver juegos.js).
   Es opcional: no da estrellas ni desbloquea nada. Lluvia de palabras necesita palabras reales, por eso empieza en el 1-9. */
const JUEGO_TRAS = { "1-3": "teclas", "1-6": "teclas", "1-9": "lluvia", "2-2": "teclas", "2-5": "lluvia", "2-8": "lluvia", "3-2": "teclas", "3-5": "lluvia", "3-8": "lluvia" };
const NOMBRE_JUEGO = { teclas: "Teclas relámpago", lluvia: "Lluvia de palabras" };
const urlJuegoCurso = id => `/juego-${JUEGO_TRAS[id] === "teclas" ? "teclas-relampago" : "lluvia-de-palabras"}?hasta=${id}`;

/* ---------- Mapa del curso ---------- */
const minutosNivel = l => Math.max(1, Math.round(l.rondas * (l.c || l.n * 6.2) / (Math.max(l.ppm, 6) * 5 + 10)));
const maxNivel = l => (l.tr > 1 ? l.fallos * l.tr : l.fallos) * (l.jefe ? 1 : Math.max(1, l.rondas));
function reglasTexto(l) {
  return `unos ${minutosNivel(l)} min · máx. ${maxNivel(l)} errores${l.ppm ? ` · mín. ${l.ppm} palabras por minuto` : ""}`;
}
const NOMBRE_TECLA = { ",": "coma", ".": "punto", "-": "guion" };
function teclasDeNivel(l) {
  if (l.tipo === "dedos") return [...l.k].map(c => NOMBRE_TECLA[c] || c.toUpperCase()).join(" ");
  if (l.marca.length) return l.marca.map(c => c === "shl" ? "Mayús izq." : c === "shr" ? "Mayús der." : c.toUpperCase()).filter((x, i, a) => a.indexOf(x) === i).join(" ");
  return "";
}
RUTAS.curso = () => {
  const p = progreso(), C = p.curso3, actual = nivelActual(p);
  const hechos = nivelesHechos(p), est = estrellasCurso(p), nSalt = NIVELES.filter(l => saltado(p, l)).length;
  $("progCurso").innerHTML = `<b>${hechos} de ${NIVELES.length} niveles</b>${nSalt ? ` · ${pl(nSalt, "saltado", "saltados")}` : ""} · ${est} de ${NIVELES.length * 3} ★<div class="barra"><i style="width:${(hechos + nSalt) / NIVELES.length * 100}%"></i></div>`
    + (hechos === NIVELES.length ? `<p class="cert-curso-aviso"><b>Curso completado.</b> <button class="btn" data-a="cert-curso">Ver tu certificado</button></p>`
      : `<p class="nota cert-curso-aviso">Al superar los ${NIVELES.length} niveles obtienes un certificado de fin de curso con tu nombre.${nSalt ? " Los saltados no cuentan, pero puedes hacerlos cuando quieras." : ""}</p>`);
  const base = hechoCurso(C, "base");
  const primero = !base && !hechos; // quien llega de cero: la primera lección es el paso destacado
  $("lbEntrada").innerHTML = `${avisoTeclado()}<a class="card lb-entrada${primero ? " primero" : ""}" href="#primera-leccion"><span class="mundo-num">${base ? "✓" : "0"}</span><span><b>Primera lección: coloca los dedos</b><small>${base ? "Hecha. Puedes repasarla cuando quieras." : "Empieza por aquí: qué es la mecanografía, cómo sentarse y qué dedo va en cada tecla. Unos 5 minutos."}</small></span>${primero ? `<span class="btn">Empezar</span>` : ""}</a>`;
  pintarAvisoNivel(p, actual, primero);
  $("mundos").innerHTML = MUNDOS.map(m => {
    const niv = m.niveles, hm = niv.filter(l => C[l.id]?.hecho).length;
    const bloq = niv[0].g > p.desbloq3, completo = hm === niv.length, salt = unidadAprobada(p, m.id) && !completo, ex = niv[niv.length - 1], ahorra = unidadAprobada(p, m.id) ? [] : queSalta(p, ex);
    return `<details class="mundo${bloq ? " bloq" : ""}${completo || salt ? " completo" : ""}" ${m.id === actual.m ? "open" : ""}>
      <summary><span class="mundo-num">${completo || salt ? "✓" : m.id}</span><span class="mundo-tit"><b>Unidad ${m.id}: ${esc(m.t)}</b><small>${esc(m.d)}</small></span>
        <span class="mundo-prog">${bloq ? "🔒" : salt ? "Saltada" : `${hm}/${niv.length}`}<i style="--p:${hm / niv.length * 100}%"></i></span></summary>
      ${bloq ? `<p class="mundo-aviso">Aprueba el examen de la unidad ${m.id - 1} para entrar. También puedes <a href="#unidad-${m.id}">practicarla en modo libre</a>, sin que cuente para tu progreso.</p>` : ""}
      ${ahorra.length && examenAbierto(p, ex) ? `<p class="mundo-saltar"><span><b>¿Ya te sabes ${unidadesDe(ahorra)}?</b> Aprueba este examen y te saltas ${nivelesQue(ahorra.length)}: ${datosExamen(ex)}.</span><a class="btn ghost" href="#nivel-${ex.id}">Hacer el examen</a></p>` : ""}
      <p class="mundo-ex"><a href="#unidad-${m.id}">Explicación de la unidad</a> · qué se trabaja, cómo y dónde va cada dedo</p>
      <div class="lecciones">${niv.map(l => {
        const c = C[l.id] || {}, lbloq = l.g > p.desbloq3 && !examenAbierto(p, l);
        const pie = c.hecho ? `<span class="est">${estrellasHTML(c.estrellas || 0)}</span>`
          : saltado(p, l) ? `<span class="est lec-saltado">Saltado</span>` : `<span class="est">${estrellasHTML(0)}</span>`;
        const cont = `<span class="num">${l.jefe ? "Examen" : `Nivel ${l.s}`}${lbloq ? " · 🔒" : ""}</span><span class="tit">${esc(l.t)}</span>
          ${teclasDeNivel(l) ? `<span class="teclas">${esc(teclasDeNivel(l))}</span>` : ""}<span class="reglas">${reglasTexto(l)}${l.sinTeclado ? " · sin teclado" : ""}</span>${pie}`;
        return lbloq ? `<span class="lec bloq${l.jefe ? " jefe" : ""}" aria-disabled="true">${cont}</span>`
          : `<a class="lec${l === actual ? " actual" : ""}${l.jefe ? " jefe" : ""}" href="${enlaceNivel(l, p)}">${cont}</a>`;
      }).map((h, i) => { // el juego va detrás de su nivel y se abre al superarlo
        const l = niv[i], j = JUEGO_TRAS[l.id]; if (!j) return h;
        const abierto = C[l.id]?.hecho || saltado(p, l);
        const c = `<span class="num">Juego${abierto ? "" : " · 🔒"}</span><span class="tit">${NOMBRE_JUEGO[j]}</span><span class="reglas">Solo con las teclas que ya sabes. Opcional.</span>`;
        return h + (abierto ? `<a class="lec juego" href="${urlJuegoCurso(l.id)}">${c}</a>` : `<span class="lec juego bloq" aria-disabled="true">${c}</span>`);
      }).join("")}</div></details>`;
  }).join("");
};
/* Tarjeta «¿Ya sabes escribir?»: visible mientras quede algo que saltar (antes desaparecía al superar el primer nivel) */
function pintarAvisoNivel(p, actual, primero) {
  const u = Math.max(actual.m, ULTIMA_LETRAS), ex = nivelPorId(examenDe(u)), ahorra = unidadAprobada(p, u) ? [] : queSalta(p, ex);
  const prueba = actual.m < 5; // la prueba de 30 segundos abre como mucho la unidad 5
  $("avisoNivel").hidden = !ahorra.length;
  if (!ahorra.length) return;
  $("avisoNivel").innerHTML = `<div><b>¿Ya sabes escribir? No tienes que hacer el curso entero.</b> Aprueba el examen de la unidad ${u} y te saltas ${nivelesQue(ahorra.length)} de ${unidadesDe(ahorra)}: ${datosExamen(ex)}.${prueba ? " O haz la prueba de nivel de 30 segundos y te abrimos la unidad que te corresponde." : ""}</div>
    <div class="nivel-btns"><a class="btn${primero ? " ghost" : ""}" href="#nivel-${ex.id}">Hacer el examen</a>${prueba ? `<a class="btn ghost" href="#prueba-nivel">Prueba de nivel</a>` : ""}</div>`;
}
/* Al pulsar un nivel con candado se dice qué falta: antes no pasaba nada y parecía que la web no respondía */
$("mundos").addEventListener("click", e => {
  if (!e.target.closest(".lec.bloq")) return;
  const l = nivelActual(progreso());
  aviso(`<span>🔒</span><span><b>Todavía está cerrado</b><br>Los niveles se abren en orden. Te toca: ${l.jefe ? "examen de la unidad" : "unidad"} ${l.m}${l.jefe ? "" : `, nivel ${l.s}`}. Si ya te lo sabes, haz el examen de la unidad y te lo saltas.</span>`);
  anunciar(`Nivel cerrado. Los niveles se abren en orden. Te toca: ${l.t}.`);
});
/* ---------- Pantalla de explicación de cada unidad (#unidad-N) ---------- */
const DEDOS_MANO = { izq: ["mi", "ai", "ci", "ii"], der: ["id", "cd", "ad", "md"] };
const TECLA_BASE = { mi: "A", ai: "S", ci: "D", ii: "F", id: "J", cd: "K", ad: "L", md: "Ñ" };
function teclasUnidad(m) {
  const t = m.ex?.teclas || "";
  if (!t) return [];
  return t.split(" ").flatMap(x => ["shl", "shr", "altgr"].includes(x) ? [x] : [...x]);
}
/* Dibujo de las dos manos: cada dedo con su color; los que no trabajan en la unidad, apagados */
function manosSVG(activos) {
  const alto = { mi: 58, ai: 78, ci: 88, ii: 80, id: 80, cd: 88, ad: 78, md: 58 };
  const dedo = (d, x) => {
    const h = alto[d], on = activos.has(d), y = 100 - h;
    return `<g class="dedo${on ? " on" : ""}"><rect x="${x}" y="${y}" width="30" height="${h + 30}" rx="15" fill="var(--f-${d})" stroke="${on ? "var(--ink)" : "var(--line)"}" stroke-width="${on ? 1.5 : 1}"/>
      <text x="${x + 15}" y="${y + 22}" text-anchor="middle">${TECLA_BASE[d]}</text></g>`;
  };
  const mano = (lado, x0) => {
    const ds = DEDOS_MANO[lado], pulgarX = lado === "izq" ? x0 + 128 : x0 - 8;
    return `<rect x="${x0 - 4}" y="112" width="148" height="70" rx="26" fill="var(--soft)" stroke="var(--mute)" stroke-opacity=".5"/>
      ${ds.map((d, i) => dedo(d, x0 + i * 36)).join("")}
      <g class="dedo${activos.has("pu") ? " on" : ""}"><rect x="${pulgarX}" y="146" width="44" height="26" rx="13" fill="var(--f-pu)" stroke="var(--mute)" transform="rotate(${lado === "izq" ? -25 : 25} ${pulgarX + 22} 159)"/></g>`;
  };
  return `<svg class="manos" viewBox="0 0 400 190" role="img" aria-label="Las dos manos sobre la fila guía: meñique, anular, corazón e índice izquierdos sobre A, S, D y F; índice, corazón, anular y meñique derechos sobre J, K, L y Ñ; los pulgares sobre el espacio.">
    ${mano("izq", 30)}${mano("der", 230)}</svg>`;
}
function pantallaUnidad(n) {
  const p = progreso(), m = MUNDOS[n - 1], niv = m.niveles;
  const bloq = niv[0].g > p.desbloq3, empezada = unidadEmpezada(p, n), hm = niv.filter(l => p.curso3[l.id]?.hecho).length;
  const sig = niv.find(l => !p.curso3[l.id]?.hecho && l.g <= p.desbloq3) || niv[0];
  const ids = teclasUnidad(m), set = new Set(ids);
  const activos = new Set(ids.map(k => DEDO_DE[k]).filter(Boolean));
  if (!ids.length) Object.keys(DEDOS).forEach(d => activos.add(d));
  const porDedo = {};
  ids.forEach(k => { const d = DEDO_DE[k]; if (d) (porDedo[d] = porDedo[d] || []).push(k === "shl" ? "Mayús izquierdo" : k === "shr" ? "Mayús derecho" : k === "altgr" ? "AltGr" : NOMBRE_TECLA[k] || k.toUpperCase()); });
  const orden = ["mi", "ai", "ci", "ii", "id", "cd", "ad", "md", "pu"];
  const porDedos = niv.some(l => l.tipo === "dedos");
  const minutos = Math.round(niv.reduce((s, l) => s + minutosNivel(l), 0) / 5) * 5;
  const lista = niv.map(l => `<li><b>${esc(l.t)}</b>${teclasDeNivel(l) && l.tipo !== "examen" ? ` <code class="mono">${esc(teclasDeNivel(l))}</code>` : ""}<span>${reglasTexto(l)}</span></li>`).join("");
  const chips = ids.length ? `<ul class="dedo-chips" aria-label="Qué dedo pulsa cada tecla">${orden.filter(d => porDedo[d]).map(d => `<li><span class="muestra" style="background:var(--f-${d})"></span>${esc(DEDOS[d].nombre[0].toUpperCase() + DEDOS[d].nombre.slice(1))}: <b>${esc(porDedo[d].join(", "))}</b></li>`).join("")}</ul>` : "";
  const dedosTxt = (distribucion() === "la" && m.ex.dedosLA) || m.ex.dedos;
  $("lecMiga").textContent = `Curso · Unidad ${n} de ${MUNDOS.length}${bloq ? " · Práctica libre" : ""}`;
  $("lecTitulo").textContent = `Unidad ${n}: ${m.t}`;
  $("lecMeta").innerHTML = `<div class="reglas-chips"><span><b>${niv.length}</b> niveles</span><span>Unos <b>${minutos}</b> min</span>${hm ? `<span><b>${hm}</b> superados</span>` : ""}</div>`;
  $("lecIntro").hidden = !bloq;
  $("lecIntro").innerHTML = bloq ? `<p class="aviso-libre"><b>Unidad bloqueada.</b> Puedes practicarla en modo libre, pero no contará para tu progreso hasta que apruebes el examen de la unidad ${n - 1} o hagas la <a href="#prueba-nivel">prueba de nivel</a>.</p>` : "";
  const ex = niv[niv.length - 1], ahorra = unidadAprobada(p, n) ? [] : queSalta(p, ex);
  $("lecUnidad").innerHTML = `
    <p class="ex-breve">${esc(m.ex.breve || m.d)}</p>
    <figure class="ex-fig">${manosSVG(activos)}<div class="kb dedos mini ex-kb" aria-hidden="true"></div></figure>
    ${chips}
    <div class="res-btns ex-empezar"><a class="btn" data-a="empezar" href="#nivel-${sig.id}">${hm === niv.length ? "Repasar el nivel 1" : empezada ? `Continuar: ${esc(sig.t)}` : "Empezar el nivel 1"} <kbd>Intro</kbd></a><a class="btn ghost" href="#curso">Volver al mapa</a></div>
    ${ahorra.length && examenAbierto(p, ex) ? `<p class="mundo-saltar"><span><b>¿Ya te sabes ${unidadesDe(ahorra)}?</b> Aprueba este examen y te saltas ${nivelesQue(ahorra.length)}: ${datosExamen(ex)}.</span><a class="btn ghost" href="#nivel-${ex.id}">Hacer el examen</a></p>` : ""}
    <div class="ex-mas">
      <details><summary>Cómo funcionan los niveles</summary><ul>
        <li>Cada nivel es un único texto. La barra de progreso indica cuánto te queda.</li>
        <li>Hay un máximo de errores para todo el texto. Si lo superas, lo que ya habías escrito queda guardado y continúas con un texto nuevo.</li>
        ${porDedos ? "<li>Los niveles siguen el orden de los dedos: índices, corazón, anular, meñique y, al final, toda la fila.</li>" : ""}
        <li>El examen se escribe de una vez y abre la unidad siguiente. Puedes hacerlo sin pasar por los niveles.</li></ul></details>
      <details><summary>Dónde va cada dedo</summary><p>${esc(dedosTxt)}</p></details>
      <details><summary>Los ${niv.length} niveles</summary><ol class="niveles-ex">${lista}</ol></details>
      <details><summary>Consejos</summary><ul>${m.ex.consejos.map(c => `<li>${esc(c)}</li>`).join("")}</ul></details>
    </div>`;
  const kb = $("lecUnidad").querySelector(".ex-kb");
  pintarTeclado(kb);
  if (ids.length) kb.querySelectorAll(".k").forEach(k => { const on = set.has(k.dataset.k); k.classList.toggle("nueva", on); k.classList.toggle("apagada", !on); });
}

/* ---------- Pantalla de un nivel ---------- */
const PRUEBA_NIVEL = { nivel: true, t: "Prueba de nivel", marca: [],
  intro: "Escribe durante 30 segundos lo mejor que puedas. Según tu velocidad y precisión, desbloquearemos las unidades que ya dominas.",
  consejo: "Si escribes despacio, no te preocupes: el curso comienza desde cero." };
let NV = null, fallosTeclas = {};

function modoUnidad(on) {
  $("lecUnidad").hidden = !on; $("lecZona").hidden = on; $("lecIntro").hidden = false;
}
RUTAS.leccion = id => {
  const p = progreso();
  if (id === "base") { // primera lección: colocación de los dedos (leccion-base.js)
    if (motor) { motor.destruir(); motor = null; }
    NV = null; LIBRE = false; modoUnidad(true); pantallaBase();
    return;
  }
  LB = null;
  if (typeof id === "string" && /^u\d+$/.test(id)) { // pantalla de explicación de una unidad
    if (motor) { motor.destruir(); motor = null; }
    NV = null; LIBRE = false; modoUnidad(true); pantallaUnidad(+id.slice(1));
    return;
  }
  modoUnidad(false);
  const l = id ? nivelPorId(id) : PRUEBA_NIVEL;
  LIBRE = !!id && l.g > p.desbloq3 && !examenAbierto(p, l);
  NV = l;
  arrancarRonda();
  requestAnimationFrame(() => motor?.encuadrar()); // abrir un nivel ya es abrir el ejercicio: se coloca antes de escribir
};
/* EJERCICIO ÚNICO: cada nivel es un solo texto seguido (todas sus partes juntas) con una barra de progreso.
   Por dentro hay puntos guardados al final de cada parte: si se supera el máximo de errores, se continúa
   desde el último punto alcanzado con un texto nuevo, sin perder lo ya escrito. El examen no tiene puntos guardados. */
let EJ = null;
const erroresParte = l => l.tr > 1 ? l.fallos * l.tr : l.fallos;
const palabrasDe = t => t.split(/\s+/).filter(Boolean).length;
function rehacerPartes(l, desde) {
  for (let r = desde; r < EJ.partes.length; r++) EJ.partes[r] = generarRonda(l, r);
  EJ.pal = EJ.partes.map(palabrasDe);
}
function prepararEjercicio(l) {
  if (EJ && EJ.id === l.id && EJ.libre === LIBRE) return; // se continúa donde se dejó
  const n = l.jefe ? 1 : Math.max(1, l.rondas);
  EJ = { id: l.id, libre: LIBRE, partes: Array(n).fill(""), desde: 0, cruzadas: 0, pal: [] };
  rehacerPartes(l, 0);
}
const textoEjercicio = () => EJ.partes.slice(EJ.desde).join(" ");
const maxEjercicio = l => erroresParte(l) * (EJ.partes.length - EJ.desde);
function progresoEjercicio(wi) {
  const total = EJ.pal.reduce((s, x) => s + x, 0), antes = EJ.pal.slice(0, EJ.desde).reduce((s, x) => s + x, 0);
  return Math.min(100, Math.round((antes + wi) / total * 100));
}
function arrancarRonda() {
  if (motor) { motor.destruir(); motor = null; }
  const l = NV, p = P(); fallosTeclas = {};
  const c = l.nivel ? null : estado(l);
  if (!l.nivel) prepararEjercicio(l); else EJ = null;
  const m = l.nivel ? null : mundoDe(l);
  const maxF = l.nivel ? null : maxEjercicio(l);
  $("lecMiga").textContent = l.nivel ? "Curso · Prueba de nivel" : `Unidad ${m.id}: ${m.t} · ${l.jefe ? "Examen" : `Nivel ${l.s} de ${m.niveles.length}`}${LIBRE ? " · Práctica libre" : ""}${etiquetaTarea(l.id)}`;
  $("lecTitulo").textContent = l.t;
  $("lecMeta").innerHTML = l.nivel ? "Duración: <b>30 segundos</b>" :
    `<div class="reglas-chips"><span>Máx. <b>${maxF}</b> errores</span>${l.ppm ? `<span>Mín. <b>${l.ppm}</b> palabras por minuto</span>` : `<span>Sin mínimo de velocidad</span>`}${l.sinTeclado ? "<span>Sin teclado en pantalla</span>" : ""}</div>`;
  const debiles = l.nivel || !l.letras ? [] : teclasDebiles(p, l.letras);
  const foco = c?.foco?.length ? c.foco : [];
  const sigue = EJ && EJ.desde > 0;
  const ahorra = l.jefe && !LIBRE && !unidadAprobada(p, l.m) ? queSalta(p, l) : [];
  $("lecIntro").innerHTML = (ahorra.length ? `<p class="aviso-libre"><b>Si apruebas, te saltas ${nivelesQue(ahorra.length)}</b> de ${unidadesDe(ahorra)}. Si no, no pierdes nada y puedes repetirlo. Hazlo sin mirar el teclado: lo que viene después cuenta con ello.</p>` : "") + (LIBRE ? `<p class="aviso-libre"><b>Práctica libre.</b> ${m.niveles[0].g > P().desbloq3 ? "Esta unidad todavía está bloqueada" : "Este nivel todavía está bloqueado"}: puedes practicarlo, pero no cuenta para tu progreso. Para abrirlo, ${m.niveles[0].g > P().desbloq3 ? `aprueba el examen de la unidad ${m.id - 1}` : "supera los niveles anteriores"} o haz la <a href="#prueba-nivel">prueba de nivel</a>.</p>` : "") +
    (sigue ? `<p><b>Continúas desde el ${progresoEjercicio(0)} %.</b> Lo anterior ya está guardado.</p>` : `<p>${esc((distribucion() === "la" && l.introLA) || l.intro)} <span class="consejo-in">${esc(l.consejo)}</span></p>`) +
    (foco.length ? `<p class="consejo">Este texto insiste en las teclas en las que te equivocaste: <b>${esc(foco.join(", ").toUpperCase())}</b></p>`
      : debiles.length && l.tipo !== "texto" && !sigue ? `<p class="consejo">Incluye más tus teclas débiles: <b>${esc(debiles.join(", ").toUpperCase())}</b></p>` : "");
  if (!sigue) $("lecIntro").innerHTML += (ahorra.length ? "" : recordatorioDedos(l, p)) + avisoTeclado();
  $("lFallosW").hidden = !!l.nivel;
  $("lProgL").textContent = l.nivel ? "segundos" : "completado";
  $("lecBarra").hidden = !!l.nivel;
  $("lecBarra").firstElementChild.style.width = (l.nivel ? 0 : progresoEjercicio(0)) + "%";
  $("lecRes").hidden = true;
  $("lecKb").hidden = $("lecDedo").hidden = !!l.sinTeclado; actualizarBotonManos();
  // Límites de las partes (en palabras, desde el punto de partida) para saber qué puntos guardados se alcanzan
  const limites = []; if (EJ) { let acc = 0; for (let r = EJ.desde; r < EJ.partes.length - 1; r++) { acc += EJ.pal[r]; limites.push(acc); } EJ.cruzadas = 0; }
  motor = new Escritura({
    cont: $("lecMotor"), teclado: $("lecKb"), dedo: $("lecDedo"), manos: !l.nivel,
    modo: l.nivel ? "tiempo" : "texto", dur: 30, maxFallos: maxF, inicioLibre: true,
    generar: () => l.nivel ? mezclar(FRASES_CURSO).join(" ") : textoEjercicio(),
    onTecla: (e, ok) => { anotarTecla(e, ok); if (!ok && e && e !== " ") fallosTeclas[e.toLowerCase()] = (fallosTeclas[e.toLowerCase()] || 0) + 1; },
    onCambio: d => {
      $("lPpm").textContent = d.ppm; $("lAcc").textContent = d.precision + "%";
      if (l.nivel) { $("lProg").textContent = d.restante; return; }
      const pr = progresoEjercicio(d.palabras);
      $("lProg").textContent = pr + "%"; $("lecBarra").firstElementChild.style.width = pr + "%";
      EJ.cruzadas = limites.filter(x => d.palabras >= x).length;
      $("lFallos").textContent = `${d.fallos}/${maxF}`; $("lFallosW").classList.toggle("alerta", d.fallos >= maxF - 2);
    },
    onReinicio: () => { $("lecRes").hidden = true; fallosTeclas = {}; },
    onEmpezar: () => { if (!l.nivel) medirInicio("nivel-empezado", l.id, { nivel: l.id, libre: LIBRE }); },
    onFin: d => l.nivel ? finPrueba(d) : finEjercicio(l, d, maxF)
  });
  marcarNuevas(l);
  const re = motor.reiniciar.bind(motor);
  motor.reiniciar = t => {
    if (motor.fin && !l.nivel) { arrancarRonda(); motor.enfocar(); motor.encuadrar(); return; }
    re(t ?? (l.nivel ? mezclar(FRASES_CURSO).join(" ") : textoEjercicio())); marcarNuevas(l); };
}
function marcarNuevas(l) {
  const ids = new Set(l.marca.flatMap(ch => ch.length > 1 ? [ch] : teclasPara(ch)));
  $("lecKb").querySelectorAll(".k").forEach(k => k.classList.toggle("nueva", ids.has(k.dataset.k)));
}
/* Estrellas: proporción de errores sobre el máximo permitido y velocidad */
function estrellasEj(l, d, maxF) {
  const base = Math.max(l.ppm, 6), q = d.fallos / Math.max(1, maxF);
  if (q <= .2 && d.ppm >= Math.max(base * 1.4, base + 4)) return 3;
  if (q <= .5 && d.ppm >= Math.max(base * 1.2, base + 2)) return 2;
  return 1;
}
function finEjercicio(l, d, maxF) {
  const p = P(), c = estado(l), r = $("lecRes");
  const okF = !d.limite, okP = d.ppm >= l.ppm, ok = okF && okP;
  c.intentos++;
  registrar(Object.assign({ tipo: "curso", v: 3, id: l.id, ppm: d.ppm, acc: d.precision, seg: d.segundos, ok }, LIBRE ? { libre: true } : {}));
  const nums = `<div class="res-nums">
      <div class="stat"><b class="${okP ? "ok" : "ko"}">${d.ppm}</b><span>palabras por minuto${l.ppm ? ` (mín. ${l.ppm})` : ""}</span></div>
      <div class="stat"><b class="${okF ? "ok" : "ko"}">${d.fallos}</b><span>errores (máx. ${maxF})</span></div>
      <div class="stat"><b>${d.precision}%</b><span>precisión</span></div></div>`;
  const sig = NIVELES[l.g] || l, m = mundoDe(l);
  const ahorra = l.jefe && !LIBRE && !unidadAprobada(p, l.m) ? queSalta(p, l) : [];
  let html;
  if (ok) {
    const est = estrellasEj(l, d, maxF);
    c.estrellas = Math.max(c.estrellas || 0, est); c.hecho = true; c.ronda = 0; c.fallidas = 0; c.foco = [];
    c.ppm = Math.max(c.ppm, d.ppm); c.acc = Math.max(c.acc, d.precision);
    if (!LIBRE) p.desbloq3 = Math.max(p.desbloq3, Math.min(l.g + 1, NIVELES.length));
    const recienTerminado = !LIBRE && !p.cursoFin && cursoCompleto(p);
    if (recienTerminado) { p.cursoFin = Date.now(); medir("curso-completado"); }
    EJ = null;
    guardar(); comprobarLogros();
    medir("nivel-superado", { nivel: l.id, estrellas: est, libre: LIBRE });
    if (ahorra.length) medir("unidad-saltada", { unidad: l.m, niveles: ahorra.length });
    const finMundo = l.jefe, finCurso = l.g === NIVELES.length;
    const tf = finTarea(l.id, !LIBRE);
    const botones = `${finCurso ? `${!LIBRE && cursoCompleto(p) ? `<button class="btn" data-a="cert-curso">Ver tu certificado</button>` : ""}<a class="btn${!LIBRE && cursoCompleto(p) ? " ghost" : ""}" href="#practica">Ir a la práctica libre</a>` : `<a class="btn" href="${enlaceNivel(sig, p)}" data-a="ir">${finMundo ? `Comenzar la unidad ${m.id + 1}` : `Siguiente: ${esc(sig.t)}`} <kbd>Intro</kbd></a>`}<a class="btn ghost" href="#curso">Volver al mapa</a>`;
    html = `${tf ? tf.arriba : ""}<h2>${finCurso ? "Has completado el curso" : ahorra.length ? "Examen aprobado" : finMundo ? `Unidad ${m.id} completada` : "Nivel superado"}</h2><div class="estrellas">${estrellasHTML(est)}</div>${nums}
      <p>${LIBRE ? "Lo has superado en práctica libre, así que no se guarda en tu progreso." : finCurso ? (cursoCompleto(p) ? "Ya escribes con todos los dedos y sin mirar el teclado. Tu certificado de fin de curso está listo; el siguiente paso es ganar velocidad en la práctica libre." : `Has aprobado el examen final. Para el certificado de fin de curso te faltan ${pl(NIVELES.length - nivelesHechos(p), "nivel", "niveles")} por superar; los tienes sin estrellas o como «Saltado» en el mapa del curso.`) : finMundo ? `${ahorra.length ? `Te has saltado ${nivelesQue(ahorra.length)} de ${unidadesDe(ahorra)}. Siguen abiertos por si quieres hacerlos. ` : ""}Se abre la unidad ${m.id + 1}: <b>${esc(MUNDOS[m.id].t)}</b>.` : est < 3 ? `Para 3 estrellas: ${pl(Math.max(1, Math.floor(maxF / 5)), "error", "errores")} como máximo y unas ${Math.ceil(Math.max(Math.max(l.ppm, 6) * 1.4, Math.max(l.ppm, 6) + 4))} ppm.` : ""}</p>
      ${logrosResultado("curso", "constancia")}
      ${tf ? tf.abajo : ""}<div class="res-btns">${tf && tf.btns ? tf.btns + (finCurso ? botones.replace('class="btn"', 'class="btn ghost"') : "") : botones}</div>
      ${!LIBRE && JUEGO_TRAS[l.id] && !(tf && tf.btns) ? `<p class="pausa-juego"><b>¿Un descanso?</b> <a href="${urlJuegoCurso(l.id)}">Juega a ${NOMBRE_JUEGO[JUEGO_TRAS[l.id]]}</a> solo con las teclas que ya sabes.</p>` : ""}
      ${!LIBRE && typeof franjaGuardar === "function" ? franjaGuardar("Tu avance en el curso") : ""}`;
  } else {
    c.fallidas++;
    c.foco = Object.entries(fallosTeclas).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k).filter(k => k.length === 1);
    // Sin errores de más pero lento: se repite solo la última parte. Con demasiados errores: desde el último punto alcanzado.
    EJ.desde = okF ? EJ.partes.length - 1 : EJ.desde + EJ.cruzadas;
    rehacerPartes(l, EJ.desde);
    const guardado = progresoEjercicio(0);
    guardar();
    medir("ronda-fallada", { nivel: l.id, motivo: okF ? "velocidad" : "fallos", libre: LIBRE });
    const motivo = !okF ? `Has llegado a ${d.fallos} errores y el máximo es ${maxF}.` : `Has escrito ${d.ppm} palabras por minuto y el mínimo es ${l.ppm}.`;
    const ant = NIVELES[l.g - 2];
    html = `<h2>${okF ? "Falta velocidad" : "Demasiados errores"}</h2>${nums}
      <p>${esc(motivo)} ${ahorra.length ? "No pierdes nada: puedes repetir el examen con otro texto o hacer los niveles." : guardado ? `Lo escrito hasta el <b>${guardado} %</b> queda guardado: continúas desde ahí con un texto nuevo.` : "Empiezas de nuevo con otro texto."}${c.foco.length ? ` Insistirá en: <b>${esc(c.foco.join(", ").toUpperCase())}</b>.` : ""} ${!okF ? "Reduce el ritmo: acertar es más importante que ir rápido." : "Intenta no detenerte entre palabras."}
      ${c.fallidas >= 4 && ant && !ahorra.length ? `<br>Llevas ${c.fallidas} intentos seguidos. Puede ser útil <a href="#nivel-${ant.id}">repasar el nivel anterior</a>.` : ""}</p>${finTarea(l.id, false)?.abajo || ""}
      <div class="res-btns"><button class="btn" data-a="seguir">${ahorra.length ? "Repetir el examen" : "Continuar"} <kbd>Intro</kbd></button>${ahorra.length ? `<a class="btn ghost" href="${enlaceNivel(ahorra[0], p)}">Hacer los niveles de la unidad ${ahorra[0].m}</a>` : ""}<a class="btn ghost" href="#curso">Volver al mapa</a></div>`;
  }
  r.innerHTML = html; r.hidden = false; r.scrollIntoView({ block: "nearest", behavior: "smooth" });
  anunciar(`${r.querySelector("h2").textContent}. ${d.ppm} palabras por minuto, ${pl(d.fallos, "error", "errores")}. Pulsa Intro para continuar.`);
}
function finPrueba(d) {
  const p = progreso(), r = $("lecRes");
  let mundo = 1;
  if (d.precision >= 88) { if (d.ppm >= 35) mundo = 5; else if (d.ppm >= 28) mundo = 4; else if (d.ppm >= 20) mundo = 3; else if (d.ppm >= 12) mundo = 2; }
  const antes = nivelActual(p).m, igual = antes > 1 && mundo <= antes; // ya estaba en esa unidad o más adelante
  if (igual) mundo = antes;
  const ini = igual ? nivelActual(p) : MUNDOS[mundo - 1].niveles[0], exam = nivelPorId(examenDe(mundo));
  p.nivelHecho = true; p.desbloq3 = Math.max(p.desbloq3, ini.g);
  registrar({ tipo: "nivel", n: 0, ppm: d.ppm, acc: d.precision, seg: d.segundos });
  medir("prueba-de-nivel", { unidad: mundo, ppm: d.ppm });
  r.innerHTML = `<h2>${igual ? `Sigues en la unidad ${mundo}` : mundo > 1 ? "Tienes una buena base" : "Comenzamos desde el principio"}</h2>
    <div class="res-nums"><div class="stat"><b>${d.ppm}</b><span>palabras por minuto</span></div><div class="stat"><b>${d.precision}%</b><span>precisión</span></div></div>
    <p>${igual ? `Con este resultado la prueba no abre unidades nuevas. Si ya te sabes la unidad ${mundo}, puedes saltártela con su examen.` : mundo > 1 ? `Hemos desbloqueado hasta la <b>unidad ${mundo}: ${esc(MUNDOS[mundo - 1].t)}</b>. Si notas que no dominas la posición de los dedos, puedes volver a las unidades anteriores: siguen disponibles.` : "Te recomendamos comenzar por la unidad 1 para aprender bien la posición de cada dedo. Es la base de la velocidad."}</p>
    <div class="res-btns"><a class="btn" href="${enlaceNivel(ini, p)}">Ir a la unidad ${mundo}</a>${igual ? `<a class="btn ghost" href="#nivel-${exam.id}">Hacer el examen de la unidad ${mundo}</a>` : ""}<a class="btn ghost" href="#curso">Ver el curso</a></div>`;
  r.hidden = false; r.scrollIntoView({ block: "nearest" });
  anunciar(`Prueba de nivel terminada: ${d.ppm} palabras por minuto. ${igual ? `Sigues en la unidad ${mundo}.` : mundo > 1 ? `Se ha desbloqueado hasta la unidad ${mundo}.` : "Te recomendamos empezar por la unidad 1."}`);
}
$("lecRes").addEventListener("click", e => {
  if (!e.target.closest("button[data-a=seguir]")) return;
  arrancarRonda(); motor.enfocar(); motor.encuadrar();
});
/* Intro para continuar cuando aparece el resultado */
document.addEventListener("keydown", e => {
  if (e.key !== "Enter" || vistaActual !== "leccion" || hayModal()) return;
  const enUnidad = !$("lecUnidad").hidden;
  if (!enUnidad && $("lecRes").hidden) return;
  // En la explicación, Intro empieza el nivel salvo que el foco esté en otro enlace o botón
  if (enUnidad && e.target.closest?.("a, button, input, select, textarea, summary")) return;
  const b = (enUnidad ? $("lecUnidad") : $("lecRes")).querySelector(".res-btns .btn:not(.ghost)");
  if (b) { e.preventDefault(); b.click(); }
});

/* Páginas de cada unidad (/mecanografia-fila-guia…): el botón lleva al primer nivel pendiente
   o, si la unidad aún está bloqueada, a la prueba de nivel. Sin JS, el enlace va al primer nivel. */
function ctaUnidad() {
  const caja = document.querySelector(".cta-unidad[data-unidad]");
  if (!caja) return;
  const n = +caja.dataset.unidad, m = MUNDOS[n - 1], p = progreso();
  const btn = caja.querySelector(".btn"), nota = caja.querySelector("[data-unidad-nota]");
  if (!m || !btn || !nota) return;
  const niv = m.niveles, hechos = niv.filter(l => p.curso3[l.id]?.hecho).length;
  if (unidadAprobada(p, n) && hechos < niv.length) {
    btn.href = `/curso-mecanografia#unidad-${n}`; btn.textContent = `Repasar la unidad ${n}`;
    nota.textContent = "Te has saltado esta unidad con el examen. Sus niveles siguen abiertos.";
  } else if (niv[0].g > p.desbloq3) {
    btn.href = `/curso-mecanografia#unidad-${n}`; btn.textContent = `Practicar la unidad ${n}`;
    nota.innerHTML = `Práctica libre: puedes hacer los ejercicios ya, aunque no cuentan para tu progreso hasta que apruebes el examen de la unidad ${n - 1}. Si ya escribes con soltura, la <a href="/curso-mecanografia#prueba-nivel">prueba de nivel</a> de 30 segundos puede desbloquearla directamente.`;
  } else if (hechos === niv.length) {
    btn.href = `/curso-mecanografia#nivel-${niv[0].id}`; btn.textContent = `Repasar la unidad ${n}`;
    nota.textContent = "Ya has completado esta unidad." + (MUNDOS[n] ? ` La siguiente es la unidad ${n + 1}: ${MUNDOS[n].t}.` : "");
  } else {
    const sig = niv.find(l => !p.curso3[l.id]?.hecho && l.g <= p.desbloq3) || niv[0];
    btn.href = `/curso-mecanografia${enlaceNivel(sig, p)}`;
    btn.textContent = hechos ? `Continuar la unidad ${n}` : n === 1 ? "Empezar el curso" : `Empezar la unidad ${n}`;
    nota.textContent = hechos ? `Llevas ${hechos} de ${niv.length} niveles completados. Tu progreso se guarda en este navegador.` : "Gratis y sin registro. Tu progreso se guarda en este navegador.";
  }
}
