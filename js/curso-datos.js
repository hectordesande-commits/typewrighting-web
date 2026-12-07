/* =========================================================
   CURSO DE TYPEWRIGHTING (versión 3, diciembre 2026)
   10 unidades. Las filas de letras y la de números se aprenden
   DEDO A DEDO, siempre en el mismo orden:
     índices → corazón → índice + corazón → anular →
     índice + corazón + anular → meñique → meñique + anular → toda la fila
   Mayúsculas, tildes, puntuación y símbolos se ordenan por gesto
   (Mayús, tecla muerta, AltGr), porque ahí la dificultad no es el dedo.

   Cada nivel tiene varias RONDAS; cada ronda genera un texto nuevo.
   Una ronda se aprueba si no pasas del máximo de errores ("fallos";
   si lo pasas, se corta en el momento) y llegas a la velocidad mínima ("ppm").
   El último nivel de cada unidad es un EXAMEN (una ronda larga) que abre la siguiente.
   Campos: t título · tipo (ver GEN en curso.js) · k teclas del nivel ·
     c caracteres por ronda (niveles por dedos) · n palabras por ronda (resto) ·
     rondas · fallos · ppm · sinTeclado · intro (una frase) · consejo
   ex (en cada unidad): pantalla de explicación que se ve antes de empezarla.
   ========================================================= */

