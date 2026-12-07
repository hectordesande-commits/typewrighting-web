/* =========================================================
   COMPETICIÓN SEMANAL CON RANKING ONLINE
   - Un texto para todos durante la semana (de lunes a domingo, hora
     peninsular). Cada uno escribe con su propio cronómetro, cuando
     quiera y las veces que quiera; en el ranking cuenta su mejor intento.
   - El servidor (funciones comp_* de Supabase, ver supabase-competicion.sql)
     es quien valida y guarda: comprueba con su propio reloj el tiempo entre
     la primera y la última pulsación, el ritmo de pulsaciones, la precisión
     mínima (90 %) y el máximo de 200 ppm, y limita los intentos.
   - Se puede participar sin cuenta: el navegador guarda una clave aleatoria
     ("typewrighting-jugador") que identifica al jugador. Si inicia sesión,
     el servidor une ese jugador a su cuenta.
   - Solo aparece en el ranking quien elige un alias y acepta publicarlo.
   - Si el servidor no responde, la competición funciona igual en local.
   ========================================================= */

/* Textos originales de la competición. El orden importa: el servidor tiene
   la misma lista (la genera _fuente/competicion_sql.py a partir de este bloque).
   Semana 0 = lunes 5 de enero de 2026. */
const TEXTOS_COMP = /*TEXTOS_COMP*/[
  { "id": "tren-nocturno", "t": "El tren de la noche", "x": "El tren de la noche sale de la estación a las once en punto. Los viajeros guardan las maletas, apagan la luz y escuchan el ruido de las ruedas sobre las vías. Al otro lado de la ventana pasan pueblos dormidos, campos oscuros y alguna farola solitaria. Cuando amanece, el paisaje ha cambiado por completo y el aire huele a mar. Nadie recuerda en qué momento se quedó dormido." },
  { "id": "huerto-azotea", "t": "El huerto de la azotea", "x": "En la azotea de un edificio antiguo, un grupo de vecinos ha creado un pequeño huerto. Cada familia cuida su parcela y comparte las herramientas con las demás. En primavera crecen tomates, lechugas y fresas, y en otoño recogen calabazas enormes. Lo mejor no es la cosecha, sino las conversaciones que surgen mientras riegan al caer la tarde. Muchos vecinos que antes no se saludaban ahora son amigos." },
  { "id": "relojero", "t": "El taller del relojero", "x": "El relojero abre su taller muy temprano, antes de que despierte la calle. Sobre la mesa tiene lupas, pinzas diminutas y cajas llenas de piezas que casi no se ven. Trabaja despacio y en silencio, porque un solo movimiento brusco puede estropear horas de trabajo. Cuando por fin un reloj vuelve a funcionar, lo acerca al oído y sonríe. Dice que cada tictac es una pequeña victoria contra el tiempo." },
  { "id": "montana", "t": "Subir la montaña", "x": "Subir una montaña enseña a tener paciencia. Al principio el camino parece fácil y uno camina rápido, pero pronto la pendiente obliga a respirar hondo y a medir cada paso. Conviene beber agua, descansar a menudo y no mirar todo el rato hacia la cima. Cuando por fin se llega arriba, el cansancio desaparece de golpe. Desde allí, los problemas de abajo parecen mucho más pequeños." },
  { "id": "panaderia", "t": "La panadería de la esquina", "x": "La panadería de la esquina abre cuando todavía es de noche. El panadero enciende el horno, amasa la harina con agua y sal y deja que la masa repose bajo un paño limpio. A las siete, el olor a pan recién hecho llega hasta el final de la calle. Los primeros clientes son siempre los mismos: una enfermera que sale del turno, un taxista y dos estudiantes con sueño." },
  { "id": "cometa", "t": "Una cometa en la playa", "x": "Aquella tarde de viento, mi hermana y yo construimos una cometa con cañas, papel de colores y una cuerda muy larga. La primera vez cayó en la arena sin levantarse ni un metro. Probamos de nuevo, corriendo contra el viento, y de pronto subió tan alto que apenas se veía. Nos quedamos mirándola hasta que se puso el sol, sin decir nada, con la cuerda tirando de nuestras manos." },
  { "id": "autobus-libros", "t": "El autobús de los libros", "x": "Cada martes, un autobús lleno de libros recorre los pueblos más pequeños de la comarca. Se detiene en la plaza, abre sus puertas y los vecinos suben a elegir novelas, cuentos y revistas. La bibliotecaria conoce los gustos de todos y siempre guarda alguna sorpresa. Para muchos niños, ese autobús fue la primera biblioteca que conocieron. Algunos, ya mayores, todavía esperan el martes con ilusión." },
  { "id": "estrellas", "t": "Mirar las estrellas", "x": "Para ver bien las estrellas hay que alejarse de las luces de la ciudad. En el campo, después de unos minutos a oscuras, los ojos se acostumbran y el cielo se llena de puntos brillantes. Primero aparecen los más fuertes; después, miles de luces débiles que forman una franja blanca. Es la galaxia en la que vivimos, vista desde dentro. Pocas cosas nos recuerdan tanto lo pequeños que somos." },
  { "id": "mercado", "t": "El mercado del sábado", "x": "El mercado del sábado empieza a llenarse a primera hora. Los vendedores colocan las frutas en pirámides perfectas y anuncian sus precios en voz alta. Hay puestos de queso, de miel, de flores y de pan de pueblo. La gente pasea sin prisa, prueba lo que le ofrecen y charla con los vecinos. Al mediodía, cuando recogen los toldos, la plaza vuelve a quedar en silencio hasta la semana siguiente." },
  { "id": "concierto", "t": "Antes del concierto", "x": "Unos minutos antes del concierto, los músicos afinan sus instrumentos y el teatro se llena de sonidos desordenados. Los violines suben y bajan, la trompeta prueba una nota larga y alguien deja caer una partitura. Entonces el director entra en el escenario y todo se detiene. Levanta las manos, espera un segundo eterno y, con un gesto suave, la música empieza a sonar como si fuera una sola voz." },
  { "id": "nevada", "t": "La primera nevada", "x": "La primera nevada del invierno llegó de madrugada, sin hacer ruido. Al despertar, el pueblo entero estaba cubierto de blanco y las calles parecían más anchas y tranquilas. Los niños salieron corriendo con guantes y bufandas, mientras los mayores apartaban la nieve de las puertas. Por la tarde ya había muñecos en cada esquina. Al día siguiente salió el sol y solo quedaron charcos y alguna nariz de zanahoria." },
  { "id": "bicicleta", "t": "Aprender a ir en bicicleta", "x": "Nadie olvida el día en que aprendió a ir en bicicleta. Primero alguien sujeta el sillín y corre a tu lado, prometiendo que no te va a soltar. Pedaleas con fuerza, miras al frente y, sin darte cuenta, ya vas solo. Cuando te das la vuelta y ves que estás lejos, casi pierdes el equilibrio. Después llegan las caídas, las rodillas raspadas y, sobre todo, la libertad de ir adonde quieras." }
]/*FIN_TEXTOS_COMP*/;

