/* =========================================================
   CONFIGURACIÓN DE TYPEWRIGHTING
   Es el ÚNICO archivo que tienes que tocar para activar las cuentas.
   Mientras supabaseUrl o supabaseKey estén vacíos, la web funciona
   igual que siempre, sin cuentas y sin botón de "Entrar".

   Dónde encontrar los valores (ver CUENTAS.md, paso 3):
   Supabase → tu proyecto → Project Settings → API Keys / Data API
   - supabaseUrl: la "Project URL", algo como https://abcdefgh.supabase.co
   - supabaseKey: la clave PUBLICABLE (empieza por sb_publishable_) o la
     antigua "anon public". Es pública a propósito: los datos los protege
     la seguridad por filas (RLS) del archivo supabase.sql.
   NUNCA pongas aquí la clave "secret" ni la "service_role".
   ========================================================= */
const CONFIG = {
  supabaseUrl: "https://ngwfdnwwxqfemiqgjfkl.supabase.co",
  supabaseKey: "sb_publishable_e9WTDBUTeb_hNT5aIux4sg_-RIsFVoy",
  google: true, // pon false si no configuras el acceso con Google

  // ANALÍTICA (Umami Cloud, sin cookies). Ver js/analitica.js.
  // Umami → Settings → Websites → Edit → Tracking code: copia aquí
  // el valor de data-website-id y la dirección de src.
  umamiId: "154266ee-065b-432b-a104-0bb8fb7546a4",
  umamiSrc: "https://cloud.umami.is/script.js"
};