const MUNDOS = [
  { id: 1, t: "La fila guía", d: "La posición base: cada dedo en su tecla.", ex: {
    breve: "La posición de reposo. Los índices van sobre F y J, que tienen relieve, y el resto de dedos a su lado.",
      que: "La fila guía es la fila central del teclado: A S D F para la mano izquierda y J K L Ñ para la derecha. Es la posición de reposo. Todas las demás teclas se alcanzan desde aquí y, después de pulsarlas, los dedos vuelven a esta fila.",
      dedos: "Busca con los índices las teclas F y J: tienen un pequeño relieve. Apoya el resto de los dedos a los lados, uno por tecla. Los pulgares descansan sobre el espacio. G y H no tienen dedo fijo: las pulsan los índices estirándose hacia el centro.",
      teclas: "asdfghjklñ", consejos: ["Mira la pantalla, no tus manos. Al principio irás despacio; es lo esperado.", "Pulsa con un toque corto y ligero, sin apretar.", "Usa siempre el mismo pulgar para el espacio."] },
    niveles: [
    { t: "Índices: F y J", tipo: "dedos", k: "fj", c: 270, tr: 3, rondas: 3, fallos: 5, ppm: 0,
      intro: "Los dos índices sobre F y J. Es la base de todo el curso.", consejo: "Nota el relieve de F y J sin mirar." },
    { t: "Corazón: D y K", tipo: "dedos", k: "dk", c: 270, tr: 3, rondas: 4, fallos: 5, ppm: 0,
      intro: "Los dedos corazón pulsan D y K sin que los índices se muevan de F y J.", consejo: "Cada dedo pulsa y vuelve a su tecla." },
    { t: "Índice y corazón", tipo: "dedos", k: "fjdk", c: 270, tr: 3, rondas: 3, fallos: 5, ppm: 5,
      intro: "F, J, D y K mezcladas: los dos primeros dedos de cada mano trabajan juntos.", consejo: "Busca un ritmo regular, aunque sea lento." },
    { t: "Anular: S y L", tipo: "dedos", k: "sl", c: 270, tr: 3, rondas: 4, fallos: 5, ppm: 5,
      intro: "Los anulares pulsan S y L.", consejo: "El anular es menos ágil: dale tiempo." },
    { t: "Índice, corazón y anular", tipo: "dedos", k: "fjdksl", c: 270, tr: 3, rondas: 3, fallos: 5, ppm: 6,
      intro: "Seis teclas y tres dedos por mano.", consejo: "Muñecas relajadas y sin apoyar con fuerza." },
    { t: "Meñique: A y Ñ", tipo: "dedos", k: "añ", c: 270, tr: 3, rondas: 5, fallos: 5, ppm: 6,
      intro: "Los meñiques pulsan A y Ñ. Con la A llegan las primeras palabras: sala, falda, hada.", consejo: "El meñique es el dedo más débil. Despacio, pero sin mirar." },
    { t: "Meñique y anular", tipo: "dedos", k: "aslñ", c: 270, tr: 3, rondas: 4, fallos: 5, ppm: 7,
      intro: "Los dos dedos exteriores de cada mano, juntos.", consejo: "Que no se levante toda la mano al usar el meñique." },
    { t: "Índices hacia el centro: G y H", tipo: "dedos", k: "gh", c: 300, tr: 3, rondas: 5, fallos: 5, ppm: 7,
      intro: "El índice izquierdo se estira a la G y el derecho a la H. Después vuelven a F y J.", consejo: "Solo se mueve el índice; el resto de la mano se queda quieta." },
    { t: "Toda la fila guía", tipo: "dedos", k: "asdfghjklñ", c: 300, tr: 3, rondas: 4, fallos: 5, ppm: 8,
      intro: "Las diez teclas de la fila, con palabras reales.", consejo: "Intenta no detenerte entre una palabra y la siguiente." },
    { t: "Examen de la fila guía", tipo: "examen", k: "asdfghjklñ", jefe: true, c: 380, rondas: 1, fallos: 15, ppm: 9,
      intro: "Una ronda larga con toda la fila guía.", consejo: "Precisión antes que velocidad." }
  ]},
  { id: 2, t: "La fila superior", d: "Las vocales E, I, O, U y el resto de la fila de arriba.", ex: {
    breve: "Las vocales E, I, O, U y el resto de la fila de arriba. Cada dedo sube desde su tecla de la fila guía y vuelve.",
      que: "La fila superior contiene cuatro vocales (E, I, O, U) y algunas de las consonantes más frecuentes, como R, T y P. Al terminarla podrás escribir la mayoría de las palabras del español.",
      dedos: "Cada dedo sube desde su tecla de la fila guía a la de arriba, un poco hacia la izquierda: el corazón izquierdo de D a E, el anular derecho de L a O. Los índices cubren además la columna del centro: el izquierdo pulsa R y T, y el derecho, U e Y. Pulsa y vuelve enseguida a la fila guía.",
      teclas: "qwertyuiop", consejos: ["El dedo sube, pulsa y regresa. La mano no se desplaza.", "Si cometes muchos errores, reduce el ritmo: la velocidad llega por sí sola.", "Tras la Q casi siempre va la U: que, quien, aquí."] },
    niveles: [
    { t: "Índices: R, T, Y, U", tipo: "dedos", k: "rtyu", c: 330, tr: 3, rondas: 5, fallos: 6, ppm: 7,
      intro: "Cada índice tiene dos teclas: R y T el izquierdo, Y y U el derecho.", consejo: "T e Y quedan más lejos: estira solo el índice." },
    { t: "Corazón: E e I", tipo: "dedos", k: "ei", c: 330, tr: 3, rondas: 5, fallos: 6, ppm: 8,
      intro: "El corazón izquierdo sube a la E y el derecho a la I.", consejo: "La E es la letra más frecuente del español." },
    { t: "Índice y corazón", tipo: "dedos", k: "rtyuei", c: 330, tr: 3, rondas: 4, fallos: 6, ppm: 9,
      intro: "R, T, Y, U, E e I mezcladas con la fila guía.", consejo: "Lee la palabra entera antes de escribirla." },
    { t: "Anular: W y O", tipo: "dedos", k: "wo", c: 330, tr: 3, rondas: 5, fallos: 6, ppm: 9,
      intro: "El anular izquierdo sube a la W y el derecho a la O.", consejo: "La O es de las vocales más usadas." },
    { t: "Índice, corazón y anular", tipo: "dedos", k: "rtyueiwo", c: 330, tr: 3, rondas: 4, fallos: 6, ppm: 10,
      intro: "Tres dedos por mano en la fila superior.", consejo: "Vuelve siempre a la fila guía entre tecla y tecla." },
    { t: "Meñique: Q y P", tipo: "dedos", k: "qp", c: 330, tr: 3, rondas: 5, fallos: 6, ppm: 10,
      intro: "Los meñiques suben: el izquierdo a la Q y el derecho a la P.", consejo: "Mueve solo el meñique." },
    { t: "Meñique y anular", tipo: "dedos", k: "qpwo", c: 330, tr: 3, rondas: 4, fallos: 6, ppm: 11,
      intro: "Q, P, W y O: los extremos de la fila superior.", consejo: "Despacio en las palabras con Q y P." },
    { t: "Toda la fila superior", tipo: "dedos", k: "qwertyuiop", c: 360, tr: 3, rondas: 4, fallos: 6, ppm: 12,
      intro: "La fila superior completa junto con la fila guía.", consejo: "Mantén un ritmo constante." },
    { t: "Examen de la fila superior", tipo: "examen", k: "qwertyuiop", jefe: true, c: 440, rondas: 1, fallos: 18, ppm: 12,
      intro: "Una ronda larga con las dos filas aprendidas.", consejo: "Respira y no aceleres al final." }
  ]},
  { id: 3, t: "La fila inferior", d: "Las últimas letras, la coma, el punto y el guion.", ex: {
    breve: "Z, X, C, V, B, N, M, la coma, el punto y el guion. Cada dedo baja desde la fila guía y vuelve.",
      que: "La fila inferior completa el abecedario (Z, X, C, V, B, N, M) y añade tres signos que vas a usar a diario: la coma, el punto y el guion.",
      dedos: "Ahora los dedos bajan desde su tecla de la fila guía a la de abajo, un poco hacia la derecha: el corazón izquierdo de D a C, el corazón derecho de K a la coma, el anular derecho de L al punto. Los índices cubren también la columna del centro: el izquierdo pulsa V y B, y el derecho, N y M. Pulsa y vuelve a la fila guía.",
      teclas: "zxcvbnm,.-", consejos: ["Después de la coma y del punto va siempre un espacio.", "Baja el dedo sin doblar la muñeca.", "La N es muy frecuente: merece la pena dominarla."] },
    niveles: [
    { t: "Índices: V, B, N, M", tipo: "dedos", k: "vbnm", c: 360, tr: 3, rondas: 5, fallos: 6, ppm: 11,
      intro: "V y B con el índice izquierdo, N y M con el derecho.", consejo: "B y N quedan hacia el centro: estira solo el índice." },
    { t: "Corazón: C y coma", tipo: "dedos", k: "c,", c: 360, tr: 3, rondas: 5, fallos: 6, ppm: 11,
      intro: "El corazón izquierdo baja a la C y el derecho a la coma.", consejo: "Coma y espacio, sin pausa entre ellos." },
    { t: "Índice y corazón", tipo: "dedos", k: "vbnmc,", c: 360, tr: 3, rondas: 4, fallos: 6, ppm: 12,
      intro: "V, B, N, M, C y la coma, dentro de palabras.", consejo: "Mira la pantalla, no el teclado." },
    { t: "Anular: X y punto", tipo: "dedos", k: "x.", c: 360, tr: 3, rondas: 5, fallos: 6, ppm: 12,
      intro: "El anular izquierdo baja a la X y el derecho al punto.", consejo: "Cada frase acaba en punto y espacio." },
    { t: "Índice, corazón y anular", tipo: "dedos", k: "vbnmc,x.", c: 360, tr: 3, rondas: 4, fallos: 6, ppm: 13,
      intro: "Casi toda la fila inferior junta.", consejo: "Ritmo regular, sin acelerones." },
    { t: "Meñique: Z y guion", tipo: "dedos", k: "z-", c: 360, tr: 3, rondas: 5, fallos: 6, ppm: 13,
      intro: "El meñique izquierdo baja a la Z y el derecho al guion.", consejo: "Con la Z ya conoces todas las letras." },
    { t: "Meñique y anular", tipo: "dedos", k: "z-x.", c: 360, tr: 3, rondas: 4, fallos: 6, ppm: 14,
      intro: "Z, X, punto y guion: los extremos de la fila inferior.", consejo: "Que la mano no gire al usar el meñique." },
    { t: "Toda la fila inferior", tipo: "dedos", k: "zxcvbnm,.-", c: 390, tr: 3, rondas: 4, fallos: 7, ppm: 14,
      intro: "Todo el abecedario, con comas y puntos.", consejo: "Que no haya pausas largas entre palabras." },
    { t: "Examen del abecedario", tipo: "examen", k: "zxcvbnm,.-", jefe: true, c: 500, rondas: 1, fallos: 20, ppm: 15,
      intro: "Todas las letras y los signos de la fila inferior en una ronda larga.", consejo: "Ritmo constante de principio a fin." }
  ]},
  { id: 4, t: "Fluidez", d: "Las sílabas y palabras que más vas a escribir.", ex: {
    breve: "Sílabas y palabras frecuentes del español, para escribirlas sin pensar letra a letra.",
      que: "Ya conoces todas las letras. Ahora toca automatizar lo que más se repite en español: sílabas frecuentes, las cien palabras más usadas, palabras largas y grupos que siempre van juntos, como «de la» o «por eso».",
      dedos: "No hay teclas nuevas: cada letra se pulsa con el dedo que ya has aprendido. El objetivo es que una sílaba o una palabra corta salga como un solo gesto, sin pensar letra a letra.",
      teclas: "", consejos: ["Lee una palabra por delante de la que escribes.", "El espacio también es una tecla: púlsalo sin pausa.", "Desde el examen de esta unidad, el teclado de la pantalla desaparece."] },
    niveles: [
    { t: "Sílabas frecuentes", tipo: "silabas", n: 80, tr: 3, rondas: 3, fallos: 5, ppm: 15,
      intro: "Las combinaciones de letras más comunes del español.", consejo: "Escribe cada sílaba como un solo gesto." },
    { t: "Las 50 palabras más usadas", tipo: "frecuentes", de: 0, a: 50, n: 88, tr: 3, rondas: 3, fallos: 5, ppm: 16,
      intro: "Con estas palabras se escribe casi la mitad de cualquier texto.", consejo: "Son cortas: no te detengas entre una y otra." },
    { t: "Otras 50 palabras frecuentes", tipo: "frecuentes", de: 50, a: 110, n: 88, tr: 3, rondas: 3, fallos: 7, ppm: 16,
      intro: "El siguiente grupo de palabras de uso diario.", consejo: "Lee una palabra por delante de la que escribes." },
    { t: "Palabras largas", tipo: "largas", n: 60, tr: 3, rondas: 3, fallos: 9, ppm: 16,
      intro: "Palabras de siete letras o más. En ellas se nota si todavía miras el teclado.", consejo: "Divide mentalmente la palabra en sílabas." },
    { t: "Parejas de palabras", tipo: "pares", n: 92, tr: 3, rondas: 3, fallos: 5, ppm: 17,
      intro: "Grupos que siempre van juntos: de la, en el, por eso.", consejo: "Escríbelos como si fueran una sola palabra." },
    { t: "Examen de fluidez", tipo: "mezcla", jefe: true, sinTeclado: true, n: 105, rondas: 1, fallos: 20, ppm: 18,
      intro: "Primer examen sin teclado en pantalla.", consejo: "Ya no necesitas la ayuda visual. Confía en tus dedos." }
  ]},
  { id: 5, t: "Mayúsculas", d: "Mayús con la mano contraria a la letra.", ex: {
    breve: "Mayús se pulsa con la mano contraria a la letra: letra de la izquierda, Mayús derecho, y al revés.",
      que: "Las mayúsculas se escriben manteniendo pulsada la tecla Mayús. Hay dos, una a cada lado, y la regla es siempre la misma: se usa la de la mano contraria a la letra.",
      dedos: "Para una letra de la mano derecha (J, L, M, P…), el meñique izquierdo mantiene el Mayús izquierdo. Para una letra de la mano izquierda (A, S, R, T…), el meñique derecho mantiene el Mayús derecho. Primero Mayús, luego la letra, y se suelta.",
      teclas: "shl shr", consejos: ["No uses Bloq Mayús: se pierde tiempo y se cometen errores.", "Mayús y letra deben sonar casi a la vez.", "Punto, espacio y Mayús forman un solo movimiento."] },
    niveles: [
    { t: "Mayús izquierda", tipo: "mayus", lado: "izq", n: 64, tr: 3, rondas: 3, fallos: 5, ppm: 13,
      intro: "Letras de la mano derecha con el Mayús izquierdo.", consejo: "Mayús primero, letra después, y suelta." },
    { t: "Mayús derecha", tipo: "mayus", lado: "der", n: 64, tr: 3, rondas: 3, fallos: 5, ppm: 13,
      intro: "Letras de la mano izquierda con el Mayús derecho.", consejo: "El meñique derecho mantiene; los otros dedos siguen en su sitio." },
    { t: "Nombres y lugares", tipo: "mayus", lado: "nombres", n: 72, tr: 3, rondas: 3, fallos: 7, ppm: 14,
      intro: "Nombres de personas y ciudades, con los dos Mayús.", consejo: "Piensa qué mano lleva la letra y usa el Mayús de la otra." },
    { t: "Mayúscula al empezar", tipo: "mayus", lado: "frases", n: 76, tr: 3, rondas: 3, fallos: 6, ppm: 15,
      intro: "Frases completas: mayúscula al principio y punto al final.", consejo: "Punto, espacio y Mayús: un solo movimiento." },
    { t: "Examen de mayúsculas", tipo: "mezcla", jefe: true, sinTeclado: true, n: 82, rondas: 1, fallos: 18, ppm: 16,
      intro: "Mayúsculas de los dos lados, sin teclado en pantalla.", consejo: "Mano contraria, siempre." }
  ]},
  { id: 6, t: "Tildes", d: "Para escribir correctamente en español.", ex: {
    breve: "Una tilde son dos pulsaciones: primero la tecla de la tilde y después la vocal.",
      que: "En el teclado, una vocal con tilde son dos pulsaciones: primero la tecla de la tilde y después la vocal. La tecla de la tilde no escribe nada por sí sola; por eso se llama tecla muerta.",
      dedos: "La tilde está a la derecha de la Ñ y se pulsa con el meñique derecho. Para la ü, mantén el Mayús izquierdo, pulsa la tecla de la tilde y suelta; después pulsa la U.",
      dedosLA: "La tilde está a la derecha de la P y se pulsa con el meñique derecho. Para la ü, mantén el Mayús izquierdo, pulsa la tecla de la tilde y suelta; después pulsa la U.",
      teclas: "´ shl", consejos: ["Tilde y vocal, sin pausa entre las dos.", "Escribe la tilde en su lugar, no al terminar la palabra.", "Una tilde olvidada cuenta como error."] },
    niveles: [
    { t: "Á y É", tipo: "tildes", k: "áé", n: 64, tr: 3, rondas: 3, fallos: 5, ppm: 13,
      intro: "Tilde y luego la vocal: á, é.", introLA: "Tilde (a la derecha de la P) y luego la vocal: á, é.", consejo: "Tilde y vocal, sin pausa entre las dos." },
    { t: "Í, Ó y Ú", tipo: "tildes", k: "íóú", n: 64, tr: 3, rondas: 3, fallos: 5, ppm: 13,
      intro: "El mismo gesto con las otras vocales: í, ó, ú.", consejo: "La terminación -ción es muy frecuente: practícala bien." },
    { t: "La diéresis: ü", tipo: "tildes", k: "ü", n: 52, tr: 3, rondas: 3, fallos: 6, ppm: 11,
      intro: "Mayús izquierdo con la tecla de la tilde, y después la U: pingüino, cigüeña.", consejo: "Es poco frecuente, pero conviene saber escribirla." },
    { t: "Palabras con tilde de cada día", tipo: "tildes", k: "frecuentes", n: 76, tr: 3, rondas: 3, fallos: 6, ppm: 15,
      intro: "Más, también, está, qué, así: las tildes que más vas a escribir.", consejo: "Escribe la tilde en su lugar, no al final." },
    { t: "Frases con tildes", tipo: "frases", pool: "tildes", n: 80, tr: 3, rondas: 3, fallos: 6, ppm: 15,
      intro: "Frases completas con tildes, mayúsculas y puntos.", consejo: "Lee la frase entera antes de empezar." },
    { t: "Examen de tildes", tipo: "mezcla", jefe: true, sinTeclado: true, n: 82, rondas: 1, fallos: 18, ppm: 16,
      intro: "Toda la unidad, sin teclado en pantalla.", consejo: "Una tilde olvidada también cuenta como error." }
  ]},
  { id: 7, t: "Puntuación", d: "Comas, puntos, preguntas y exclamaciones.", ex: {
    breve: "Punto y coma, dos puntos, ¿?, ¡! y comillas, dentro de frases reales.",
      que: "Los signos de puntuación dentro de frases reales: punto, coma, punto y coma, dos puntos, interrogaciones, exclamaciones y comillas. En español, las preguntas y las exclamaciones se abren y se cierran.",
      dedos: "Casi todos los signos están en la mano derecha y varios necesitan Mayús: ; es Mayús + coma, : es Mayús + punto y ? es Mayús + la tecla a la derecha del 0. Como esas teclas son de la mano derecha, el Mayús se pulsa con la izquierda.",
      teclas: ",.'¡12 shl shr", consejos: ["Después de un signo, siempre un espacio.", "No olvides el signo de apertura: ¿ y ¡.", "Un signo mal colocado también es un error."] },
    niveles: [
    { t: "El punto y la coma", tipo: "signos", k: ".,", n: 72, tr: 3, rondas: 3, fallos: 6, ppm: 15,
      intro: "Punto y coma dentro de frases reales.", consejo: "Después del signo, siempre un espacio." },
    { t: "Punto y coma ; y dos puntos :", tipo: "signos", k: ";:", n: 72, tr: 3, rondas: 3, fallos: 6, ppm: 14,
      intro: "El ; es Mayús + coma y los : son Mayús + punto, con el Mayús izquierdo.", consejo: "Mismo dedo que la coma y el punto, con Mayús." },
    { t: "Preguntas: ¿ ?", tipo: "signos", k: "¿?", n: 68, tr: 3, rondas: 3, fallos: 6, ppm: 14,
      intro: "El ¿ es Mayús + ¡ y el ? es Mayús + ' (las dos a la derecha del 0).",
      introLA: "El ¿ tiene tecla propia, a la derecha del ', y el ? es Mayús + ' (las dos a la derecha del 0).", consejo: "No te olvides del signo de apertura." },
    { t: "Exclamaciones: ¡ !", tipo: "signos", k: "¡!", n: 68, tr: 3, rondas: 3, fallos: 6, ppm: 14,
      intro: "El ¡ tiene tecla propia, a la derecha del ', y el ! es Mayús derecho + 1.",
      introLA: "El ¡ es Mayús + ¿ (a la derecha del ') y el ! es Mayús derecho + 1.", consejo: "Abrir y cerrar, igual que las preguntas." },
    { t: "Comillas", tipo: "signos", k: "\"", n: 68, tr: 3, rondas: 3, fallos: 6, ppm: 14,
      intro: "Las comillas \" son Mayús derecho + 2.", consejo: "Abre y cierra con el mismo signo." },
    { t: "Frases con todo", tipo: "signos", k: "todo", n: 84, tr: 3, rondas: 3, fallos: 7, ppm: 16,
      intro: "Todos los signos mezclados en frases reales.", consejo: "Lee con los ojos un poco por delante de tus dedos." },
    { t: "Examen de puntuación", tipo: "mezcla", jefe: true, sinTeclado: true, n: 90, rondas: 1, fallos: 20, ppm: 17,
      intro: "Puntuación completa, sin teclado en pantalla.", consejo: "Un signo mal colocado también es un error." }
  ]},
  { id: 8, t: "La fila de números", d: "Las cifras, dedo a dedo, como las filas de letras.", ex: {
    breve: "Las cifras, dedo a dedo, igual que las filas de letras. Cada dedo sube dos filas y vuelve.",
      que: "La fila de números es la más alejada de la fila guía. Se aprende igual que las de letras: primero los índices, luego el corazón, y así hasta la fila completa. Al final, fechas, horas y cantidades dentro de frases.",
      dedos: "Cada cifra la pulsa el mismo dedo que la letra que tiene debajo: el índice izquierdo sube al 4 y al 5 (encima de R y T), el derecho al 6 y al 7, el corazón al 3 y al 8, el anular al 2 y al 9 y el meñique al 1 y al 0.",
      teclas: "1234567890", consejos: ["El salto es largo: estira el dedo, no muevas la mano.", "Vuelve a la fila guía después de cada número.", "No cambies de ritmo al llegar a una cifra."] },
    niveles: [
    { t: "Índices: 4, 5, 6, 7", tipo: "dedos", k: "4567", c: 300, tr: 3, rondas: 4, fallos: 5, ppm: 7,
      intro: "4 y 5 con el índice izquierdo, 6 y 7 con el derecho.", consejo: "El 5 y el 6 quedan lejos: estira solo el índice." },
    { t: "Corazón: 3 y 8", tipo: "dedos", k: "38", c: 300, tr: 3, rondas: 5, fallos: 5, ppm: 7,
      intro: "El corazón izquierdo sube al 3 y el derecho al 8.", consejo: "Corazón izquierdo: E y 3. Corazón derecho: I y 8." },
    { t: "Índice y corazón", tipo: "dedos", k: "345678", c: 300, tr: 3, rondas: 4, fallos: 5, ppm: 8,
      intro: "Del 3 al 8, mezclados.", consejo: "Piensa en la letra de debajo de cada cifra." },
    { t: "Anular: 2 y 9", tipo: "dedos", k: "29", c: 300, tr: 3, rondas: 5, fallos: 5, ppm: 8,
      intro: "El anular izquierdo sube al 2 y el derecho al 9.", consejo: "Mueve el dedo, no toda la mano." },
    { t: "Índice, corazón y anular", tipo: "dedos", k: "23456789", c: 300, tr: 3, rondas: 4, fallos: 5, ppm: 9,
      intro: "Del 2 al 9, dentro de cantidades.", consejo: "Vuelve a la fila guía tras cada cifra." },
    { t: "Meñique: 1 y 0", tipo: "dedos", k: "10", c: 300, tr: 3, rondas: 5, fallos: 5, ppm: 9,
      intro: "El meñique izquierdo sube al 1 y el derecho al 0.", consejo: "Ya tienes los diez números." },
    { t: "Meñique y anular", tipo: "dedos", k: "1290", c: 300, tr: 3, rondas: 4, fallos: 5, ppm: 10,
      intro: "1, 2, 9 y 0: los extremos de la fila.", consejo: "Despacio en las cifras de los extremos." },
    { t: "Toda la fila de números", tipo: "dedos", k: "1234567890", c: 330, tr: 3, rondas: 4, fallos: 5, ppm: 10,
      intro: "Las diez cifras mezcladas con palabras.", consejo: "Un número es una palabra más." },
    { t: "Fechas, horas y cantidades", tipo: "numeros", k: "vida", n: 68, tr: 3, rondas: 3, fallos: 5, ppm: 12,
      intro: "Días, horas, precios y medidas, como los escribirías en un mensaje.", consejo: "Las horas llevan dos puntos: Mayús + punto." },
    { t: "Examen de números", tipo: "mezcla", jefe: true, sinTeclado: true, n: 68, rondas: 1, fallos: 14, ppm: 13,
      intro: "Números, fechas y cantidades sin teclado en pantalla.", consejo: "Cada número, con su dedo." }
  ]},
  { id: 9, t: "Símbolos", d: "Lo que necesitas para correos, cuentas y precios.", ex: {
    breve: "Paréntesis, barra, signos de cálculo, %, @ y €. Casi todos se escriben con Mayús o AltGr.",
      que: "Los símbolos de uso diario: paréntesis, barra, signos de cálculo, por ciento, arroba y euro. Casi todos comparten tecla con un número y se escriben con Mayús o con AltGr.",
      dedos: "Con Mayús, cada símbolo lo pulsa el dedo de su número y el Mayús lo pone la otra mano: ( es Mayús + 8, ) es Mayús + 9, / es Mayús + 7. La arroba y el euro necesitan AltGr (a la derecha del espacio), que se mantiene con el pulgar derecho.",
      teclas: "2567890+- shl shr altgr e", consejos: ["Mantén Mayús o AltGr, pulsa la tecla y suelta.", "En español se deja un espacio antes del %: 20 %.", "Un correo con un error no llega: precisión total."] },
    niveles: [
    { t: "Paréntesis y barra", tipo: "simbolos", k: "()/", n: 60, tr: 3, rondas: 3, fallos: 5, ppm: 9,
      intro: "( es Mayús + 8, ) es Mayús + 9 y / es Mayús + 7, con el Mayús izquierdo.", consejo: "Mismo dedo que el número, con Mayús." },
    { t: "Signos de cálculo", tipo: "simbolos", k: "+-*=", n: 80, tr: 3, rondas: 3, fallos: 4, ppm: 9,
      intro: "+ tiene tecla propia (a la derecha de la P), * es Mayús + la tecla +, = es Mayús + 0 y - es el guion.", consejo: "Deja un espacio a cada lado del signo." },
    { t: "Por ciento y &", tipo: "simbolos", k: "%&", n: 60, tr: 3, rondas: 3, fallos: 4, ppm: 9,
      intro: "% es Mayús derecho + 5 y & es Mayús izquierdo + 6.", consejo: "Un espacio antes del %: 20 %." },
    { t: "Arroba y euro", tipo: "simbolos", k: "@€", n: 60, tr: 3, rondas: 3, fallos: 6, ppm: 9,
      intro: "AltGr + 2 para @ y AltGr + E para €. En Mac: Alt + 2 y Alt + E.",
      introLA: "AltGr + Q para @ y AltGr + E para € (no todos los teclados latinoamericanos lo traen).", consejo: "Mantén AltGr, pulsa la tecla y suelta." },
    { t: "Correos y precios", tipo: "simbolos", k: "todo", n: 68, tr: 3, rondas: 3, fallos: 5, ppm: 11,
      intro: "Direcciones de correo, precios y cuentas, como en la vida real.", consejo: "Precisión total en los correos." },
    { t: "Examen de símbolos", tipo: "mezcla", jefe: true, sinTeclado: true, n: 68, rondas: 1, fallos: 12, ppm: 12,
      intro: "Todos los símbolos sin teclado en pantalla.", consejo: "Aquí lo importante es la precisión." }
  ]},
  { id: 10, t: "Textos y velocidad", d: "Todo junto, sin ayudas y cada vez más rápido.", ex: {
    breve: "Textos completos sin teclado en pantalla. La velocidad mínima sube en cada nivel.",
      que: "La última unidad junta todo lo aprendido en textos completos: frases, párrafos y textos largos. La velocidad mínima sube en cada nivel y el teclado de la pantalla ya no aparece.",
      dedos: "Ningún dedo nuevo. Mantén la posición de la fila guía, la mirada en la pantalla y un ritmo constante: escribir rápido es, sobre todo, no detenerse.",
      teclas: "", consejos: ["Si te equivocas, corrige con calma y continúa.", "Hombros relajados y respiración tranquila.", "Constancia antes que velocidad: la velocidad llega sola."] },
    niveles: [
    { t: "Frases cortas", tipo: "frases", pool: "general", n: 72, tr: 3, rondas: 3, fallos: 5, ppm: 20, sinTeclado: true,
      intro: "Desde aquí, el teclado de la pantalla desaparece del todo.", consejo: "Mirada en la pantalla, dedos en su sitio." },
    { t: "Párrafos de 40 palabras", tipo: "texto", n: 40, rondas: 3, fallos: 6, ppm: 21, sinTeclado: true,
      intro: "Textos completos de 40 palabras.", consejo: "Ritmo constante de principio a fin." },
    { t: "Ritmo: 80 palabras", tipo: "texto", n: 80, rondas: 3, fallos: 10, ppm: 22, sinTeclado: true,
      intro: "El doble de largo. Aquí se entrena la constancia.", consejo: "Si te equivocas, corrige y continúa con calma." },
    { t: "Sprint", tipo: "texto", n: 20, rondas: 3, fallos: 3, ppm: 28, sinTeclado: true,
      intro: "Textos cortos para exigirte más: 28 ppm con solo 3 errores.", consejo: "Corto y rápido, pero limpio." },
    { t: "Resistencia: 120 palabras", tipo: "texto", n: 120, rondas: 2, fallos: 14, ppm: 23, sinTeclado: true,
      intro: "Textos largos para mantener el ritmo durante varios minutos.", consejo: "Hombros relajados y respiración tranquila." },
    { t: "Examen final", tipo: "texto", jefe: true, n: 120, rondas: 1, fallos: 12, ppm: 25, sinTeclado: true,
      intro: "Un texto de 120 palabras a 25 ppm, con 12 errores como máximo. Si lo superas, habrás completado el curso.", consejo: "Has llegado hasta aquí: estás preparado." }
  ]}
];