const COMP_INICIO = Date.UTC(2026, 0, 5); // lunes de la semana 0
const COMP_PREC_MIN = 90, COMP_PPM_MAX = 200;
const CLAVE_JUGADOR = "typewrighting-jugador";
const COMP_ACTIVA = !!(typeof CONFIG !== "undefined" && CONFIG.supabaseUrl && CONFIG.supabaseKey);

/* ---------- Semana y texto (hora de Madrid) ---------- */
function lunesComp(d = new Date()) {
  const [y, m, dd] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(d).split("-").map(Number);
  const t = Date.UTC(y, m - 1, dd);
  return new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * 864e5);
}
const isoDia = d => d.toISOString().slice(0, 10);
function textoSemana(d) {
  if (!d && comp.textoServidor) return TEXTOS_COMP.find(t => t.id === comp.textoServidor) || textoSemana(new Date());
  const k = Math.round((lunesComp(d) - COMP_INICIO) / (7 * 864e5)), n = TEXTOS_COMP.length;
  return TEXTOS_COMP[((k % n) + n) % n];
}
function rangoSemana(l = lunesComp()) {
  const dom = new Date(+l + 6 * 864e5), f = (x, o) => x.toLocaleDateString("es-ES", Object.assign({ timeZone: "UTC" }, o));
  return l.getUTCMonth() === dom.getUTCMonth() ? `del ${f(l, { day: "numeric" })} al ${f(dom, { day: "numeric", month: "long" })}` : `del ${f(l, { day: "numeric", month: "long" })} al ${f(dom, { day: "numeric", month: "long" })}`;
}
/* Mejor marca local de esta semana (p.retos se guarda por día, con el id del texto) */
function mejorSemanaLocal(p = P()) {
  const desde = isoDia(lunesComp()), id = textoSemana().id;
  let m = null;
  for (const k in p.retos) { const r = p.retos[k]; if (k >= desde && r.id === id && (!m || r.ppm > m.ppm)) m = r; }
  return m;
}

