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

/** La marca de una cláusula que la persona elige. La dicen igual la pantalla y el documento (legal, D35). */
export const MARCA_OPCIONAL = "— opcional, tú eliges";

// LO QUE LEE LA PERSONA AL ABRIR EL TEXTO DE SU FIRMA (textos de legal, D35,
// 22 dic noche 6). No se retocan aquí: se corrigen en su decisión y se copian.
export const NOTA_FIRMADO = {
  titulo: "Texto que firmaste",
  linea: (fechaDeLaFirma: string, huella: string) =>
    `Lo firmaste el ${fechaDeLaFirma}. Este texto se guardó con tu firma y no cambia. Huella: ${huella}`,
} as const;

export const NOTA_CONSTANCIA = {
  titulo: (fechaDeLaConstancia: string) => `Texto vigente al ${fechaDeLaConstancia}`,
  linea:
    "Tu firma es anterior a esa fecha, cuando todavía no se guardaba el texto de cada firma. Éste es el deslinde que la experiencia tenía ese día; puede no ser idéntico al que firmaste.",
} as const;

export const TITULO_ACEPTACION = "Aceptación";
/** Rótulo del archivo enlazado en el texto de una firma (palabras de legal: «el documento completo que se enseñó fue el PDF»). */
export const DOCUMENTO_COMPLETO = "Documento completo que se enseñó";

/**
 * Lo que cada quien eligió en lo opcional. No va en el texto compartido (ése
 * sirve a todos): lo enseña la nota de SU registro.
 */
export function eleccionesDe(r: { imagen: boolean; informacion: boolean }): string[] {
  const dijo = (si: boolean) => (si ? "aceptaste" : "no aceptaste");
  return [`Uso de imagen: ${dijo(r.imagen)}`, `Recibir información: ${dijo(r.informacion)}`];
}
