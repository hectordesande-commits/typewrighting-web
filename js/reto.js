/* =========================================================
   RETOS ENTRE AMIGOS (/reto)
   Tras una prueba válida se crea un enlace con la marca; quien lo abre
   escribe EL MISMO texto, ve si la supera y puede devolver el reto.
   - No hay servidor: todo viaja en el enlace, detrás de la #, que el
     navegador no manda a nuestro alojamiento. Umami tampoco lo recibe
     (data-exclude-hash y sinAlmohadilla, ver analitica.js).
   - Formato: /reto#<texto>-<modo>-<marca>-<marca>...
     marca = nombre.ppm.precisión (y .m si se escribió en un móvil).
     La primera marca es la de quien envía el enlace; las demás, las de
     quienes ya han jugado esa cadena (máximo MAX_MARCAS).
     Ejemplo: /reto#ceramica-t60-Ana.45.96-Luis.41.98.m
   - Las marcas se pueden falsear editando el enlace: es un juego entre
     conocidos. La clasificación con comprobaciones es el ranking.
   - Los alumnos de una clase (BD.clase) no pueden crear retos.
   ========================================================= */
const MAX_MARCAS = 6, RETO_PREC_MIN = 85, RETO_PPM_MAX = 300;
const EN_RETO = document.body.dataset.reto === "1", EN_SEMANAL = document.body.dataset.reto === "semanal"; // semanal: reto-semanal.js
let RETO = null, retoHash = null; // { texto, modo, marcas, mejor } del enlace abierto

const limpiarNombre = n => String(n || "").trim().replace(/\s+/g, " ");
/* Mismo filtro de nombres ofensivos que el ranking; sin puntos ni guiones, que separan los datos del enlace */
function motivoNombreReto(n) {
  n = limpiarNombre(n);
  if (!n) return "";
  if (n.length > 20 || !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]+$/.test(n)) return "Usa solo letras, números y espacios (máximo 20).";
  if (/[0-9]{6,}/.test(n)) return "El nombre no puede contener números largos.";
  if (aliasOfensivo(n) || ALIAS_RESERVADOS.test(variantesAlias(n)[0].replace(/ /g, ""))) return "Ese nombre no está permitido. Elige otro.";
  return "";
}
const quien = m => m.n || "Sin nombre";
/* Ordena por velocidad y, a igual velocidad, por precisión */
const mejorMarca = (a, b) => b.ppm - a.ppm || b.acc - a.acc;

function leerMarca(s) {
  const [n, ppm, acc, disp] = s.split(".");
  if (!/^\d{1,3}$/.test(ppm || "") || !/^\d{1,3}$/.test(acc || "")) return null;
  const m = { n: limpiarNombre(n.replace(/\+/g, " ")), ppm: +ppm, acc: +acc, movil: disp === "m" };
  if (m.ppm < 1 || m.ppm > RETO_PPM_MAX || m.acc < RETO_PREC_MIN || m.acc > 100) return null;
  if (motivoNombreReto(m.n)) m.n = ""; // el enlace se puede editar a mano: un nombre no permitido no se enseña
  return m;
}
function leerEnlaceReto(h) {
  try { h = decodeURIComponent(h); } catch (e) { return null; }
  if (h.length > 400) return null;
  const [id, modo, ...resto] = h.split("-"), f = /^([tw])(\d+)$/.exec(modo || "");
  if (!f) return null;
  const v = +f[2], op = (f[1] === "t" ? OPC_TIEMPO : OPC_PALABRAS).find(o => o.v === v);
  const texto = op && TEXTOS.find(t => t.id === id && t.n === (op.n || v));
  const marcas = resto.slice(0, MAX_MARCAS).map(leerMarca).filter(Boolean);
  return texto && marcas.length ? { texto: id, modo, tipo: f[1] === "t" ? "tiempo" : "palabras", valor: v, marcas, mejor: null } : null;
}
function enlaceReto(texto, modo, marcas) {
  const nom = n => encodeURIComponent(n).replace(/%20/g, "+");
  return `${DOM_WEB}/reto#${texto}-${modo}-${marcas.map(m => `${nom(m.n)}.${m.ppm}.${m.acc}${m.movil ? ".m" : ""}`).join("-")}`;
}
/* Marcas del enlace que se va a enviar: la propia, primera; después las del reto recibido, sin repetir la mía */
function marcasEnlace(r, nombre) {
  let mia = { n: nombre, ppm: r.ppm, acc: r.acc, movil: r.movil };
  let otras = r.reto ? r.reto.marcas : [];
  if (nombre) {
    const igual = m => m.n.toLowerCase() === nombre.toLowerCase();
    otras.filter(igual).forEach(m => { if (mejorMarca(m, mia) < 0) mia = Object.assign({}, m, { n: nombre }); });
    otras = otras.filter(m => !igual(m));
  }
  return [mia, ...otras.slice().sort(mejorMarca).slice(0, MAX_MARCAS - 1)];
}
const duracionReto = modo => modo[0] === "t" ? (modo === "t30" ? "30 segundos" : pl(+modo.slice(1) / 60, "minuto")) : `${modo.slice(1)} palabras`;
const retoActivo = () => EN_RETO && !!RETO && !practicaEspecial;