/* ---------- Alias ---------- */
const ALIAS_SUGERIDOS = ["Lince veloz", "Halcón preciso", "Tecla ágil", "Cursor rápido", "Pluma ligera", "Búho atento", "Gacela tranquila", "Ardilla constante", "Cometa azul", "Rayo sereno", "Tortuga tenaz", "Delfín curioso", "Zorro paciente", "Mirlo puntual", "Nube veloz", "Faro despierto"];
const aliasSugerido = () => `${ALIAS_SUGERIDOS[Math.floor(Math.random() * ALIAS_SUGERIDOS.length)]} ${10 + Math.floor(Math.random() * 90)}`;
/* Misma comprobación que comp_alias_motivo() en el servidor (allí es la que manda) */
const ALIAS_PROHIBIDAS = ["puta", "puto", "putas", "putos", "mierda", "polla", "pollas", "cono", "culo", "pene", "pito", "zorra", "joder", "jodete", "hostia", "cabron", "cabrona", "marica", "maricon", "idiota", "imbecil", "subnormal", "retrasado", "retrasada", "mongolo", "gilipollas", "nazi", "hitler", "fuck", "shit", "bitch", "porno", "sexo", "verga", "pendejo", "chinga", "mamon", "facha", "negrata", "sudaca", "follar", "cojones", "huevon", "pajero", "paja", "tonto", "tonta", "estupido", "estupida", "violador", "terrorista", "polla", "furcia", "guarra", "capullo", "malparido", "hdp", "ctm"];
const ALIAS_TROZOS = /gilipoll|hijoputa|hijodeputa|putamadre|mierd|cabron|maricon|follad|cojon|polla|fuck|porno|nazi|hitler|violad|subnormal/;
const ALIAS_RESERVADOS = /typewright|admin|moderador|soporte|oficial/;
function motivoAlias(a) {
  a = (a || "").trim().replace(/\s+/g, " ");
  if (a.length < 3 || a.length > 20) return "El alias debe tener entre 3 y 20 caracteres.";
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 _.-]+$/.test(a)) return "Usa solo letras, números, espacios, puntos, guiones y guiones bajos.";
  if (/[0-9]{6,}/.test(a)) return "El alias no puede contener números largos.";
  const tr = { á: "a", é: "e", í: "i", ó: "o", ú: "u", ü: "u", ñ: "n", 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", _: " ", ".": " ", "-": " " };
  const n = a.toLowerCase().replace(/./g, c => tr[c] ?? c), junto = n.replace(/ /g, "");
  const sinRep = s => s.replace(/(.)\1+/g, "$1"), lista = ALIAS_PROHIBIDAS.map(sinRep);
  const malo = s => ALIAS_PROHIBIDAS.includes(s) || lista.includes(sinRep(s));
  if (n.split(" ").some(malo) || malo(junto) || ALIAS_TROZOS.test(junto) || ALIAS_TROZOS.test(sinRep(junto))) return "Ese alias no está permitido. Elige otro.";
  if (ALIAS_RESERVADOS.test(junto)) return "Ese alias está reservado. Elige otro.";
  return "";
}

