// CAMBIO DE FECHA DE UNA SALIDA CON RESERVAS PAGADAS (D33 de legal).
//
// Puro: reglas y textos. Los textos son de LEGAL, transcritos de
// `design/legal/CAMBIO-DE-FECHA-2026-12-22.md` y comparados por una prueba
// (tests/unit/cambio-de-fecha.test.ts). Código no los redacta.
//
// La regla en una línea: quien opera PROPONE la fecha nueva; cada persona que
// pagó ELIGE entre ir o recibir el 100 %. Sin su aceptación por escrito, su
// derecho a la devolución sigue en pie.
//
// Sin `node:crypto` a propósito: lo importan pantallas de cliente. La huella
// del aviso se calcula en `cambio-fecha-servidor.ts`.

import { diasNaturales, sumarDiasHabiles } from "@/lib/cancelacion/politica";

/** Las tres causas. Deciden la bonificación de quien pide su devolución. */
export type CausaCambio = "imputable" | "fuerza-mayor" | "cupo-minimo" | "peticion-cliente";
export const CAUSAS_CAMBIO: Record<CausaCambio, string> = {
  imputable: "Por causa de quien opera",
  "fuerza-mayor": "Fuerza mayor",
  "cupo-minimo": "No se juntó el grupo mínimo",
  // La cuarta causa (legal, D33 §12, migración 0099). No pasa por
  // «Reprogramar y avisar»: aquí se pregunta ANTES y la fecha se mueve cuando
  // la casa confirma (ver `peticion.ts`).
  "peticion-cliente": "A petición de quien reservó",
};
export const esCausaCambio = (x: unknown): x is CausaCambio => typeof x === "string" && x in CAUSAS_CAMBIO;

/** Por dónde se avisó el cambio. */
export const CANALES_AVISO = { correo: "Correo", whatsapp: "WhatsApp", telefono: "Teléfono", otro: "Otro" } as const;
export type CanalAviso = keyof typeof CANALES_AVISO;
export const esCanalAviso = (x: unknown): x is CanalAviso => typeof x === "string" && x in CANALES_AVISO;

/** Por dónde contestó la persona cuando la casa lo registra a mano. `liga` = ella misma, desde su liga. */
export const CANALES_A_MANO = { whatsapp: "WhatsApp", correo: "Correo contestado", telefono: "Teléfono", otro: "Otro" } as const;
export type CanalAMano = keyof typeof CANALES_A_MANO;
export const esCanalAMano = (x: unknown): x is CanalAMano => typeof x === "string" && x in CANALES_A_MANO;

export type Eleccion = "acepta" | "devolucion";
export const esEleccion = (x: unknown): x is Eleccion => x === "acepta" || x === "devolucion";

/** El motivo que queda en el libro de devoluciones (regla `cambio-fecha`). */
export const MOTIVO_REGLA_CAMBIO = "La fecha cambió y la persona no aceptó la nueva";

/** Lo que viene en la URL: base64url de 24 bytes (32 caracteres). Nada más pasa. */
export const cleanCambioToken = (raw: unknown): string | null => {
  const t = typeof raw === "string" ? raw.trim() : "";
  return /^[A-Za-z0-9_-]{22,64}$/.test(t) ? t : null;
};

/** Bucket PRIVADO: la prueba del aviso dado por fuera, la de cada respuesta registrada a mano y el documento de la fuerza mayor. */
export const BUCKET_CAMBIO = "cambio-de-fecha";
/** La ruta que devuelve la subida: `YYYY-MM/<32 hex>.<ext>`. Se valida la forma completa: viaja por el cliente. */
export const rutaDePruebaValida = (path: unknown): path is string =>
  typeof path === "string" && /^\d{4}-\d{2}\/[0-9a-f]{32}\.(pdf|jpeg|png|webp|heic|txt|zip)$/.test(path);

export const SITIO = "https://caminante.numanhub.com";
export const urlDeCambio = (token: string): string => `${SITIO}/caminante/cambio-de-fecha/${token}`;

// ── Fechas ──────────────────────────────────────────────────────────────────

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const partes = (ymd: string) => ({ a: Number(ymd.slice(0, 4)), m: Number(ymd.slice(5, 7)), d: Number(ymd.slice(8, 10)) });