/* ---------- Material para los ejercicios (todo original) ---------- */
const SILABAS = "la le li lo lu ma me mi mo mu sa se si so su ta te ti to tu ca co cu que qui ga go gu gue gui ra re ri ro ru pa pe pi po pu na ne ni no nu da de di do du ba be bi bo bu fa fe fi fo va ve vi ce ci za zo ja je ji jo ña ño cha che chi cho lla lle llo tra tre tri tro pla ple pre pro bra bre bri cla cre gra gre fla fri ent ant est ist ado ido ando endo ar er ir or en an on es as os".split(" ");

const FRECUENTES = ("de la que el en y a los se del las un por con no una su para es al lo como pero sus le ya o fue este ha si porque esta son entre cuando muy sin sobre ser tiene hasta hay donde han quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos esto antes algunos unos yo otro otras otra tanto esa estos mucho quienes nada muchos cual sea poco ella estar estas algunas algo nosotros mi tu te ti nuestro vez casa bien tiempo mundo vida cosa ahora parte gente tres puede hace hacer decir siempre mismo cada dos nuevo grande luego bajo menos casi nunca mientras tan cual ver dar saber querer llegar pasar deber poner seguir quedar hablar llevar dejar tener").split(" ");

const LARGAS = "importante diferente problema gobierno historia momento trabajo sociedad personas desarrollo programa ejemplo mientras siguiente entonces nosotros cualquier realmente necesario pregunta respuesta escritorio ordenador teclado pantalla velocidad practicar aprender escribir comunicar organizar calendario biblioteca estudiante profesora compañero cumpleaños mantequilla chocolate primavera septiembre noviembre diciembre carretera aeropuerto ferrocarril montaña naranjas bicicleta ventanilla perfectamente semanalmente tranquilamente rompecabezas supermercado cuadernos".split(" ");

