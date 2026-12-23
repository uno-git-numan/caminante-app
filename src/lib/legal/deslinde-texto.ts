// EL TEXTO QUE SE FIRMA — puro, sin servidor (D35 de legal, 22 dic 2026).
//
// El hallazgo: cada registro firmado guardaba la experiencia, la fecha y una
// «versión» igual en todos, pero NO el texto del deslinde ni su huella. Para
// saber qué firmó alguien había que mirar el deslinde guardado HOY en la
// experiencia, que pudo cambiar después. Un consentimiento electrónico vale si
// es «atribuible y accesible para su ulterior consulta» (CCF 1834 bis).
//
// Aquí vive el ARMADOR ÚNICO: el mismo objeto dibuja el documento
// (`/caminante/deslinde/[slug]`), se serializa, se hashea y se guarda con la
// firma. Si el documento y lo guardado salieran de dos lugares, un día dirían
// cosas distintas y la prueba sería del que nadie leyó.
//
// Reglas de legal (bitácora, 22 dic noche 3):
//   · la huella que vale es la que calcula el SERVIDOR sobre el texto que
//     guarda; la de la pantalla sólo sirve para comparar;
//   · el texto incluye la frase de aceptación de la casilla y NO lleva datos
//     del participante: un mismo texto sirve a todos los que lo firmaron.

import { leerClausulas } from "@/lib/legal/clausulas";
import { buildDeslinde, ENTIDAD, renglonesDeQuienOrganiza, type QuienOrganiza } from "@/lib/legal/deslinde-doc";
import type { Experience } from "@/lib/experiences/types";
import { FRASE_ACEPTACION, FRASE_FIRMA } from "@/lib/legal/deslinde-frases";
import { huellaRegistrada } from "@/lib/legal/documentos-enlazados";

export { FRASE_ACEPTACION, FRASE_FIRMA, MARCA_OPCIONAL, MENSAJE_TEXTO_CAMBIO } from "@/lib/legal/deslinde-frases";

export const DECLARACIONES = {
  titulo: "Declaraciones y compromisos del participante",
  intro: "Al aceptar esta carta, el participante declara bajo protesta de decir verdad y se compromete a lo siguiente:",
} as const;

export type TextoDeslinde = {
  /** Versión de ESTA forma de guardar, no del deslinde. */
  v: 1;
  titulo: string;
  experiencia: string;
  ubicacion: string;
  /** La «versión del documento» que la experiencia declara. */
  version: string;
  /** La caja de datos: quién organiza, domicilio, contacto. */
  encabezado: { etiqueta: string; texto: string }[];
  declaraciones: { titulo: string; intro: string; clausulas: { texto: string; opcional: boolean }[] };
  secciones: { titulo: string; paras: string[] }[];
  pie: string;
  /**
   * Si la experiencia enlaza un documento fijo en vez del generado: su
   * dirección y la huella sha-256 del archivo. Entonces el documento completo
   * que se enseñó FUE ESE ARCHIVO: `encabezado` y `secciones` van vacíos y
   * `pie` en blanco, porque la persona no vio el marco generado (legal, D35).
   */
  documento: { url: string; huella: string } | null;
  aceptacion: { casilla: string; firma: string };
};

/** La dirección del documento fijo que la experiencia enlaza, si no usa el generado. */
export function documentoEnlazado(exp: Experience | null | undefined): string | null {
  const u = exp?.registration?.waiverDocUrl?.trim() || "";
  // El documento generado vive en nuestra propia dirección y no es «enlazado».
  return u && !u.startsWith("/caminante/deslinde/") ? u : null;
}

/**
 * ¿La experiencia enlaza un documento que no está registrado? Con uno así no
 * se puede firmar: no habría de qué guardar la huella (condición 3 de legal).
 */
export function documentoSinRegistro(exp: Experience | null | undefined): boolean {
  const u = documentoEnlazado(exp);
  return !!u && !huellaRegistrada(u);
}

/**
 * El texto completo de una experiencia, o null si no hay deslinde que firmar
 * (registro apagado o sin cláusulas) o si enlaza un documento sin registrar
 * (`documentoSinRegistro`, que quien firma comprueba aparte).
 *
 * ⚠️ El ORDEN de las llaves es parte de la huella: se serializa tal cual sale
 * de aquí. Agregar un campo es una forma nueva (`v: 2`), no un retoque.
 */
