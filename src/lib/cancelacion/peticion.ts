// EL CAMBIO DE FECHA QUE PIDE QUIEN RESERVÓ (D33 §12 de legal, 30 dic 2026). Puro.
//
// Reglas y textos: `design/legal/CAMBIO-DE-FECHA-2026-12-22.md`, §12. Los
// textos se transcriben letra por letra y una prueba los compara con ese
// archivo. Lo que toca la base y manda correo vive en `peticion-servidor.ts`.
//
// La diferencia con las otras tres causas: AQUÍ SE PREGUNTA ANTES. La fecha no
// se mueve al registrar la petición; cada reserva pagada responde, y la casa
// confirma con las respuestas a la vista. La petición de una persona no vale
// por las demás: el anfitrión decide por su reserva, no por las otras.

import { bonificacionDe } from "./politica";
import { BOTON_VOY, CAUSAS_CAMBIO, diaConAnio } from "./cambio-fecha";

export const CAUSA_PETICION = "peticion-cliente" as const;
/** Como se llama esta causa en pantalla (el nombre es de legal, §12). */
export const CAUSA_PETICION_ROTULO = CAUSAS_CAMBIO[CAUSA_PETICION];

export type RespuestaPeticion = "acepta" | "no-puedo";
export const esRespuestaPeticion = (x: unknown): x is RespuestaPeticion => x === "acepta" || x === "no-puedo";

/** La petición es por escrito: de palabra no se registra (§12.3). */
export const CANALES_PETICION = { whatsapp: "WhatsApp", correo: "Correo", otro: "Otro medio escrito" } as const;
export type CanalPeticion = keyof typeof CANALES_PETICION;
export const esCanalPeticion = (x: unknown): x is CanalPeticion => typeof x === "string" && x in CANALES_PETICION;

// ── {quien_pidio} ───────────────────────────────────────────────────────────

/**
 * Cómo se nombra a quien lo pidió (§12.7). En salida pública, sin nombre.
 * `anfitrion` = el nombre del anfitrión SÓLO si fue él quien lo pidió.
 */
export function quienPidio(i: { privada: boolean; anfitrion: string | null }): string {
  if (!i.privada) return "Una persona que reservó esta salida";
  return i.anfitrion ? `**${i.anfitrion}**, quien organiza tu grupo,` : "Una persona de tu grupo";
}

// ── El aviso ────────────────────────────────────────────────────────────────

export type DatosDeLaPeticion = {
  experiencia: string;
  /** Ya en palabras: «22 y 23 de enero de 2027». */
  fechaAnterior: string;
  fechaNueva: string;
  /** «8 de enero de 2027» */
  fechaLimite: string;
  /** Ya resuelto con `quienPidio`. */
  quienPidio: string;
  privada: boolean;
};

export const ASUNTO_PETICION = (experiencia: string) => `${experiencia}: nos pidieron cambiar la fecha de tu salida`;
export const ASUNTO_PETICION_RECORDATORIO = (experiencia: string) => `${experiencia}: nos falta tu respuesta sobre el cambio de fecha`;
export const BOTON_NO_PUEDO = "No puedo en esa fecha";
export { BOTON_VOY };

const SI_ALGUIEN_NO_PUEDE_PRIVADA =
  "tu grupo decide con nosotros si la fecha se queda como estaba o si cambia. Si cambia y tú no puedes ir, te devolvemos el **100 %** de lo que pagaste, a la misma forma de pago que usaste.";
const SI_ALGUIEN_NO_PUEDE_PUBLICA = "la fecha se queda como estaba.";
export const siAlguienNoPuede = (privada: boolean): string => (privada ? SI_ALGUIEN_NO_PUEDE_PRIVADA : SI_ALGUIEN_NO_PUEDE_PUBLICA);

/**
 * Los renglones del aviso, en orden, con `**negritas**`. `antes` va arriba de
 * los botones y `opciones` abajo. El saludo lo pone quien lo manda.
 */
