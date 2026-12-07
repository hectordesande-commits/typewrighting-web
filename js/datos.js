/* =========================================================
   DATOS DE TECLEO
   Aquí está todo el contenido: dedos, lecciones del curso,
   palabras para generar ejercicios y textos de práctica.
   Para añadir textos o lecciones, solo hay que editar este archivo.
   ========================================================= */

/* ---------- Dedos: qué dedo pulsa cada tecla (España y Latinoamérica) ---------- */
const DEDOS = {
  mi: { nombre: "meñique izquierdo", teclas: "º|1qa<z" },
  ai: { nombre: "anular izquierdo", teclas: "2wsx" },
  ci: { nombre: "corazón izquierdo", teclas: "3edc" },
  ii: { nombre: "índice izquierdo", teclas: "45rtfgvb" },
  id: { nombre: "índice derecho", teclas: "67yuhjnm" },
  cd: { nombre: "corazón derecho", teclas: "8ik," },
  ad: { nombre: "anular derecho", teclas: "9ol." },
  md: { nombre: "meñique derecho", teclas: "0'¡¿p`+ñ´ç{}-" },
  pu: { nombre: "pulgar", teclas: " " }
};
const DEDO_DE = {};
for (const [id, d] of Object.entries(DEDOS)) for (const t of d.teclas) DEDO_DE[t] = id;
DEDO_DE.shl = "mi"; DEDO_DE.tab = "mi"; DEDO_DE.caps = "mi";
DEDO_DE.shr = "md"; DEDO_DE.bk = "md"; DEDO_DE.altgr = "pu";

/* El curso (mundos y niveles) está en curso-datos.js y curso.js */

/* ---------- Palabras frecuentes para los ejercicios del curso ---------- */
const PALABRAS = ("a al ala alas da das dad la las lada sal sala salas falda faldas hada hadas gala galas haga ja jaja ka añada saga sagas fa si ja " +
"ella el le les lee leí idea ideas fila filas dile sigue dije dijo hija hijas hijo deja dejas sed sede seda sea fe fea fiel sale salió " +
"risa rosa ruido rueda regla real reír reloj ley rey tela tierra tarde todo todos toda tiempo tú tu ti tío tía tirar otro otra otros " +
"yo ya ayer yema hoy muy suyo tuyo playa rayo joya " +
"oso ola olor ojo ojos hola hora horas ropa pato perro pera pie piel pelo pala papel puerta paso pared poco pido pues puedo pero por para " +
"que qué quiero quiso queso quedar quieto aquí equipo " +
"web wifi kiwi " +
"mar mesa mano madre mujer mundo mucho mismo más mal mal miel mía mío vida vivo ver vez vaso vale viaje viejo verde vuelo voz " +
"casa cosa coche cama campo cielo cine carta cada cerca como cuando cuatro coco cara " +
"no nos nada noche nunca nuevo nueva niño niña nieve nube nubes nariz nombre buen bueno buena bien boca bota beso bajo barco libro libre " +
"luz paz pez vez feliz lápiz zapato zona azul taza mozo pozo raza " +
"examen éxito texto taxi sexto " +
"agua aire árbol amigo amiga año arena azúcar animal abrir alto alta bonito bonita blanco calle ciudad calor comer correr cantar dormir " +
"dulce escuela fuego fruta flor gato grande gente hermano hermana jugar juego jardín leche lento limón lluvia luna madera manzana " +
"mañana música noche ojos pan pájaro parque pelota piso plato pueblo queso río ruta sábado semana silla sol sopa sueño tarde tren uva " +
"verano ventana viento camión canción corazón también después además según está están más así allí aquí fácil difícil rápido último").split(" ").filter(Boolean);

/* ---------- Frases para las lecciones de textos del curso ---------- */
const FRASES_CURSO = [
  "Hoy hace un día perfecto para dar un paseo por el parque.",
  "Mi gato duerme al sol junto a la ventana de la cocina.",
  "Los domingos comemos paella en casa de mis abuelos.",
  "Escribir sin mirar el teclado es cuestión de práctica.",
  "El tren de las ocho llega siempre con cinco minutos de retraso.",
  "En verano nos gusta bañarnos en el río cerca del pueblo.",
  "La biblioteca abre a las nueve y cierra a las dos de la tarde.",
  "Cada día escribo un poco más rápido y con menos errores.",
  "¿Te apetece un café con leche o prefieres un zumo de naranja?",
  "¡Qué bonita está la ciudad cuando empieza a nevar!"
];

/* Los textos de práctica están en textos.js */