/** «28 de noviembre de 2026» */
export const diaConAnio = (ymd: string): string => {
  const p = partes(ymd);
  return `${p.d} de ${MESES[p.m - 1]} de ${p.a}`;
};

/**
 * La fecha de una salida, como se le dice a una persona: «28 de noviembre de
 * 2026», «28 y 29 de noviembre de 2026», «8 al 11 de octubre de 2026», «30 de
 * noviembre al 2 de diciembre de 2026».
 */
export function fechaDeSalida(inicio: string, fin: string | null): string {
  if (!fin || fin <= inicio) return diaConAnio(inicio);
  const a = partes(inicio);
  const b = partes(fin);
  if (a.a !== b.a) return `${diaConAnio(inicio)} al ${diaConAnio(fin)}`;
  if (a.m !== b.m) return `${a.d} de ${MESES[a.m - 1]} al ${b.d} de ${MESES[b.m - 1]} de ${b.a}`;
  const junta = diasNaturales(inicio, fin) === 1 ? "y" : "al";
  return `${a.d} ${junta} ${b.d} de ${MESES[b.m - 1]} de ${b.a}`;
}

const MES_CORTO = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
/** La etiqueta corta de una salida, como las del panel: «Ene 23», «Ene 23–24», «Ene 30 – Feb 1». Es sólo la sugerencia. */
export function etiquetaCorta(inicio: string, fin: string | null): string {
  const a = partes(inicio);
  if (!fin || fin <= inicio) return `${MES_CORTO[a.m - 1]} ${a.d}`;
  const b = partes(fin);
  return a.m === b.m && a.a === b.a ? `${MES_CORTO[a.m - 1]} ${a.d}–${b.d}` : `${MES_CORTO[a.m - 1]} ${a.d} – ${MES_CORTO[b.m - 1]} ${b.d}`;
}

/**
 * Hasta cuándo se pide respuesta (criterio de legal, no un número de ley):
 * 5 días hábiles desde el día en que sale el aviso con las dos opciones; si la
 * fecha nueva está más cerca que eso, hasta el día anterior a que empiece.
 * Nunca antes de hoy. El derecho a la devolución NO caduca con este plazo.
 */
export function plazoDeRespuesta(hoy: string, nuevoInicio: string): string {
  const cinco = sumarDiasHabiles(hoy, 5);
  const vispera = new Date(new Date(`${nuevoInicio}T12:00:00Z`).getTime() - 86_400_000).toISOString().slice(0, 10);
  const limite = cinco < vispera ? cinco : vispera;
  return limite < hoy ? hoy : limite;
}

/**
 * ¿Se le debe el 20 % a la reserva que pide su devolución? Igual que al
 * cancelar (LFPC 92 Bis): sí por causa de quien opera; no por fuerza mayor; y
 * por cupo mínimo sólo a quien NO vio la cláusula antes de pagar.
 */
export const debeBonificacion = (causa: CausaCambio, reservaConClausula: boolean): boolean =>
  causa === "imputable" || (causa === "cupo-minimo" && !reservaConClausula);

// ── El aviso (texto de legal, §7) ───────────────────────────────────────────

export type DatosDelAviso = {
  experiencia: string;
  /** Ya en palabras: «28 y 29 de noviembre de 2026». */
  fechaAnterior: string;
  fechaNueva: string;
  /** La frase para el cliente. Tiene que ser verdad (LFPC 32). */
  motivo: string;
  /** «30 de diciembre de 2026» */
  fechaLimite: string;
  /** Causa atribuible: el aviso anuncia la bonificación del 20 %. */
  conBonificacion: boolean;
  /** El sistema ya había mandado la encuesta «¿cómo te fue?» de esa salida. */
  encuestaEnviada: boolean;
  /** Si ya se había avisado por fuera: «2 de diciembre de 2026». */
  avisadoEl: string | null;
};

export const ASUNTO_AVISO = (experiencia: string) => `${experiencia}: cambió la fecha de tu salida`;
export const ASUNTO_RECORDATORIO = (experiencia: string) => `${experiencia}: nos falta tu respuesta sobre la nueva fecha`;
export const BOTON_VOY = "Voy en la nueva fecha";
export const BOTON_DEVOLUCION = "Prefiero mi devolución";

