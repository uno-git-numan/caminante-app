// LAS FRASES CON LAS QUE SE ACEPTA EL DESLINDE — solas, sin dependencias.
//
// Las leen las dos pantallas de registro (cliente) y el armador del texto que
// se firma (`deslinde-texto.ts`): lo que la persona marca y lo que se guarda
// con su firma son la misma cadena (D35 de legal). Viven aparte para que la
// pantalla no cargue el armador entero.

/** La casilla que la persona marca. */
export const FRASE_ACEPTACION =
  "He leído y acepto íntegramente la Carta de Responsabilidad Compartida y Deslinde de Responsabilidad.";
/** Lo que se le dice junto a su firma. La fecha va antes y no es parte del texto. */
export const FRASE_FIRMA = "Tu nombre tecleado junto con la fecha constituye tu aceptación electrónica del documento.";
/** Texto de legal: el deslinde cambió entre que se enseñó y que se firmó. */
export const MENSAJE_TEXTO_CAMBIO = "El texto cambió mientras lo leías. Ésta es la versión vigente: léela y firma de nuevo.";
