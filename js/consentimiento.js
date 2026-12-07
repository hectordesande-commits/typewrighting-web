/* =========================================================
   CONSENTIMIENTO DE COOKIES (RGPD / LSSI)
   Ahora mismo la web solo usa almacenamiento técnico, que no
   necesita permiso, así que el aviso NO aparece.
   Cuando quieras añadir estadísticas o anuncios:
     1. Pon activo: true en la categoría.
     2. Pega dentro de cargar() el código que te dé el proveedor
        (Google Analytics, AdSense…). Solo se ejecutará si el
        usuario lo acepta.
     3. Completa la tabla de la política de cookies (index.html).
   El aviso aparecerá solo y volverá a preguntar a los 12 meses.
   ========================================================= */
const CONSENT = {
  analitica: {
    activo: false,
    nombre: "estadísticas",
    cargar() {
      // Ejemplo (Google Analytics 4). Cambia G-XXXXXXX por tu ID:
      // const s = document.createElement("script"); s.async = true;
      // s.src = "https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"; document.head.appendChild(s);
      // window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);}
      // gtag("js", new Date()); gtag("config", "G-XXXXXXX", { anonymize_ip: true });
    }
  },
  publicidad: {
    activo: false,
    nombre: "publicidad",
    cargar() {
      // Ejemplo (Google AdSense). Cambia ca-pub-XXXXXXXX por tu ID:
      // const s = document.createElement("script"); s.async = true; s.crossOrigin = "anonymous";
      // s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXX"; document.head.appendChild(s);
    }
  }
};

const Consentimiento = (() => {
  const CLAVE = "typewrighting-consentimiento", DURACION = 365 * 864e5;
  const activas = () => Object.keys(CONSENT).filter(k => CONSENT[k].activo);
  const cargadas = new Set();
  function leer() {
    try { const c = JSON.parse(localStorage.getItem(CLAVE)); if (c && Date.now() - c.fecha < DURACION) return c; } catch (e) {}
    return null;
  }
  function aplicar(c) {
    activas().forEach(k => { if (c[k] && !cargadas.has(k)) { cargadas.add(k); try { CONSENT[k].cargar(); } catch (e) { console.warn(e); } } });
  }
  function guardarDecision(elec) {
    const antes = leer() || {};
    const c = { fecha: Date.now() };
    activas().forEach(k => c[k] = !!elec[k]);
    try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch (e) {}
    $("consent").hidden = true;
    // Si retira un permiso ya dado, recargamos para dejar de usar ese servicio
    if (activas().some(k => antes[k] && !c[k] && cargadas.has(k))) { location.reload(); return; }
    aplicar(c);
  }
  function mostrar(detalle) {
    const ks = activas(), c = leer() || {};
    $("consentTipos").textContent = ks.length ? "de " + ks.map(k => CONSENT[k].nombre).join(" y ") : "";
    $("consentTit").nextElementSibling.firstChild.textContent = ks.length
      ? "Usamos almacenamiento técnico para guardar tu progreso. Con tu permiso, usaremos también cookies "
      : "Ahora mismo solo usamos almacenamiento técnico para guardar tu progreso, que no necesita tu permiso. No usamos cookies de estadísticas ni de publicidad";
    $("cOptAna").hidden = !CONSENT.analitica.activo; $("cOptPub").hidden = !CONSENT.publicidad.activo;
    $("cAna").checked = !!c.analitica; $("cPub").checked = !!c.publicidad;
    $("consentOpc").hidden = !detalle || !ks.length;
    $("cConfig").hidden = !!detalle || !ks.length;
    $("cGuardar").hidden = !detalle || !ks.length;
    $("cRechazar").hidden = !ks.length;
    $("cAceptar").textContent = ks.length ? "Aceptar" : "Entendido";
    $("consent").hidden = false;
  }
  function iniciar() {
    const c = leer(), ks = activas();
    if (!ks.length) return;
    if (c && ks.every(k => k in c)) aplicar(c); else mostrar(false);
  }
  $("cAceptar").addEventListener("click", () => { if (!activas().length) { $("consent").hidden = true; return; } guardarDecision(Object.fromEntries(activas().map(k => [k, true]))); });
  $("cRechazar").addEventListener("click", () => guardarDecision({}));
  $("cConfig").addEventListener("click", () => mostrar(true));
  $("cGuardar").addEventListener("click", () => guardarDecision({ analitica: $("cAna").checked, publicidad: $("cPub").checked }));
  document.addEventListener("click", e => { if (e.target.closest("[data-a=cookies]")) mostrar(true); });
  return { iniciar, mostrar, acepta: k => !!leer()?.[k] };
})();
Consentimiento.iniciar();