export function renglonesDeLaPeticion(d: DatosDeLaPeticion): { antes: string[]; cierre: string; opciones: string[]; despues: string } {
  return {
    antes: [
      `${d.quienPidio} nos pidió cambiar la fecha de la salida de **${d.experiencia}** que reservaste para el ${d.fechaAnterior}. La fecha que propone es el **${d.fechaNueva}**. Lo demás no cambia: el lugar, el recorrido, lo que incluye y el precio son los mismos.`,
      `**Todavía no cambia nada.** Tu reserva sigue en el ${d.fechaAnterior} hasta que te confirmemos el cambio por escrito. Para hacerlo necesitamos la respuesta de cada persona que pagó.`,
    ],
    cierre: `Dinos si puedes a más tardar el **${d.fechaLimite}**:`,
    opciones: [
      `**Si todas las personas pueden,** la salida se mueve al ${d.fechaNueva} y te avisamos. No pagas nada más.`,
      `**Si alguien no puede,** ${siAlguienNoPuede(d.privada)}`,
    ],
    despues: "También puedes contestar este correo.",
  };
}

/** El aviso en texto plano y sin negritas: lo que se guarda y lo que se huella. El saludo lleva `{nombre}` sin sustituir. */
export function textoDeLaPeticion(d: DatosDeLaPeticion): string {
  const r = renglonesDeLaPeticion(d);
  const plano = (s: string) => s.replace(/\*\*/g, "");
  return [
    ASUNTO_PETICION(d.experiencia),
    "Hola, {nombre}:",
    ...r.antes.map(plano),
    plano(r.cierre),
    `[${BOTON_VOY}] · [${BOTON_NO_PUEDO}]`,
    ...r.opciones.map((o) => `- ${plano(o)}`),
    r.despues,
  ].join("\n\n");
}

// ── Las dos pantallas ───────────────────────────────────────────────────────

type Fechas = { experiencia: string; fechaAnterior: string; fechaNueva: string };

export const TITULO_VOY = BOTON_VOY;
export const textoDeVoy = (d: Fechas): string =>
  `Estoy de acuerdo en cambiar mi salida de **${d.experiencia}** del ${d.fechaAnterior} al **${d.fechaNueva}**. El cambio vale cuando me lo confirmen por escrito. Lo que declaré en mi registro sigue siendo cierto; si algo cambia, lo actualizo antes de la salida.`;
/** Sólo si la reserva aceptó la política de cancelación al pagar. */
export const PLAZOS_SI_CAMBIA = "Si la fecha cambia, los plazos para cancelar se cuentan hacia la nueva fecha.";

export const TITULO_NO_PUEDO = BOTON_NO_PUEDO;
export const textoDeNoPuedo = (d: Fechas & { privada: boolean }): string =>
  d.privada
    ? `No puedo ir a **${d.experiencia}** el ${d.fechaNueva}. Si mi grupo cambia a esa fecha, salgo del grupo y recibo la devolución del **100 %** de lo que pagué, a la misma forma de pago que usé. Si la fecha se queda en el ${d.fechaAnterior}, mi reserva sigue igual.`
    : `No puedo ir a **${d.experiencia}** el ${d.fechaNueva}. Mi reserva sigue en el ${d.fechaAnterior}.`;

// ── Después de responder ────────────────────────────────────────────────────

export const RECIBIMOS_PUEDES = (fechaAnterior: string) =>
  `**Recibimos tu respuesta: puedes en la nueva fecha.** Tu reserva sigue en el ${fechaAnterior} hasta que te confirmemos el cambio.`;
/** Bajo «Recibimos tu respuesta: puedes…», mientras la petición siga abierta (§12.8 d). El botón lleva a la pantalla «No puedo en esa fecha». */
export const SI_YA_NO_PUEDES = "Si ya no puedes, dínoslo antes de que te confirmemos el cambio:";
export const BOTON_YA_NO_PUEDO = "Ya no puedo en esa fecha";
export const RECIBIMOS_NO_PUEDES = (fechaAnterior: string) =>
  `**Recibimos tu respuesta: no puedes en esa fecha.** Tu reserva sigue en el ${fechaAnterior}. Te avisamos qué se decide.`;
export function despuesDeResponder(respuesta: RespuestaPeticion, fechaAnterior: string): { titulo: string; texto: string } {
  const [, titulo, texto] = (respuesta === "acepta" ? RECIBIMOS_PUEDES(fechaAnterior) : RECIBIMOS_NO_PUEDES(fechaAnterior)).match(/^\*\*(.+?)\*\* (.+)$/) as RegExpMatchArray;
  return { titulo: titulo.replace(/\.$/, ""), texto };
}

// ── Los correos de resultado ────────────────────────────────────────────────

