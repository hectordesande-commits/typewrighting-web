/* =========================================================
   ALMACÉN LOCAL
   Todo se guarda primero en el navegador (localStorage), con la
   clave "tecleo-datos-v2" (NO cambiarla: se perdería el progreso).
   Si el usuario tiene cuenta, cuentas.js copia además el perfil
   en Supabase y lo mezcla con el de otros dispositivos.
   ========================================================= */
const Almacen = {
  clave: "tecleo-datos-v2",
  cargar() {
    let bd = null;
    try { bd = JSON.parse(localStorage.getItem(this.clave)); } catch (e) {}
    if (!bd || !bd.perfiles) bd = { activo: null, perfiles: {}, clases: {} };
    bd.clases = bd.clases || {};
    for (const id in bd.perfiles) bd.perfiles[id] = Object.assign(this.perfilVacio(""), bd.perfiles[id]);
    return bd;
  },
  guardar(bd) {
    try { localStorage.setItem(this.clave, JSON.stringify(bd)); } catch (e) {}
  },
  perfilVacio(nombre, email) {
    return { nombre, email: email || "", creado: Date.now(), invitado: !email && nombre === "Invitado",
      curso: {}, desbloq: 1, curso2: {}, desbloq2: 0, curso3: {}, desbloq3: 0, nivelHecho: false, tests: [], teclas: {}, tareasHechas: {}, records: {}, tiempo: 0, dias: [],
      logros: {}, retos: {}, juegos: {}, textos: [], premium: false, clase: "", prefs: {}, reinicio: 0 };
  }
};

/* Singular o plural según la cantidad: pl(1, "prueba") → "1 prueba"; pl(3, "prueba") → "3 pruebas" */
function pl(n, sing, plur) { return `${n} ${n === 1 ? sing : (plur || sing + "s")}`; }