const PARES = ["de la", "en el", "que se", "a la", "de los", "en la", "por el", "con el", "para que", "lo que", "es un", "no es", "se puede", "hay que", "todo el", "de las", "a los", "por la", "con la", "en los", "sobre el", "entre los", "uno de", "una vez", "sin embargo", "por eso", "al final", "de nuevo", "otra vez", "cada vez", "por favor", "hasta luego", "de vez en cuando", "a veces", "lo antes posible", "poco a poco", "de momento", "por la tarde", "en casa", "con calma"];

const NOMBRES = "Ana Sara Diego Felipe Gema Rosa Teresa Carlos Jorge Bea Eva Zoe Raquel Alberto Elena Sergio David Fernando Carmen Alba Daniel Rafa Juan Luis Pablo Hugo Lola Marta Nuria Irene Olga Pilar Manuel Mario Lucas Laura Julia Yolanda Nico Pedro Lorena Miguel Paula Ignacio Gonzalo Silvia".split(" ");
const LUGARES = "Barcelona Valencia Sevilla Granada Toledo Zaragoza Bilbao Vigo Santander Teruel Alicante Madrid Murcia Oviedo Pamplona Lugo Huelva Mallorca Ibiza Logroño Palencia Soria Burgos Segovia Navarra Cuenca".split(" ");