export function textoDelDeslinde(exp: Experience | null | undefined, quien: QuienOrganiza): TextoDeslinde | null {
  const doc = buildDeslinde(exp);
  if (!doc || !exp) return null;
  const clausulas = leerClausulas(exp.registration?.waiverClauses);
  const enlazado = documentoEnlazado(exp);
  const huellaDelArchivo = enlazado ? huellaRegistrada(enlazado) : null;
  if (enlazado && !huellaDelArchivo) return null;
  const documento = enlazado && huellaDelArchivo ? { url: enlazado, huella: huellaDelArchivo } : null;
  const r = renglonesDeQuienOrganiza(quien);

  const encabezado: TextoDeslinde["encabezado"] = [];
  if (doc.marco === 2) {
    // El marco corregido (D28): el encabezado nombra a quien de verdad vende.
    encabezado.push({ etiqueta: "Organiza", texto: r.organiza });
    if (r.operaEnCampo) encabezado.push({ etiqueta: "Opera en campo", texto: r.operaEnCampo });
    if (doc.ubicacion) encabezado.push({ etiqueta: "Ubicación", texto: doc.ubicacion });
    encabezado.push(
      quien.tipo === "operadora"
        ? { etiqueta: "Plataforma", texto: `Caminante, de ${ENTIDAD.razonSocial} · RFC ${ENTIDAD.rfc} · ${ENTIDAD.domicilio}` }
        : { etiqueta: "RFC · Domicilio", texto: `${ENTIDAD.rfc} · ${ENTIDAD.domicilio}` },
    );
  } else {
    encabezado.push({ etiqueta: "Organiza", texto: `${ENTIDAD.razonSocial}, operando bajo la marca ${ENTIDAD.marca} (en adelante “el Organizador”).` });
    if (doc.ubicacion) encabezado.push({ etiqueta: "Ubicación", texto: doc.ubicacion });
    encabezado.push({ etiqueta: "RFC · Domicilio · RNT", texto: `${ENTIDAD.rfc} · ${ENTIDAD.domicilio} · RNT: ${ENTIDAD.rnt}` });
  }
  encabezado.push({ etiqueta: "Contacto", texto: `${ENTIDAD.contacto} · WhatsApp ${ENTIDAD.whatsapp}` });
  encabezado.push({ etiqueta: "Versión del documento", texto: doc.version });

  return {
    v: 1,
    titulo: doc.titulo,
    experiencia: doc.experiencia,
    ubicacion: doc.ubicacion,
    version: doc.version,
    encabezado: documento ? [] : encabezado,
    declaraciones: {
      titulo: DECLARACIONES.titulo,
      intro: DECLARACIONES.intro,
      clausulas: clausulas.map((c) => ({ texto: c.texto, opcional: !c.obligatoria })),
    },
    secciones: documento ? [] : doc.secciones.map((s) => ({ titulo: s.titulo, paras: [...s.paras] })),
    pie: documento ? "" : `Caminante · Nature + Movement by Numan · ${ENTIDAD.contacto} · Documento legal — ${ENTIDAD.razonSocial}`,
    documento,
    aceptacion: { casilla: FRASE_ACEPTACION, firma: FRASE_FIRMA },
  };
}

/** La cadena exacta que se guarda y se hashea. */
export const serializarTexto = (t: TextoDeslinde): string => JSON.stringify(t);

const esCadena = (x: unknown): x is string => typeof x === "string";

/** Lee un texto guardado. Null si no tiene la forma: mejor «no se puede leer» que dibujar a medias. */
export function leerTextoGuardado(crudo: string | null | undefined): TextoDeslinde | null {
  if (!crudo) return null;
  let t: unknown;
  try {
    t = JSON.parse(crudo);
  } catch {
    return null;
  }
  const o = t as Partial<TextoDeslinde> | null;
  if (!o || o.v !== 1) return null;
  if (!esCadena(o.titulo) || !esCadena(o.experiencia) || !esCadena(o.ubicacion) || !esCadena(o.version) || !esCadena(o.pie)) return null;
  if (!Array.isArray(o.encabezado) || !o.encabezado.every((e) => e && esCadena(e.etiqueta) && esCadena(e.texto))) return null;
  const d = o.declaraciones;
  if (!d || !esCadena(d.titulo) || !esCadena(d.intro) || !Array.isArray(d.clausulas)) return null;
  if (!d.clausulas.every((c) => c && esCadena(c.texto) && typeof c.opcional === "boolean")) return null;
  if (!Array.isArray(o.secciones) || !o.secciones.every((s) => s && esCadena(s.titulo) && Array.isArray(s.paras) && s.paras.every(esCadena))) return null;
  if (!o.aceptacion || !esCadena(o.aceptacion.casilla) || !esCadena(o.aceptacion.firma)) return null;
  if (o.documento !== null && !(o.documento && esCadena(o.documento.url) && esCadena(o.documento.huella) && ES_HUELLA.test(o.documento.huella))) return null;
  return o as TextoDeslinde;
}

/** Una huella sha-256 en hexadecimal, y nada más (viaja en la URL). */
export const ES_HUELLA = /^[0-9a-f]{64}$/;
export const limpiarHuella = (h: unknown): string | null => (typeof h === "string" && ES_HUELLA.test(h) ? h : null);

/**
 * A dónde lleva «Ver documento» de una firma. Si esa firma guardó su texto, o
 * su experiencia tiene constancia, la liga es la del REGISTRO: la página
 * enseña su texto, cuándo se firmó y lo que la persona eligió, y sólo a ella
 * (o a la casa). Si no hay ninguna de las dos, lo que había.
 */
export function ligaDeFirma(i: { slug: string | null; registroId: string; huella: string | null; constancia: string | null; guardada: string | null }): string | null {
  if (i.slug && (i.huella || i.constancia)) return `/caminante/deslinde/${i.slug}?firma=${i.registroId}`;
  return i.guardada;
}

export const ES_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