/* ---------- Servidor ---------- */
const comp = { estado: null, tipo: "semana", textoServidor: null, token: null, tiempos: [], caido: !COMP_ACTIVA, rival: null };
function claveJugador(crear) {
  let c = null;
  try { c = localStorage.getItem(CLAVE_JUGADOR); } catch (e) {}
  if (!c && crear) {
    const a = new Uint8Array(24); crypto.getRandomValues(a);
    c = btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    try { localStorage.setItem(CLAVE_JUGADOR, c); } catch (e) {}
  }
  return c;
}
async function rpcComp(fn, args, conSesion = true) {
  const h = { "Content-Type": "application/json", apikey: CONFIG.supabaseKey };
  const tok = conSesion && typeof sesion !== "undefined" && sesion && sesion.access_token;
  if (tok) h.Authorization = "Bearer " + tok;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(CONFIG.supabaseUrl + "/rest/v1/rpc/" + fn, { method: "POST", headers: h, body: JSON.stringify(args), signal: ctl.signal });
    if (r.status === 401 && tok) return rpcComp(fn, args, false); // sesión caducada: como invitado
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
/* Si hay sesión guardada, espera (máx. 4 s) a que cuentas.js la recupere, para que el servidor sepa quién es */
function esperarSesion() {
  let guardada = false;
  try { guardada = !!localStorage.getItem("typewrighting-sesion"); } catch (e) {}
  if (!guardada || typeof sesion === "undefined" || sesion) return Promise.resolve();
  return new Promise(ok => { const t0 = Date.now(), i = setInterval(() => { if (sesion || Date.now() - t0 > 4000) { clearInterval(i); ok(); } }, 150); });
}

/* ---------- Página ---------- */
RUTAS.reto = () => {
  const t = textoSemana();
  pintarCabeceraComp();
  $("rTitulo").innerHTML = `Texto de la semana: <b>${esc(t.t)}</b>`;
  $("rRes").hidden = true;
  refrescarMarcasComp();
  crearMotorComp(t);
  cargarRanking();
};
function crearMotorComp(t) {
  comp.texto = t;
  motor = new Escritura({
    cont: $("rMotor"), teclado: $("rKb"), modo: "texto", texto: t.x,
    onTecla: (esp, ok) => { anotarTecla(esp, ok); alPulsarComp(); },
    onCambio: d => { $("rPpm").textContent = d.ppm; $("rAcc").textContent = d.precision + "%"; moverFantasma(d); },
    onReinicio: () => { $("rRes").hidden = true; comp.token = null; comp.tiempos = []; moverFantasma(null); },
    onFin: d => finComp(t, d),
    controles: true, onParar: () => paradaComp() // Reiniciar repite el mismo texto
  });
}
function pintarCabeceraComp() {
  const l = lunesComp();
  $("rFecha").textContent = `Semana ${rangoSemana(l)}`;
  const fin = comp.estado?.fin ? new Date(comp.estado.fin) : null;
  const ms = fin ? fin - Date.now() : (+l + 7 * 864e5) - Date.now() - 3600e3; // sin servidor: aproximado (hora peninsular)
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5);
  $("rFin").innerHTML = `<span>La semana termina en</span><b>${ms <= 0 ? "unos minutos" : d > 0 ? `${d} d ${h} h` : h > 0 ? `${h} h` : `${Math.max(1, Math.floor(ms / 6e4))} min`}</b>`;
}
function refrescarMarcasComp() {
  const m = mejorSemanaLocal(), yo = comp.estado?.yo;
  $("rHoy").textContent = yo ? Math.round(yo.ppm) + " ppm" : m ? m.ppm + " ppm" : "–";
  $("rPuesto").textContent = yo && comp.estado.alias ? `${yo.pos}.º de ${comp.estado.total}` : "–";
}