const FRASES_MAYUS = [
  "Marta vive en Toledo con su hermana Rosa.", "Los lunes Pedro juega al tenis con Luis.", "Ana y Diego se conocieron en Bilbao.",
  "Hoy Sergio cocina para toda la familia.", "Lucas quiere visitar Granada en primavera.", "El tren para Zaragoza sale muy pronto.",
  "Nuria lee un libro nuevo cada semana.", "Mi prima Elena trabaja en un hospital de Vigo.", "Carlos tiene un perro que se llama Toby.",
  "Este verano iremos a Mallorca con Pablo.", "Irene pinta cuadros de colores muy vivos.", "Laura y Hugo estudian juntos por la tarde.",
  "Mi abuelo es de un pueblo de Soria.", "Paula saca a pasear al perro cada noche.", "El domingo Raquel corre por el parque."
];

const TILDES = "más está están allá mamá papá sofá jamás quizás además sábado árbol fácil lápiz cárcel también después inglés francés café qué él bebé bebés pie según día país aquí allí así río tío mío frío oír reír maíz canción corazón camión avión salón jamón razón lección adiós sólido teléfono pájaro música último público número tú útil común algún ningún menú".split(" ");
const DIERESIS = "pingüino pingüinos cigüeña cigüeñas vergüenza bilingüe lingüística antigüedad agüita paragüero desagüe argüir".split(" ");
const TILDES_FREC = "más también está están qué cómo dónde cuándo así aquí allí después además según sí él tú mí día días país será había todavía próximo último rápido fácil difícil página teléfono número música".split(" ");