/* Se llama al pintar la práctica: si la dirección trae un reto, fija el texto y la duración */
function prepararReto() {
  if (EN_SEMANAL) { prepararSemanal(); return; }
  if (!EN_RETO) return;
  const h = location.hash.slice(1);
  if (h !== retoHash) {
    retoHash = h; RETO = h ? leerEnlaceReto(h) : null;
    if (RETO) {
      pTipo = RETO.tipo; pValor = RETO.valor; pTextoId = RETO.texto; pSinTildes = false; practicaEspecial = null;
      medir("reto-abierto", { modo: RETO.modo });
    } else if (h) aviso("El enlace del reto está incompleto. Pide que te lo envíen de nuevo o crea uno tú.");
    pintarReto();
  }
  document.body.classList.toggle("con-reto", retoActivo()); // oculta los selectores: el texto y la duración los fija el reto
}
function pintarReto() {
  const caja = $("retoCaja");
  if (!RETO) { caja.hidden = true; return; }
  const m = RETO.marcas[0];
  document.querySelector("#v-practica h1").textContent = m.n ? `${m.n} te reta a superar ${m.ppm} ppm` : `Te retan a superar ${m.ppm} ppm`;
  $("pLead").textContent = `${RETO.modo[0] === "t" ? `Escribe el mismo texto durante ${duracionReto(RETO.modo)}` : `Escribe el mismo texto de ${duracionReto(RETO.modo)}`}, sin registro. Gana quien consiga más palabras por minuto (ppm) con al menos un ${RETO_PREC_MIN} % de precisión.`;
  const dist = RETO.marcas.some(x => x.movil !== TACTIL);
  caja.innerHTML = (RETO.marcas.length > 1 ? tablaReto(RETO.marcas) : `<p>Marca que tienes que superar: <b>${m.ppm} ppm</b> con un <b>${m.acc} %</b> de precisión${m.movil ? ", escrita en un móvil" : ""}.</p>`)
    + (dist ? `<p class="nota">${TACTIL ? "Hay marcas hechas con el teclado de un ordenador. Desde el móvil la comparación no es justa: si puedes, abre este enlace en un ordenador." : "Hay marcas hechas en un móvil, así que la comparación no es del todo justa."}</p>` : "");
  caja.hidden = false;
}
function tablaReto(marcas) {
  return `<table class="rk-tabla"><caption class="sr">Marcas de este reto</caption><thead><tr><th scope="col">Puesto</th><th scope="col">Nombre</th><th scope="col">ppm</th><th scope="col">Precisión</th></tr></thead>
    <tbody>${marcas.slice().sort(mejorMarca).map((m, i) => `<tr${m.yo ? ` class="yo"` : ""}><td>${i + 1}</td><td>${m.yo ? "Tú" : esc(quien(m))}${m.movil ? ` <span class="rk-tu">(móvil)</span>` : ""}</td><td><b>${m.ppm}</b></td><td>${m.acc}%</td></tr>`).join("")}</tbody></table>`;
}
/* Al terminar la prueba de un reto: compara con la marca de quien lo envía. Se queda con el mejor intento. */
function finReto(d) {
  if (EN_SEMANAL) return finSemanal(d);
  if (!retoActivo()) return "";
  const rival = RETO.marcas[0], n = esc(rival.n || "tu rival");
  if (d.pausa || d.precision < RETO_PREC_MIN)
    return `<div class="reto-fin"><h2>Este intento no cuenta para el reto</h2><p>${d.pausa ? "Has utilizado la pausa." : `Necesitas al menos un ${RETO_PREC_MIN} % de precisión y has conseguido un ${d.precision} %.`} Puedes repetirlo.</p></div>`;
  if (d.ppm > RETO_PPM_MAX) return "";
  const yo = { n: "", ppm: d.ppm, acc: d.precision, cpm: d.cpm, movil: TACTIL, yo: true };
  if (!RETO.mejor || mejorMarca(yo, RETO.mejor) < 0) RETO.mejor = yo;
  const dif = d.ppm - rival.ppm, orden = mejorMarca(yo, rival);
  medir("reto-terminado", { modo: RETO.modo, resultado: orden < 0 ? "gana" : orden > 0 ? "pierde" : "empata" });
  const tit = dif > 0 ? `Has superado a ${n} por ${dif} ppm` : dif < 0 ? `Te han faltado ${-dif + 1} ppm para superar a ${n}`
    : orden < 0 ? `Misma velocidad que ${n}, pero ganas en precisión` : orden > 0 ? `Misma velocidad que ${n}, pero con menos precisión` : `Empate con ${n}`;
  return `<div class="reto-fin"><h2>${tit}</h2>${tablaReto([RETO.mejor, ...RETO.marcas])}${RETO.mejor !== yo ? `<p class="nota">En la tabla se mantiene tu mejor intento: ${RETO.mejor.ppm} ppm.</p>` : ""}</div>`;
}
/* Resultado que se envía: en un reto, el mejor intento */
function resultadoReto(r) {
  if (!retoActivo()) return r;
  return Object.assign({}, r, RETO.mejor && { ppm: RETO.mejor.ppm, acc: RETO.mejor.acc, cpm: RETO.mejor.cpm }, { reto: RETO });
}
/* Invitación a un grupo pendiente de crear la cuenta (grupos.js): el correo de confirmación puede abrirse en otra pestaña
   y allí no está la dirección de vuelta. Se borra al entrar en el grupo o a los 7 días. */