export const ASUNTO_ACUSE = (experiencia: string) => `${experiencia}: recibimos tu petición de cambio de fecha`;
export const textoDeAcuse = (d: Fechas): string =>
  `Recibimos tu petición de cambiar la salida de **${d.experiencia}** del ${d.fechaAnterior} al **${d.fechaNueva}**. Ya les escribimos a las demás personas que pagaron: el cambio necesita la respuesta de cada una. Te avisamos en cuanto respondan. Mientras tanto, la salida sigue en el ${d.fechaAnterior}.`;

export const ASUNTO_CONFIRMADO = (experiencia: string, fechaNueva: string) => `${experiencia}: tu salida cambió al ${fechaNueva}`;
export const textoDeConfirmado = (d: Fechas): string =>
  `Quedó confirmado: la salida de **${d.experiencia}** se mueve del ${d.fechaAnterior} al **${d.fechaNueva}**. Tu lugar y tu pago se quedan como están; no pagas nada más.`;

export const ASUNTO_SE_QUEDA = (experiencia: string) => `${experiencia}: la fecha de tu salida no cambia`;
export const textoDeSeQueda = (d: { experiencia: string; fechaAnterior: string }): string =>
  `La salida de **${d.experiencia}** se queda el **${d.fechaAnterior}**. El cambio que nos pidieron no se hizo porque no todas las personas pueden en la otra fecha. Tu reserva sigue igual.`;

export const ASUNTO_SIN_TI = (experiencia: string) => `${experiencia}: tu grupo cambió de fecha y va tu devolución`;
const POR_QUE_SALE = { "no-puedo": "Como nos dijiste que no puedes en esa fecha,", "sin-respuesta": "Como no recibimos tu respuesta," } as const;
export const porQueSale = (caso: keyof typeof POR_QUE_SALE): string => POR_QUE_SALE[caso];
export const textoDeSinTi = (d: { experiencia: string; fechaNueva: string; caso: keyof typeof POR_QUE_SALE }): string =>
  `Tu grupo cambió la salida de **${d.experiencia}** al ${d.fechaNueva}. ${porQueSale(d.caso)} te devolvemos el **100 %** de lo que pagaste, a la misma forma de pago que usaste. Sale a más tardar el siguiente día hábil; el tiempo en que la veas reflejada depende de tu banco.`;

/** La frase que queda como motivo del cambio ya confirmado: no hay texto libre, el motivo es que lo pidió esa persona (§12.3). */
export const motivoDeLaPeticion = (quien: string): string => `${quien.replace(/\*\*/g, "")} nos pidió cambiar la fecha.`;

// ── Las cuentas de la casa ──────────────────────────────────────────────────

export type ReservaEnPeticion = {
  reservationId: string;
  /** `null` = sin respuesta. */
  respuesta: RespuestaPeticion | null;
  /**
   * ¿La respuesta que rige es una elección informada? (§12.8 a; la calcula la
   * base). Un «no puedo» sólo quita el 20 % si se dio por la liga, o por
   * escrito con archivo el mismo día o después del aviso que se le mandó.
   */
  informada: boolean;
  /** Lo pagado y vivo de esa reserva. */
  pagado: number;
};

/**
 * Cómo cuenta cada reserva para el dinero y para el aviso. Un «no puedo» que
 * sólo está anotado (por teléfono, o escrito antes del aviso) rompe la
 * unanimidad, pero a esa persona se le sigue preguntando y, si el grupo cambia
 * sin que confirme, cuenta como sin respuesta: 100 % + 20 %.
 */
export function cuentaComo(r: Pick<ReservaEnPeticion, "respuesta" | "informada">): "acepta" | "no-puedo" | "sin-respuesta" {
  if (r.respuesta === "acepta") return "acepta";
  return r.respuesta === "no-puedo" && r.informada ? "no-puedo" : "sin-respuesta";
}
/** A esta reserva todavía se le manda el aviso con su liga (y el recordatorio). */
export const faltaSuRespuesta = (r: Pick<ReservaEnPeticion, "respuesta" | "informada">): boolean => cuentaComo(r) === "sin-respuesta";