const FRASES_TILDE = [
  "El sábado pasado fuimos al río con mis tíos.", "Mi canción favorita suena en la radio todos los días.", "Después de comer, Inés tomó un café con leche.",
  "Ya sé cuándo llega el próximo autobús.", "El avión salió tarde por culpa de la niebla.", "Este verano aprenderé a nadar en el mar.",
  "La lección de hoy es más fácil que la de ayer.", "Aquí se está muy bien a la sombra de un árbol.", "Mi teléfono no tiene batería desde esta mañana.",
  "El pájaro cantó toda la mañana en el jardín.", "Raúl dejó el jamón y el pan encima de la mesa.", "Todavía no sé qué regalarle a mi hermana.",
  "La música alta no me deja dormir por la noche.", "Según el mapa, el pueblo está a dos kilómetros.", "Tomás compró un sofá nuevo para el salón."
];

const SIGNOS = {
  ".,": ["Ana, Luis y Marta llegaron tarde.", "Compré pan, leche, huevos y fruta.", "Si llueve, nos quedamos en casa.", "Primero leemos, después escribimos.",
    "Mi hermano, que vive en Cádiz, viene mañana.", "Por la mañana estudio. Por la tarde trabajo.", "Era tarde, hacía frío y no había nadie.",
    "Abre la ventana, por favor.", "El examen fue largo, pero salió bien.", "Lunes, martes y jueves tengo clase de inglés."],
  ";:": ["Tengo tres tareas: comprar pan, regar las plantas y llamar a Rosa.", "Llovía mucho; aun así, salimos a correr.", "Apunta esto: el lunes a las nueve.",
    "Unos querían playa; otros, montaña.", "La lista era corta: leche, huevos y fruta.", "Estaba cansado; se fue a dormir pronto.",
    "Recuerda lo importante: mirar la pantalla y no el teclado.", "El plan es sencillo: salir pronto y volver de día.", "Ganamos el partido; el equipo jugó muy bien.",
    "Solo hay dos reglas: puntualidad y respeto."],
  "¿?": ["¿Dónde has dejado las llaves?", "¿Vienes a cenar esta noche?", "¿Cuántos años tiene tu hermano?", "¿Qué te apetece hacer el sábado?",
    "¿Has visto mi libreta azul?", "¿A qué hora sale el autobús?", "¿Por qué no probamos otra vez?", "¿Te ayudo con las bolsas?",
    "¿Quién ha dejado la puerta abierta?", "¿Cómo se escribe tu apellido?"],
  "¡!": ["¡Qué buena idea!", "¡Por fin es viernes!", "¡Cuidado con el escalón!", "¡Hoy he batido mi récord!", "¡Feliz cumpleaños, Lucía!",
    "¡Vamos, que llegamos tarde!", "¡Qué frío hace esta mañana!", "¡Lo has conseguido!", "¡Menudo partido hemos visto!", "¡Enhorabuena por el nuevo trabajo!"],
  "\"": ["Mi abuela siempre dice: \"Despacio y con buena letra\".", "El cartel ponía \"cerrado por vacaciones\".", "Me contestó con un \"vale\" muy seco.",
    "La palabra \"teclado\" tiene siete letras.", "En la puerta había una nota: \"Vuelvo en cinco minutos\".", "Le llaman \"el rápido\" porque nunca llega tarde.",
    "El profesor escribió \"muy bien\" en mi examen.", "La película se titula \"Un verano en el norte\"."]
};
SIGNOS.todo = [].concat(SIGNOS[".,"], SIGNOS[";:"], SIGNOS["¿?"], SIGNOS["¡!"], SIGNOS["\""]);

const MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
const CANTIDADES = ["Compré {n} huevos y {n} litros de leche.", "El tren tarda {n} minutos en llegar.", "Hay {n} alumnos en la clase de música.",
  "La entrada cuesta {n} euros por persona.", "Hemos andado {n} kilómetros esta mañana.", "Mi abuela cumple {n} años en {mes}.",
  "El piso tiene {n} metros y {n} ventanas.", "Necesito {n} gramos de harina para el bizcocho.", "El equipo ganó por {n} a {n}.",
  "Vivo en el número {n} de la calle Mayor.", "La película dura {n} minutos.", "En la caja caben {n} libros."];

const SIMBOLOS = {
  "()/": ["(hola)", "(ver nota)", "y/o", "1/2", "3/4", "(página {n})", "km/h", "(sí)", "(no)", "{n}/{n}", "(opcional)", "día/mes/año", "(gratis)", "sí/no"],
  "+-*=": ["2 + 2 = 4", "{n} + {n}", "{n} - {n}", "3 * 5 = 15", "10 - 4 = 6", "{n} * 2", "a = b", "x + y = 10", "{n} = {n}", "7 * 7 = 49", "100 - 1 = 99"],
  "%&": ["{n} %", "50 %", "Pérez & Hijos", "100 %", "rock & roll", "{n} % de descuento", "Ruiz & Gómez", "un {n} %", "I+D & ventas"],
  "@€": ["ana@correo.es", "{n} €", "hola@typewrighting.com", "@typewrighting", "luis@empresa.es", "{n},50 €", "info@tienda.es", "1 €", "@{nombre}", "marta@clase.es", "{n} € al mes"],
  todo: ["Escríbeme a {nombre}@correo.es (mejor por la tarde).", "El menú cuesta {n},90 € y la bebida va aparte.", "Descuento del {n} % en todo: 40 € = 32 €.",
    "Precio final: ({n} + 2) * 3 euros.", "Contacto: info@tienda.es / 900 {n} {n}.", "Hoy hay un 2x1 en zumos: 3,50 €.", "La nota fue 7/10 (notable).",
    "Envía el archivo a {nombre}@empresa.es antes del día {n}."]
};

const FRASES_EXTRA = [
  "Cada mañana riego las plantas antes de desayunar.", "El autobús de la línea cinco pasa cada diez minutos.", "Nos sentamos en la terraza a ver la puesta de sol.",
  "Mi vecina toca el piano todas las tardes.", "Antes de dormir, preparo la ropa del día siguiente.", "El mercado del barrio abre los martes y los sábados.",
  "Aprender a escribir sin mirar es como aprender a montar en bici.", "La tormenta llegó de repente y nos pilló sin paraguas.",
  "Hemos pintado la habitación de un color verde muy suave.", "El museo es gratis el primer domingo de cada mes."
];

/* Banco de palabras comunes para los niveles por dedos: cada ronda usa solo
   las que se pueden escribir con las teclas aprendidas hasta ese momento. */