const CLAVE_INV = "typewrighting-invitacion";
function recordarInvitacion(codigo) { try { localStorage.setItem(CLAVE_INV, JSON.stringify({ codigo, d: Date.now() })); } catch (e) {} }
function olvidarInvitacion() { try { localStorage.removeItem(CLAVE_INV); } catch (e) {} }
function vueltaInvitacion() {
  try {
    const i = JSON.parse(localStorage.getItem(CLAVE_INV));
    if (i && /^[A-Za-z0-9]{10}$/.test(i.codigo) && Date.now() - i.d < 7 * 864e5) return "/grupos#unirse-" + i.codigo;
    if (i) olvidarInvitacion();
  } catch (e) {}
  return "";
}
/* Texto que acompaña al enlace */
function textoReto(r) {
  const dur = duracionReto(r.modo), mia = `${r.ppm} palabras por minuto con un ${r.acc} % de precisión`;
  if (r.reto) {
    const rival = r.reto.marcas[0], orden = mejorMarca(r, rival);
    if (orden < 0) return `He superado tu reto de mecanografía: ${mia}, y tú hiciste ${rival.ppm}. ¿Me lo devuelves?`;
    return `He aceptado tu reto de mecanografía: ${mia}, y tú hiciste ${rival.ppm}. ¿Puedes subir tu marca?`;
  }
  return `Te reto: he escrito a ${mia}. ¿Me superas? Mismo texto, ${dur}, sin registro.`;
}