const BONIFICACION_EN_AVISO =
  "Además recibes una **bonificación del 20 %** de lo que pagaste, por transferencia, a más tardar en 5 días hábiles (artículos 92 Bis y 92 Ter de la Ley Federal de Protección al Consumidor).";
const ENCUESTA_POR_ERROR = "Si te llegó un correo preguntando cómo te fue en esta salida, ignóralo: se envió por error.";

/**
 * Los renglones del aviso, en orden, con `**negritas**`. `antes` va arriba de
 * los botones y `despues` abajo. El saludo («Hola, {nombre}:») lo pone quien
 * lo manda: es lo único que cambia de persona a persona.
 */
export function renglonesDelAviso(d: DatosDelAviso): { antes: string[]; opciones: string[]; cierre: string; despues: string[] } {
  const apertura = d.avisadoEl
    ? `Como te avisamos el ${d.avisadoEl}, la salida de **${d.experiencia}** que reservaste para el ${d.fechaAnterior} cambió de fecha.`
    : `La salida de **${d.experiencia}** que reservaste para el ${d.fechaAnterior} cambió de fecha.`;
  return {
    antes: [
      `${apertura} La nueva fecha es el **${d.fechaNueva}**. Lo demás no cambia: el lugar, el recorrido, lo que incluye y el precio son los mismos.`,
      `**Por qué cambió.** ${d.motivo}`,
      "**Tú decides.** Tienes dos opciones:",
    ],
    opciones: [
      "**Ir en la nueva fecha.** Tu lugar y tu pago se quedan como están. No pagas nada más.",
      `**Pedir tu devolución.** Te devolvemos el **100 %** de lo que pagaste, a la misma forma de pago que usaste.${d.conBonificacion ? ` ${BONIFICACION_EN_AVISO}` : ""}`,
    ],
    cierre: `Dinos cuál eliges a más tardar el **${d.fechaLimite}**:`,
    despues: [
      "También puedes contestar este correo. Mientras no nos digas que vas, tu lugar en la nueva fecha no está confirmado y tu derecho a la devolución sigue en pie.",
      ...(d.encuestaEnviada ? [ENCUESTA_POR_ERROR] : []),
    ],
  };
}

/** El aviso en texto plano y sin negritas: es lo que se guarda y lo que se huella. El saludo lleva `{nombre}` sin sustituir. */
export function textoDelAviso(d: DatosDelAviso): string {
  const r = renglonesDelAviso(d);
  const plano = (s: string) => s.replace(/\*\*/g, "");
  return [
    ASUNTO_AVISO(d.experiencia),
    "Hola, {nombre}:",
    ...r.antes.map(plano),
    ...r.opciones.map((o) => `- ${plano(o)}`),
    plano(r.cierre),
    `[${BOTON_VOY}] · [${BOTON_DEVOLUCION}]`,
    ...r.despues.map(plano),
  ].join("\n\n");
}

// ── La pantalla de la elección (texto de legal, §5) ─────────────────────────

export const TITULO_ACEPTACION = "Voy en la nueva fecha";
export const BOTON_CONFIRMO = "Confirmo";
/** Lo que la persona confirma al aceptar. Renueva su declaración de salud (deslinde, cláusulas 1 y 2). */
export const textoDeAceptacion = (d: { experiencia: string; fechaNueva: string; fechaAnterior: string }): string =>
  `Confirmo que voy a **${d.experiencia}** el **${d.fechaNueva}** (antes, ${d.fechaAnterior}). Lo que declaré en mi registro sigue siendo cierto; si algo cambia, lo actualizo antes de la salida.`;
/** Sólo si la reserva aceptó la política de cancelación al pagar. A las demás no se les pide aceptarla aquí. */
export const PLAZOS_HACIA_LA_NUEVA = "Los plazos para cancelar se cuentan hacia la nueva fecha.";

/**
 * Lo que ve la persona después de elegir (texto de legal, §5). `titulo` es la
 * parte en negritas; `texto`, lo que sigue.
 */
