/* =========================================================
   JUEGO: La cantina de los monstruos (8-12 años, palabras)
   Los monstruos piden un plato; se sirve escribiendo su nombre
   (con ñ y tildes) antes de que se les acabe la paciencia.
   Un turno dura 2 minutos. Si un cliente se marcha no se pierde
   la partida: solo se queda sin propina.
   ========================================================= */
const PLATOS = {
  corto: "sopa flan pan pera uvas kiwi queso arroz pollo zumo puré piña leche miel coco higo nata tarta mango huevo".split(" "),
  medio: "tortilla paella lentejas ensalada natillas galletas fideos churros bizcocho yogur jamón melón limón plátano sandía cerezas fresas manzana salmón atún ñoquis gazpacho empanada croquetas batido cereales tostada magdalena".split(" "),
  largo: "macarrones albóndigas champiñones calabacín mandarina espaguetis mermelada berenjena buñuelos rosquillas chocolate palomitas castañas lasaña brócoli".split(" "),
  frase: ["sopa de fideos", "zumo de naranja", "tarta de queso", "pan con tomate", "arroz con leche", "flan de huevo", "batido de fresa", "tostada con miel", "puré de calabaza", "helado de limón"]
};
const RITMOS = { tranquilo: { t: "Tranquilo", f: 1.7 }, normal: { t: "Normal", f: 1 }, rapido: { t: "Rápido", f: 0.72 } };
const COLORES_MONSTRUO = ["ci", "ii", "id", "ad", "mi", "cd", "ai", "md"];
const SITIOS = [17, 50, 83];
let ritmoCantina = "normal";

/* Cuatro monstruos distintos (viewBox 120x120, el cuerpo apoya en y=120) */
function monstruoSVG(forma, color) {
  const f = `var(--f-${color})`;
  const bocas = (y, ancho) => `<path class="m-n" d="M${60 - ancho} ${y}h${ancho * 2}" fill="none"/>` +
    `<path class="m-f" d="M${60 - ancho} ${y - 3}q${ancho} ${ancho + 6} ${ancho * 2} 0z" fill="var(--red)"/>` +
    `<path class="m-t" d="M${60 - ancho} ${y + 4}q${ancho} -${ancho} ${ancho * 2} 0" fill="none"/>`;
  const ojo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--sheet)"/><circle class="m-pupila" cx="${x + 1}" cy="${y + 1}" r="${r * 0.42}" fill="currentColor" stroke="none"/>`;
  const cuerpos = [
    `<path d="M16 120Q8 34 60 30Q112 34 104 120z" fill="${f}"/><path d="M36 40l-9-20l18 9zM84 40l9-20l-18 9z" fill="${f}"/>${ojo(46, 62, 10)}${ojo(74, 62, 10)}${bocas(86, 12)}`,
    `<path d="M24 120Q20 22 60 22Q100 22 96 120z" fill="${f}"/><path d="M60 22V8" fill="none"/><circle cx="60" cy="7" r="5" fill="var(--f-ad)"/>${ojo(60, 56, 15)}${bocas(88, 10)}`,
    `<rect x="18" y="38" width="84" height="90" rx="22" fill="${f}"/><path d="M26 46l-6-14l14 6zM94 46l6-14l-14 6z" fill="${f}"/>${ojo(42, 66, 8)}${ojo(78, 66, 8)}${ojo(60, 52, 7)}${bocas(92, 11)}`,
    `<path d="M20 120Q14 70 40 52Q46 26 60 26Q74 26 80 52Q106 70 100 120z" fill="${f}"/><path d="M52 28q-6-12 2-16M68 28q6-12-2-16" fill="none"/>${ojo(48, 60, 9)}${ojo(72, 60, 9)}${bocas(84, 12)}<path class="m-dientes" d="M52 84v4M68 84v4" fill="none"/>`
  ];
  return `<svg class="ct-monstruo" viewBox="0 0 120 120" aria-hidden="true">${cuerpos[forma]}</svg>`;
}