const BANCO = ("a al ala alas da das dad la las lada sal sala salas falda faldas hada hadas gala galas ja jaja saga sagas haga hagas ah ajá " +
"tu tus ya hay ruta rutas rata ratas sur salud dura duras dudar ayuda ayudar ayudas tarta tartas tardar gusta gustas gustar jugar hasta talla " +
"falta faltar faltas saltar salta saludar usar usas jaula jaulas lujar arar raya rayas fruta frutas halla hallar sartas tuya tuyas suya suyas " +
"daga dagas trata tratar atar alta altas taza tara ruda rudas yuga trae tras jarra jarras guarda guardar lata latas tasa tasas hartar " +
"de el la le les lee leer se si sí te ti el él este esta estas estos ese esa eso esos esas fe fiel feliz dije dijo hija hijo hilo idea ideas " +
"fila filas dile dale sigue seguir sed sede seda sea sean fea feas tela telas tiene tienen tierra tarde tardes tiempo tiempos tirar tiro tira " +
"otro otra otros otras todo toda todos todas tres treinta tren trenes trigo tigre tigres torre torres taller tallo " +
"yo ayer hoy muy suyo tuyo yate yeso rayo joya joyas hoyo leyes reyes rey ley soy estoy voy doy hay " +
"oso osos ola olas olor ojo ojos hola hora horas hoja hojas lago lagos loro loros lodo foto fotos rosa rosas risa risas ruido rueda ruedas regla reglas real reloj " +
"ropa pato patos perro perros pera peras pie pies piel pelo pelota pala papel papeles puerta puertas paso pasos pared poco pocos pido pues puedo pero por para " +
"que quiero quiere quiso queso quesos quedar quedo quieto quita quitar aquí equipo equipos parque parques poquito pequeño " +
"tipo tipos topo pita pila pilas piso pisos pide pedir pesa pesar peso pesos pista pistas pausa pausas pasta postre postres puré piedra piedras " +
"isla islas idea dueño dueña duelo deseo deseos dedo dedos diez dios día días dar dos desde dejar deja dejas dulce duro dura " +
"agua aire alto alta altos alegre alegría alguien algo allí así ahora ahí arriba atrás azul árbol amigo amiga amigos amigas año años " +
"kiwi wifi web " +
"mar mesa mesas mano manos madre madres mujer mundo mucho mucha muchos mismo misma más mal miel mío mía mes meses mente mitad momento " +
"vida vivo viva ver vez veces vaso vasos vale viaje viajes viejo vieja verde verdes vuelo voz valor valle vela velas vino vino ventana ventanas verano " +
"casa casas cosa cosas coche coches cama camas campo cielo cine carta cartas cada cerca como cuando cuatro coco cara caras calle calles calor comer correr " +
"cantar canto cuento cuentos cena cenar cine ciudad clase clases claro clara color colores cocina comida cuerpo cuello cuchara " +
"no nos nada noche noches nunca nuevo nueva nuevos niño niña niños nieve nube nubes nariz nombre nombres nadar nota notas nido norte nueve " +
"buen bueno buena buenos bien boca bota botas beso besos bajo baja barco barcos libro libros libre banco bancos baño bebé bolsa bolso bosque brazo " +
"luz paz pez feliz lápiz zapato zapatos zona zorro azul taza tazas mozo pozo raza vez veces cruz arroz lazo plaza plazas pizarra " +
"examen éxito texto textos taxi sexto exacto extra " +
"abrir amar andar aprender bailar beber buscar caer cambiar comprar conocer contar creer dormir empezar encontrar entrar escribir esperar " +
"estudiar explicar ganar gritar hablar hacer ir jugar leer llamar llegar llevar llorar mandar mirar mover nacer oír olvidar pagar parar pasar " +
"pedir pensar perder poder poner preguntar querer recordar reír saber salir seguir sentir ser subir tener terminar tocar tomar trabajar traer " +
"usar vender venir ver viajar vivir volar volver " +
"dime dame toma mira oye ven sal pon haz ten di ve " +
"lunes martes jueves viernes sábado domingo enero febrero marzo abril mayo junio julio agosto octubre noviembre diciembre " +
"uno dos tres cuatro cinco seis siete ocho nueve diez once doce cien mil " +
"rojo roja negro negra blanco blanca gris rosa morado amarillo naranja " +
"grande grandes pequeño pequeña largo larga corto corta ancho alto bajo nuevo viejo joven fuerte débil rápido lento lenta fácil difícil " +
"bonito bonita feo fea limpio sucio lleno vacío caliente frío fresco seco mojado dulce salado " +
"padre padres hermano hermana abuelo abuela tío tía primo prima hijo hija vecino vecina profesor profesora alumno alumna médico " +
"perro gato gatos pájaro pez caballo vaca oveja cerdo burro conejo ratón pollo pato abeja mosca araña rana tortuga oso lobo zorro " +
"pan leche queso huevo huevos carne pescado fruta manzana pera plátano uva uvas naranja limón tomate patata cebolla ajo sal azúcar aceite sopa arroz " +
"mesa silla sofá cama puerta ventana pared suelo techo cocina baño salón jardín escalera llave llaves reloj lámpara espejo " +
"escuela colegio clase libro libreta lápiz goma regla mochila papel pizarra examen nota tarea deberes recreo " +
"sol luna estrella cielo nube lluvia viento nieve río mar playa monte montaña isla lago bosque campo flor flores hoja árbol piedra arena " +
"teclado pantalla ratón tecla teclas letra letras palabra palabras frase frases dedo dedos mano manos fila filas ritmo práctica " +
"trabajo trabajos persona personas gente grupo parte lugar forma caso punto puntos vida mundo país pueblo ciudad calle camino " +
"pregunta respuesta problema idea historia música película juego juegos partido equipo deporte fútbol tenis carrera premio " +
"siempre nunca también tampoco quizá luego después antes pronto tarde temprano mientras entonces además todavía casi solo " +
"sobre entre hacia hasta desde contra según sin con por para durante tras bajo ante " +
"aquel aquella algún alguna ningún ninguna cual cuál quien quién donde dónde cuanto cuánto mismo otro cada todo poco mucho bastante demasiado " +
"oro plata hierro madera cristal tela lana seda algodón papel cartón " +
"fiesta regalo regalos tarta globo música baile cumpleaños vacaciones viaje maleta billete hotel avión barco tren autobús coche moto bici " +
"hospital farmacia tienda mercado museo parque biblioteca oficina banco iglesia teatro cine estación aeropuerto " +
"salida llegada entrada puerta piso planta edificio torre puente plaza esquina semáforo " +
"despacio deprisa juntos juntas lejos cerca dentro fuera encima debajo delante detrás " +
"suerte fuerza calma prisa miedo sueño hambre sed frío calor ganas razón culpa " +
"sueldo precio cuenta euros dinero tarjeta compra venta oferta descuento " +
"listo lista tranquilo tranquila contento contenta cansado cansada enfadado ocupado preparado " +
"detalle detalles orden ordenador correo mensaje mensajes llamada noticia noticias revista periódico radio").split(" ").filter(Boolean);