export type CuentaDeLaPeticion = {
  aceptan: number;
  /** «No puedo» como elección informada. */
  noPueden: number;
  /** Sin respuesta, más los «no puedo» que sólo están anotados. */
  sinRespuesta: number;
  /** De las sin respuesta, cuántas dijeron «no puedo» sin que cuente como elección. */
  anotadas: number;
  /** Todas las reservas pagadas aceptaron: se puede confirmar sin dinero de por medio. */
  todasAceptan: boolean;
  /** Lo que cuesta «cambiar sin esas personas» (§12.4): se enseña ANTES de confirmar. */
  sinEllas: {
    /** 100 % a quien dijo «no puedo» y a quien no respondió. */
    devoluciones: number;
    /** 20 % de lo pagado por cada reserva sin respuesta (incluye los «no puedo» sólo anotados). */
    bonificaciones: number;
  };
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function cuentaDeLaPeticion(reservas: ReservaEnPeticion[]): CuentaDeLaPeticion {
  const aceptan = reservas.filter((r) => cuentaComo(r) === "acepta");
  const noPueden = reservas.filter((r) => cuentaComo(r) === "no-puedo");
  const sin = reservas.filter((r) => cuentaComo(r) === "sin-respuesta");
  return {
    aceptan: aceptan.length,
    noPueden: noPueden.length,
    sinRespuesta: sin.length,
    anotadas: sin.filter((r) => r.respuesta === "no-puedo").length,
    todasAceptan: reservas.length > 0 && aceptan.length === reservas.length,
    sinEllas: {
      devoluciones: r2([...noPueden, ...sin].reduce((s, r) => s + r.pagado, 0)),
      bonificaciones: r2(sin.reduce((s, r) => s + bonificacionDe(r.pagado), 0)),
    },
  };
}

/**
 * Qué puede hacer la casa con la petición abierta, y por qué no lo demás.
 * `pidioAcepta`: quien lo pidió sigue en «sí». Si lo retiró, sólo queda dejar
 * la fecha (§12.8 d).
 */
export function opcionesDeLaCasa(c: CuentaDeLaPeticion, privada: boolean, pidioAcepta: boolean): { confirmar: boolean; cambiarSinEllas: boolean; porQueNo: string | null } {
  if (!pidioAcepta) return { confirmar: false, cambiarSinEllas: false, porQueNo: "Quien pidió el cambio retiró su «sí»: sólo queda «La fecha se queda»." };
  if (c.todasAceptan) return { confirmar: true, cambiarSinEllas: false, porQueNo: null };
  const faltan = c.noPueden + c.sinRespuesta;
  if (c.aceptan === 0) return { confirmar: false, cambiarSinEllas: false, porQueNo: "Nadie ha aceptado la fecha nueva." };
  if (!privada) {
    return { confirmar: false, cambiarSinEllas: false, porQueNo: `En una salida pública la fecha sólo se mueve si todas las reservas pagadas aceptan por escrito: ${faltan === 1 ? "falta 1" : `faltan ${faltan}`}.` };
  }
  return { confirmar: false, cambiarSinEllas: true, porQueNo: null };
}

// ── Registrar la petición ───────────────────────────────────────────────────

const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Por qué no se puede registrar esa petición, o `null`. La misma función apaga el botón y contesta el servidor. */
export function faltaParaLaPeticion(i: {
  inicio: string;
  fin: string | null;
  /** La fecha que hoy tiene la salida. */
  inicioActual: string;
  finActual: string | null;
  etiqueta: string;
  pidio: string;
  peticionEl: string;
  hayPrueba: boolean;
  hoy: string;
}): string[] {
  const f: string[] = [];
  if (!YMD.test(i.inicio)) f.push("la fecha que pidió");
  else if (i.inicio <= i.hoy) f.push("una fecha nueva posterior a hoy");
  else if (i.inicio === i.inicioActual && (i.fin ?? i.inicio) === (i.finActual ?? i.inicioActual)) f.push("una fecha distinta de la que ya tiene");
  if (i.fin && YMD.test(i.inicio) && i.fin < i.inicio) f.push("un fin que no sea anterior al inicio");
  if (YMD.test(i.inicio) && !i.etiqueta.trim()) f.push("la etiqueta de la fecha nueva");
  if (!i.pidio) f.push("quién lo pidió (una de las reservas pagadas)");
  if (!YMD.test(i.peticionEl)) f.push("el día en que lo pidió");
  else if (i.peticionEl > i.hoy) f.push("un día de la petición que no sea futuro");
  if (!i.hayPrueba) f.push("la captura o el correo donde lo pide por escrito");
  return f;
}

/** «8 de enero de 2027», para las pantallas. */
export { diaConAnio };