JUEGOS.cantina = {
  t: "La cantina de los monstruos",
  d: "Los monstruos tienen hambre. Cada uno pide un plato: escribe su nombre, con sus tildes y su ñ, antes de que se le acabe la paciencia. El turno dura 2 minutos. Si alguien se marcha, solo pierdes su propina.",
  record: v => `Tu récord: ${v} monedas de propina`,
  hud: () => `<span>Tiempo <b id="ctTiempo">2:00</b></span><span>Servidos <b id="ctServidos">0</b></span><span>Propinas <b id="jPuntos">0</b></span><span>Nivel <b id="jNivel">1</b></span>`,
  opciones: () => `<div class="seg j-ops" role="group" aria-label="Paciencia de los clientes">${Object.entries(RITMOS).map(([k, r]) =>
    `<button data-op="${k}" class="${k === ritmoCantina ? "on" : ""}">${r.t}</button>`).join("")}</div>`,
  opcion(b) {
    ritmoCantina = b.dataset.op;
    b.parentNode.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  },
  empezar() {
    Object.assign(juego, { resta: 120, servidos: 0, marchados: 0, nivel: 1, clientes: [null, null, null], espera: 0.6, ultimoPlato: "" });
    $("jCampo").innerHTML = `<div class="ct">
      <svg class="ct-fondo" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <rect x="70" y="40" width="190" height="110" rx="4" fill="var(--f-ad)"/><path d="M165 40v110M70 95h190" fill="none"/>
        <path d="M740 34h190v40H740z" fill="var(--f-md)"/><text x="835" y="60" text-anchor="middle" class="ct-letrero">CANTINA</text>
        <path d="M420 120h160M440 120v-26h28v26M510 120v-34h22v34M548 120v-20h20v20" fill="var(--f-cd)"/>
        <path d="M330 0v46M670 0v46" fill="none"/><path d="M304 64a26 18 0 0 1 52 0z" fill="var(--f-ad)"/><path d="M644 64a26 18 0 0 1 52 0z" fill="var(--f-ad)"/>
        <path d="M0 300h1000" fill="none" stroke-dasharray="2 6"/>
      </svg>
      ${SITIOS.map((x, i) => `<div class="ct-sitio" id="ctSitio${i}" style="left:${x}%"></div>`).join("")}
      <div class="ct-barra" aria-hidden="true"></div>
    </div>`;
    pintarEscritoCantina();
  },
  paso(dt) {
    juego.resta -= dt;
    const r = Math.max(0, Math.ceil(juego.resta)), txt = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`;
    if ($("ctTiempo").textContent !== txt) $("ctTiempo").textContent = txt;
    if (juego.resta <= 0) return finCantina();
    // nuevos clientes: 2 sitios a la vez al principio, 3 desde el nivel 3
    const max = juego.nivel >= 3 ? 3 : 2, ocupados = juego.clientes.filter(Boolean).length;
    juego.espera -= dt;
    if (juego.espera <= 0 && ocupados < max) {
      const libres = juego.clientes.map((c, i) => c ? -1 : i).filter(i => i >= 0);
      nuevoCliente(azar(libres));
      juego.espera = Math.max(0.8, 2.4 - juego.nivel * 0.2) + Math.random();
    }
    for (const c of juego.clientes) {
      if (!c || c.estado !== "espera") continue;
      c.paciencia -= dt;
      const q = Math.max(0, c.paciencia / c.total);
      c.barra.style.width = (q * 100).toFixed(1) + "%";
      c.barra.dataset.nivel = q > 0.5 ? "alto" : q > 0.25 ? "medio" : "bajo";
      if (c.paciencia <= 0) marcharCliente(c);
    }
  },
  tecla(ch) {
    const nb = juego.buffer + ch.toLowerCase();
    const esperando = juego.clientes.filter(c => c && c.estado === "espera");
    if (ch === " " && !esperando.some(c => c.plato.startsWith(nb))) { juego.buffer = ""; pintarCantina(); return; }
    if (!esperando.some(c => c.plato.startsWith(nb))) { juego.errores++; sonarTecla("error"); marcaMal($("jEscrito")); return; }
    sonarTecla(ch === " " ? "espacio" : "ok");
    juego.buffer = nb; juego.aciertos++;
    const hecho = esperando.find(c => c.plato === nb);
    if (hecho) servirCliente(hecho);
    pintarCantina();
  },
  borrar() { juego.buffer = juego.buffer.slice(0, -1); pintarCantina(); },
  intro() { juego.buffer = ""; pintarCantina(); }
};
function platoNuevo() {
  const n = juego.nivel;
  const bolsa = n === 1 ? PLATOS.corto : n === 2 ? PLATOS.corto.concat(PLATOS.medio) : n === 3 ? PLATOS.medio
    : n === 4 ? PLATOS.medio.concat(PLATOS.largo) : PLATOS.largo.concat(PLATOS.frase, PLATOS.frase);
  const usados = juego.clientes.filter(Boolean).map(c => c.plato);
  let p, k = 0;
  // sin repetir platos en la barra ni dos pedidos que empiecen igual (así siempre se sabe a quién se sirve)
  do { p = azar(bolsa); k++; } while (k < 40 && (p === juego.ultimoPlato || usados.some(u => u.startsWith(p) || p.startsWith(u) || u[0] === p[0])));
  juego.ultimoPlato = p;
  return p;
}
function nuevoCliente(i) {
  const plato = platoNuevo(), total = (3.5 + plato.length * 0.9) * Math.max(0.6, 1.25 - juego.nivel * 0.1) * RITMOS[ritmoCantina].f;
  const sitio = $("ctSitio" + i);
  sitio.innerHTML = `<div class="ct-cliente entra">
    <div class="ct-pedido"><div class="ct-bocadillo"></div><div class="ct-paciencia"><i></i></div></div>
    ${monstruoSVG(Math.floor(Math.random() * 4), azar(COLORES_MONSTRUO))}
  </div>`;
  const el = sitio.firstElementChild;
  const c = { i, plato, total, paciencia: total, estado: "espera", el, bocadillo: el.querySelector(".ct-bocadillo"), barra: el.querySelector(".ct-paciencia i") };
  juego.clientes[i] = c;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("entra")));
  pintarCantina();
  anunciar(`Nuevo pedido: ${plato}`);
}
function servirCliente(c) {
  c.estado = "servido"; juego.buffer = "";
  const propina = c.plato.replace(/ /g, "").length * 10 + Math.round(c.paciencia / c.total * 50);
  juego.puntos += propina; juego.servidos++;
  c.el.classList.add("feliz");
  c.bocadillo.innerHTML = `<span class="ct-gracias">Gracias · +${propina}</span>`;
  $("jPuntos").textContent = juego.puntos; $("ctServidos").textContent = juego.servidos;
  const nivel = 1 + Math.floor(juego.servidos / 5);
  if (nivel !== juego.nivel) { juego.nivel = nivel; $("jNivel").textContent = nivel; }
  setTimeout(() => despedir(c), menosMovimiento() ? 500 : 900);
}
function marcharCliente(c) {
  c.estado = "marcha"; juego.marchados++;
  c.el.classList.add("triste");
  if (juego.buffer && !juego.clientes.some(x => x && x.estado === "espera" && x.plato.startsWith(juego.buffer))) juego.buffer = "";
  pintarCantina();
  setTimeout(() => despedir(c), menosMovimiento() ? 500 : 900);
}
function despedir(c) {
  if (juego.clientes[c.i] !== c) return;
  c.el.classList.add("sale");
  setTimeout(() => { if (juego.clientes[c.i] === c) { juego.clientes[c.i] = null; c.el.remove(); } }, menosMovimiento() ? 0 : 350);
}
function objetivoCantina() {
  if (!juego.buffer) return null;
  return juego.clientes.filter(c => c && c.estado === "espera" && c.plato.startsWith(juego.buffer)).sort((a, b) => a.paciencia - b.paciencia)[0] || null;
}
function pintarCantina() {
  const o = objetivoCantina();
  for (const c of juego.clientes) {
    if (!c || c.estado !== "espera") continue;
    const n = c === o ? juego.buffer.length : 0;
    const html = `<span class="ct-hecho">${esc(c.plato.slice(0, n))}</span>${[...c.plato.slice(n)].map(ch =>
      /[ñáéíóúü]/.test(ch) ? `<span class="ct-especial">${ch}</span>` : esc(ch)).join("")}`;
    if (c.bocadillo.dataset.h !== html) { c.bocadillo.innerHTML = html; c.bocadillo.dataset.h = html; }
    c.el.classList.toggle("obj", c === o);
  }
  pintarEscritoCantina();
}
function pintarEscritoCantina() {
  $("jEscrito").innerHTML = `${esc(juego.buffer || "")}<span class="ct-cursor"></span>`;
}
function finCantina() {
  const tot = juego.aciertos + juego.errores, acc = tot ? Math.round(juego.aciertos / tot * 100) : 100;
  finJuego("Fin del turno", juego.puntos,
    `<p><b>${juego.puntos}</b> monedas de propina</p><p>${juego.servidos} ${juego.servidos === 1 ? "plato servido" : "platos servidos"} · ${juego.marchados} ${juego.marchados === 1 ? "cliente se marchó" : "clientes se marcharon"} · ${acc} % de precisión</p>`);
}