/* Primera pulsación: el servidor apunta la hora de inicio con su propio reloj */
function alPulsarComp() {
  if (!motor || !motor.enMarcha()) return;
  comp.tiempos.push(Math.round(performance.now()));
  if (comp.tiempos.length === 1 && !comp.caido) {
    const texto = comp.texto.id;
    comp.token = rpcComp("comp_empezar", { p_clave: claveJugador(true), p_texto: texto }).catch(() => ({ error: "red" }));
  }
}

function paradaComp() {
  const r = $("rRes");
  r.innerHTML = `<h2>Intento detenido</h2><p>Los intentos detenidos no se tienen en cuenta. Puedes repetir el texto tantas veces como quieras.</p>
    <div class="res-btns"><button class="btn" data-a="rep">Repetir el texto</button></div>`;
  r.hidden = false; r.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

const MOTIVOS_COMP = {
  reloj: "El tiempo medido por el servidor no coincide con el de tu navegador (puede deberse a una conexión lenta o a cambiar de pestaña). Este intento no entra en el ranking.",
  velocidad: `La velocidad supera el máximo admitido en el ranking (${COMP_PPM_MAX} ppm).`,
  ritmo: "El ritmo de las pulsaciones no corresponde al de una persona escribiendo. Si crees que es un error, escríbenos a administracion@typewrighting.es.",
  pulsaciones: "El número de pulsaciones no corresponde al texto. Este intento no entra en el ranking.",
  precision: `Para entrar en el ranking necesitas al menos un ${COMP_PREC_MIN} % de precisión.`,
  texto: "Ha empezado una semana nueva con otro texto. Recarga la página para participar.",
  rapido: "Has empezado demasiados intentos seguidos. Espera unos segundos.",
  limite: "Has alcanzado el máximo de intentos por hora. Vuelve a intentarlo más tarde.",
  "limite-ip": "Se han creado demasiados jugadores desde esta conexión hoy. Vuelve a intentarlo mañana.",
  red: "No se ha podido conectar con el ranking. Tu marca se ha guardado en este navegador."
};
const textoMotivo = m => MOTIVOS_COMP[m] || "No se ha podido registrar este intento en el ranking.";

async function finComp(t, d) {
  const p = P(), antSem = mejorSemanaLocal(p), ant = p.retos[hoy()];
  const valido = d.precision >= 85 && !d.pausa; // validez local, como antes (marca personal)
  if (valido && (!ant || d.ppm > ant.ppm)) p.retos[hoy()] = { ppm: d.ppm, acc: d.precision, id: t.id };
  registrar(Object.assign({ tipo: "reto", ppm: d.ppm, acc: d.precision, seg: d.segundos, titulo: t.t }, d.pausa ? { pausa: true } : {}));
  medir("reto-terminado", { ppm: d.ppm, precision: d.precision });
  const mejora = valido && (!antSem || d.ppm > antSem.ppm);
  const apto = valido && d.precision >= COMP_PREC_MIN;
  const r = $("rRes");
  r.innerHTML = `<h2>${!valido ? "Intento no válido" : !antSem ? "Marca de la semana registrada" : mejora ? "🏅 Has mejorado tu marca de la semana" : "Intento registrado"}</h2>
    <div class="res-nums"><div class="stat"><b>${d.ppm}</b><span>ppm</span></div><div class="stat"><b>${d.precision}%</b><span>precisión</span></div><div class="stat"><b>${mejorSemanaLocal()?.ppm ?? "–"}</b><span>tu marca de la semana</span></div></div>
    <p>${!valido ? (d.pausa ? "Los intentos con pausa no cuentan. Puedes volver a intentarlo sin pausas." : "Para que el intento cuente necesitas al menos un 85 % de precisión. Inténtalo de nuevo con más calma.") : "Puedes repetirlo tantas veces como quieras: cuenta tu mejor intento de la semana."}</p>
    <div class="comp-envio" id="rEnvio" aria-live="polite">${comp.caido ? (COMP_ACTIVA ? textoMotivo("red") : "") : !valido ? "" : !apto ? textoMotivo("precision") : "Enviando tu resultado al ranking…"}</div>
    <div class="res-btns"><button class="btn" data-a="rep">Repetir el texto</button>${valido ? `<button class="btn ghost" data-a="compartir">Compartir resultado</button>` : ""}${botonErrores()}</div>`;
  ultimoResultado = { ppm: d.ppm, cpm: d.cpm, acc: d.precision, modo: "reto" };
  anunciar(`Prueba terminada: ${d.ppm} palabras por minuto y ${d.precision} % de precisión.`);
  r.hidden = false;
  refrescarMarcasComp();
  r.scrollIntoView({ block: "nearest", behavior: "smooth" });
  if (!apto || comp.caido || !comp.token) return;
  const ts = comp.tiempos, intervalos = ts.slice(1).map((x, i) => Math.min(60000, x - ts[i]));
  let res;
  try {
    const ini = await comp.token;
    if (!ini || ini.error) { res = { estado: "rechazado", motivo: ini?.error || "red" }; }
    else res = await rpcComp("comp_terminar", { p_clave: claveJugador(true), p_token: ini.token, p_ms: Math.round(d.segundos * 1000), p_correctos: d.correctos, p_precision: d.precision, p_tiempos: intervalos });
  } catch (e) { res = { estado: "rechazado", motivo: "red" }; }
  pintarEnvio(res);
}
function pintarEnvio(res) {
  const e = $("rEnvio"); if (!e) return;
  if (res.estado !== "ok") { e.innerHTML = `<p class="nota">${esc(textoMotivo(res.motivo))}</p>`; return; }
  const linea = res.alias
    ? `${res.mejora ? "Nueva marca en el ranking" : "Resultado enviado"}: ${res.puesto}.º de ${res.total} esta semana con ${Math.round(res.ppm)} ppm.`
    : `Con este resultado estarías en el puesto ${res.puesto} de ${res.total} esta semana.`;
  e.innerHTML = `<p><b>${esc(linea)}</b></p>${res.alias ? "" : formPublicar()}`;
  cargarRanking();
}
function formPublicar(alias) {
  return `<form class="comp-pub" id="rPub" novalidate>
    <h3>Publica tu resultado en el ranking</h3>
    <label for="rAlias">Alias público</label>
    <div class="comp-pub-fila"><input id="rAlias" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(alias || aliasSugerido())}" aria-describedby="rAliasAyuda"><button class="btn">Publicar</button></div>
    <p class="nota" id="rAliasAyuda">No uses tu nombre real ni tu correo. Puedes cambiarlo o borrarlo cuando quieras.</p>
    <label class="comp-acepto"><input type="checkbox" id="rAcepto"> Tengo 14 años o más (o el permiso de mi madre, padre o tutor) y acepto que este alias y mis resultados aparezcan en el ranking público. <a href="/privacidad#ranking">Más información</a></label>
    <p class="cuenta-msg error" id="rPubMsg" hidden></p>
  </form>`;
}
async function publicarAlias(f) {
  const a = $("rAlias").value.trim().replace(/\s+/g, " "), msg = $("rPubMsg");
  const mal = motivoAlias(a) || (!$("rAcepto").checked ? "Para aparecer en el ranking tienes que marcar la casilla de aceptación." : "");
  if (mal) { msg.textContent = mal; msg.hidden = false; return; }
  msg.hidden = true; f.querySelector("button").disabled = true;
  try {
    const r = await rpcComp("comp_publicar", { p_clave: claveJugador(true), p_alias: a, p_acepto: true });
    if (r.error) {
      msg.textContent = r.error === "ocupado" ? "Ese alias ya lo usa otra persona. Elige otro." : r.error === "rapido" ? "Espera unos segundos antes de volver a cambiar el alias." : r.error === "acepto" ? "Tienes que marcar la casilla de aceptación." : "Ese alias no está permitido. Elige otro.";
      msg.hidden = false; f.querySelector("button").disabled = false; return;
    }
    f.parentElement.querySelector("p b")?.closest("p")?.remove(); // quita «estarías en el puesto…»
    f.outerHTML = `<p class="nota">Publicado como <b>${esc(r.alias)}</b>.${typeof BD !== "undefined" && !BD.cuenta && typeof NUBE_ACTIVA !== "undefined" && NUBE_ACTIVA ? ` Tu alias está guardado en este navegador; <button class="enlace" data-a="cuenta">crea una cuenta gratuita</button> para conservarlo en otros dispositivos.` : ""}</p>`;
    anunciar(`Publicado en el ranking como ${r.alias}.`);
    medir("ranking-publicado");
    cargarRanking();
  } catch (e) { msg.textContent = textoMotivo("red"); msg.hidden = false; f.querySelector("button").disabled = false; }
}

/* ---------- Ranking ---------- */
async function cargarRanking(tipo = comp.tipo) {
  comp.tipo = tipo;
  document.querySelectorAll("#rkTipo button").forEach(b => b.classList.toggle("on", b.dataset.t === tipo));
  if (!COMP_ACTIVA) { pintarRankingCaido(); return; }
  try {
    await esperarSesion();
    const r = await rpcComp("comp_ranking", { p_clave: claveJugador(false), p_tipo: tipo });
    comp.caido = false;
    if (tipo === "semana") {
      comp.estado = r;
      if (r.texto && r.texto !== comp.textoServidor) {
        comp.textoServidor = r.texto;
        if (comp.texto && r.texto !== comp.texto.id && !motor?.enMarcha()) { const t = textoSemana(); $("rTitulo").innerHTML = `Texto de la semana: <b>${esc(t.t)}</b>`; crearMotorComp(t); }
      }
      pintarCabeceraComp(); refrescarMarcasComp(); elegirRival();
    }
    if (comp.tipo === tipo) pintarRanking(r, tipo);
  } catch (e) { comp.caido = true; pintarRankingCaido(); }
}
function pintarRankingCaido() {
  $("rkInfo").textContent = COMP_ACTIVA ? "El ranking no está disponible en este momento. Puedes seguir participando: tu mejor marca se guarda en este navegador." : "El ranking no está disponible en esta versión de la web.";
  $("rkTabla").innerHTML = ""; $("rkYo").innerHTML = "";
}
function pintarRanking(r, tipo) {
  const filas = r.filas || [], n = r.total || 0;
  const quien = n === 1 ? "1 participante" : `${n} participantes`;
  $("rkInfo").textContent = tipo === "historico"
    ? (n ? `Mejor resultado de cada participante en todas las semanas · ${quien}.` : "Todavía no hay resultados.")
    : tipo === "anterior"
      ? (n ? `Semana ${rangoSemana(new Date(r.semana + "T00:00:00Z"))} · «${r.titulo}» · ${quien}.` : "La semana pasada no hubo participantes.")
      : (n === 0 ? "Todavía no hay resultados esta semana. Quien termine primero el texto encabezará el ranking."
        : n < 5 ? `Esta semana hay ${quien}. El ranking acaba de empezar: los primeros puestos están al alcance de cualquiera.`
          : `${quien} esta semana.`);
  $("rkTabla").innerHTML = filas.length ? `<table class="rk-tabla"><caption class="sr">Ranking ${tipo === "historico" ? "histórico" : tipo === "anterior" ? "de la semana pasada" : "de esta semana"}</caption>
    <thead><tr><th scope="col">Puesto</th><th scope="col">Alias</th><th scope="col">ppm</th><th scope="col">Precisión</th>${tipo === "historico" ? `<th scope="col">Semanas</th>` : ""}</tr></thead>
    <tbody>${filas.map(f => `<tr${f.yo ? ` class="yo"` : ""}><td>${f.pos}</td><td>${f.alias ? esc(f.alias) : "<i>Tú (sin publicar)</i>"}${f.yo && f.alias ? " <span class=\"rk-tu\">(tú)</span>" : ""}</td><td><b>${Math.round(f.ppm)}</b></td><td>${f.prec}%</td>${tipo === "historico" ? `<td>${f.semanas}</td>` : ""}</tr>`).join("")}</tbody></table>` : "";
  const yo = r.yo, fuera = yo && !filas.some(f => f.yo);
  $("rkYo").innerHTML = (fuera ? `<p>Tu posición: <b>${yo.pos}.º</b> con ${Math.round(yo.ppm)} ppm.</p>` : "")
    + (r.alias ? `<p class="nota">Participas como <b>${esc(r.alias)}</b>. <button class="enlace" data-a="alias">Cambiar alias</button> · <button class="enlace" data-a="borrar">Borrar mis datos del ranking</button></p>`
      : yo ? `<p class="nota">Tu resultado aún no es público. <button class="enlace" data-a="alias">Publicarlo con un alias</button> · <button class="enlace" data-a="borrar">Borrar mis datos del ranking</button></p>` : "");
}

/* Fantasma: mientras escribes ves dónde iría el primero del ranking (o tu mejor marca) */
function elegirRival() {
  const f = comp.estado?.filas || [], lider = f[0];
  const mia = comp.estado?.yo;
  if (lider && !lider.yo) comp.rival = { ppm: lider.ppm, txt: `${lider.alias} (1.º, ${Math.round(lider.ppm)} ppm)` };
  else if (mia) comp.rival = { ppm: mia.ppm, txt: `tu mejor marca (${Math.round(mia.ppm)} ppm)` };
  else { const m = mejorSemanaLocal(); comp.rival = m ? { ppm: m.ppm, txt: `tu mejor marca (${m.ppm} ppm)` } : null; }
  const e = $("rFantasma");
  e.hidden = !comp.rival;
  if (comp.rival) $("rFantasmaTxt").textContent = `Tú frente al ritmo de ${comp.rival.txt}`;
}
function moverFantasma(d) {
  if (!comp.rival || !comp.texto) return;
  const car = comp.texto.x.length + 1;
  const yo = d ? Math.min(100, d.correctos / car * 100) : 0;
  const el = d ? Math.min(100, comp.rival.ppm * 5 * d.segundos / 60 / car * 100) : 0;
  $("rFantasma").querySelector(".f-yo").style.width = yo + "%";
  $("rFantasma").querySelector(".f-rival").style.left = `calc(${el}% - 1px)`;
}

/* ---------- Eventos ---------- */
$("rRes").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.closest("#rPub")) return;
  if (b.dataset.a === "compartir") { abrirCompartir(ultimoResultado); return; }
  if (b.dataset.a === "errores") { practicarErrores(); return; }
  if (b.dataset.a === "cuenta") { if (typeof abrirCuenta === "function") abrirCuenta("crear"); return; }
  motor.reiniciar(); motor.enfocar(); motor.encuadrar();
});
$("rRes").addEventListener("submit", e => { if (e.target.id === "rPub") { e.preventDefault(); publicarAlias(e.target); } });
$("rkTipo").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b) cargarRanking(b.dataset.t); });
$("rkYo").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.a === "alias") {
    $("rkYo").insertAdjacentHTML("beforeend", formPublicar(comp.estado?.alias));
    b.closest("p").remove(); $("rAlias").focus(); $("rAlias").select();
  } else if (b.dataset.a === "borrar") {
    if (!confirm("Se borrarán tu alias y todos tus resultados del ranking. Tus estadísticas de este navegador no cambian. ¿Continuar?")) return;
    try { await rpcComp("comp_borrar", { p_clave: claveJugador(false) }); try { localStorage.removeItem(CLAVE_JUGADOR); } catch (x) {} aviso("Tus datos del ranking se han borrado."); cargarRanking("semana"); }
    catch (x) { aviso(textoMotivo("red")); }
  }
});
$("rkYo").addEventListener("submit", e => { if (e.target.id === "rPub") { e.preventDefault(); publicarAlias(e.target); } });