export const RECIBIMOS_VOY = (fechaNueva: string) => `**Recibimos tu respuesta: vas en la nueva fecha.** Te esperamos el ${fechaNueva}.`;
export const RECIBIMOS_DEVOLUCION =
  "**Recibimos tu respuesta: prefieres tu devolución.** Sale a más tardar el siguiente día hábil, a la misma forma de pago que usaste. El tiempo en que la veas reflejada depende de tu banco.";
export function despuesDeElegir(eleccion: Eleccion, fechaNueva: string): { titulo: string; texto: string } {
  const [, titulo, texto] = (eleccion === "acepta" ? RECIBIMOS_VOY(fechaNueva) : RECIBIMOS_DEVOLUCION).match(/^\*\*(.+?)\*\* (.+)$/) as RegExpMatchArray;
  return { titulo: titulo.replace(/\.$/, ""), texto };
}
/** La frase de la bonificación, tal como va en el aviso: también se le recuerda a quien ya pidió su devolución. */
export const BONIFICACION_QUE_RECIBES = BONIFICACION_EN_AVISO;

// ── Cambiar una respuesta (legal, §5) ───────────────────────────────────────

/**
 * De «prefiero mi devolución» a «sí voy» se puede, con su mensaje POR ESCRITO:
 * por eso aquí no está el teléfono. Al revés no es una corrección: es una
 * cancelación de la persona, con las reglas normales.
 */
export const CANALES_ESCRITOS = { whatsapp: "WhatsApp", correo: "Correo", otro: "Otro medio escrito" } as const;
export type CanalEscrito = keyof typeof CANALES_ESCRITOS;
export const esCanalEscrito = (v: unknown): v is CanalEscrito => typeof v === "string" && v in CANALES_ESCRITOS;

/** La nota que queda en el renglón que sustituye y en la bonificación cancelada. */
export const notaDeSustitucion = (el: string, canal: CanalEscrito, extra: string): string =>
  `Había pedido su devolución por el cambio de fecha y el ${diaConAnio(el)} dijo por escrito (${CANALES_ESCRITOS[canal]}) que sí va en la fecha nueva.${extra.trim() ? ` ${extra.trim()}` : ""}`;

/**
 * Hasta cuándo confirma la casa una devolución elegida: a más tardar el día
 * hábil siguiente (legal, §7). `true` si ya se pasó.
 */
export const devolucionVencida = (eligioEl: string, hoy: string): boolean => hoy > sumarDiasHabiles(eligioEl, 1);

// ── Validar lo que se captura al reprogramar ────────────────────────────────

/**
 * Lo que tiene que cumplir un cambio de fecha antes de escribirse. Devuelve el
 * porqué si no se puede; null si pasa. Fechas en YYYY-MM-DD (CDMX).
 */
export function porQueNoSeReprograma(i: {
  hoy: string;
  inicioActual: string;
  finActual: string | null;
  inicioNuevo: string;
  finNuevo: string | null;
  motivo: string;
  /** El día en que se avisó de verdad. */
  avisoEl: string;
}): string | null {
  const ymd = /^\d{4}-\d{2}-\d{2}$/;
  if (!ymd.test(i.inicioNuevo)) return "Pon la fecha nueva de inicio.";
  if (i.finNuevo && !ymd.test(i.finNuevo)) return "La fecha nueva de fin no se entiende.";
  if (i.finNuevo && i.finNuevo < i.inicioNuevo) return "La salida no puede terminar antes de empezar. Revisa el mes o el año.";
  if (i.inicioNuevo === i.inicioActual && (i.finNuevo ?? null) === (i.finActual ?? null)) return "La fecha nueva es la misma que tiene la salida.";
  // Una fecha nueva que ya pasó volvería a disparar el cierre y la encuesta.
  if (i.inicioNuevo <= i.hoy) return "La fecha nueva tiene que ser después de hoy.";
  if (!i.motivo.trim()) return "Escribe en una frase por qué cambió la fecha: es lo que va a leer cada persona.";
  if (!ymd.test(i.avisoEl)) return "Pon el día en que se le avisó al grupo.";
  if (i.avisoEl > i.hoy) return "El aviso no puede tener fecha futura.";
  return null;
}
