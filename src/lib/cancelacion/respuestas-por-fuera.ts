// QUIÉN YA RESPONDIÓ POR FUERA, AL REPROGRAMAR. Puro.
//
// Legal, D33 §10 (30 dic 2026; `design/legal/CAMBIO-DE-FECHA-2026-12-22.md`).
// Caso del Izta: el aviso salió por WhatsApp y tres reservas se devolvieron
// directo en el procesador antes de reprogramar aquí. El orden es uno solo:
// primero se reprograma; EN ESE MISMO PASO la casa marca, reserva por reserva,
// quién ya respondió por fuera; el aviso con las dos opciones sale sólo a quien
// quedó «sin respuesta»; y después se registra cada devolución hecha por fuera.
// A quien ya se le devolvió no se le pregunta nada.

import { esCanalAMano, esEleccion, type CanalAMano, type Eleccion } from "./cambio-fecha";

export type RespuestaPorFuera = {
  reservationId: string;
  eleccion: Eleccion;
  /** YYYY-MM-DD: el día en que la persona contestó. */
  el: string;
  canal: CanalAMano;
  /** Su archivo. Sin él vale la prueba del aviso (el mismo chat exportado). */
  prueba: string | null;
};

/** Los rótulos de legal (§10.2). */
export const RESPONDIO: Record<"sin-respuesta" | Eleccion, string> = {
  "sin-respuesta": "Sin respuesta",
  devolucion: "Pidió su devolución",
  acepta: "Aceptó por escrito",
};

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const pideArchivo = (c: CanalAMano) => c === "whatsapp" || c === "correo";

/** La prueba de cada respuesta: la suya o, si no subió una, la del aviso. */
export const conPruebaDelAviso = (marcadas: RespuestaPorFuera[], pruebaDelAviso: string | null): RespuestaPorFuera[] =>
  marcadas.map((m) => ({ ...m, prueba: m.prueba ?? pruebaDelAviso }));

/**
 * Por qué no se pueden guardar esas marcas, o `null` si están bien.
 *
 * @param pagadas las reservas pagadas de la salida (a las que les toca elegir).
 * @param devueltas las que ya tienen su pago devuelto por fuera y sin registrar.
 * @param aviso el aviso dado por fuera (`null` si no lo hubo).
 */
export function porQueNoSeMarcan(i: {
  marcadas: RespuestaPorFuera[];
  pagadas: readonly string[];
  devueltas: readonly string[];
  aviso: { el: string; prueba: string | null } | null;
  hoy: string;
}): string | null {
  const ids = new Set<string>();
  for (const m of i.marcadas) {
    if (!i.pagadas.includes(m.reservationId)) return "Una de las reservas marcadas no es una reserva pagada de esta salida: recarga la página.";
    if (ids.has(m.reservationId)) return "Una reserva está marcada dos veces: recarga la página.";
    ids.add(m.reservationId);
    if (!esEleccion(m.eleccion) || !esCanalAMano(m.canal)) return "Revisa la respuesta y el canal de cada reserva marcada.";
    if (!YMD.test(m.el) || m.el > i.hoy) return "Pon el día en que contestó cada persona (no puede ser futuro).";
  }
  if (i.marcadas.length && !i.aviso) {
    return "Nadie responde a un cambio del que no se le ha avisado: marca «Ya se le avisó al grupo por fuera» con su día y su prueba.";
  }
  for (const m of i.marcadas) {
    if (i.aviso && m.el < i.aviso.el) return "Una respuesta tiene fecha anterior al aviso: revisa el día del aviso o el de la respuesta.";
    if (pideArchivo(m.canal) && !(m.prueba ?? i.aviso?.prueba)) {
      return "Cada respuesta por WhatsApp o correo lleva su archivo (o la prueba del aviso, si ahí se ve lo que contestó).";
    }
  }
  const sinMarcar = i.devueltas.filter((id) => !i.marcadas.some((m) => m.reservationId === id && m.eleccion === "devolucion"));
  if (sinMarcar.length) {
    return `${sinMarcar.length === 1 ? "Hay 1 reserva" : `Hay ${sinMarcar.length} reservas`} con su pago ya devuelto en Stripe: ${sinMarcar.length === 1 ? "márcala" : "márcalas"} como «${RESPONDIO.devolucion}» con su día. Si se devolvió por otro motivo, regístrala antes en «Reembolsar o cancelar».`;
  }
  return null;
}

/**
 * La devolución hecha por fuera, ¿se puede registrar ya? (§10: «la pantalla lo
 * fuerza»). Si fue por el cambio de fecha, sólo con la salida reprogramada y
 * sin que la reserva haya aceptado la fecha nueva; por otro motivo, siempre.
 */
export function porQueNoSeRegistraPorFuera(i: {
  /** `null` = todavía no se dice por qué se devolvió. */
  porCambioDeFecha: boolean | null;
  reprogramada: boolean;
  /** Esa reserva dijo por escrito que va en la fecha nueva. */
  acepto: boolean;
}): string | null {
  if (i.porCambioDeFecha == null) return "Di si se devolvió por el cambio de fecha o por otro motivo.";
  if (!i.porCambioDeFecha) return null;
  if (!i.reprogramada) {
    return "Primero reprograma la salida (fecha real del aviso, causa y documento): sin eso la devolución no tiene regla ni se sabe si lleva bonificación. Si no hay fecha nueva, la salida se cancela con su causa.";
  }
  if (i.acepto) return "Esa reserva aceptó la fecha nueva: su devolución no es por el cambio de fecha. Regístrala con «otro motivo».";
  return null;
}
