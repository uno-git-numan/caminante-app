"use server";

// «REPROGRAMAR» — cambiar la fecha de una salida con reservas pagadas (D33 de
// legal; reglas y textos en design/legal/CAMBIO-DE-FECHA-2026-12-22.md).
//
// Quien opera PROPONE la fecha nueva; cada persona que pagó ELIGE entre ir o
// recibir el 100 %. Aquí no se mueve dinero: quien elige su devolución queda
// apuntado y la casa la confirma en Salidas → «Reembolsar o cancelar», que ya
// propone el 100 % por la regla `cambio-fecha`.
//
// ⚠️ SOLO LA CASA, por ahora. Legal ya dejó escrito que la fecha la propone
// quien opera (D33 §9); abrirlo a una operadora es otra puerta y lleva su
// propio aviso a la casa.

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { avisarALaCasaSiEquipo, devuelveEnSalida, FUERA_DE_SU_ALCANCE, quienDevuelve } from "@/lib/auth/devoluciones";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { esFuerzaMayor, ymdCdmx } from "@/lib/cancelacion/politica";
import { pideDocumento } from "@/lib/cancelacion/documento";
import { clausulaDeReserva, puedeCancelarPorCupo } from "@/lib/cancelacion/cupo-minimo";
import { COLS_CLAUSULA, ESTADOS_PAGADOS, lugaresPagados, paraClausula, type FilaDeSalida } from "@/lib/cancelacion/cupo-servidor";
import {
  cleanCambioToken,
  debeBonificacion,
  esCanalAMano,
  esCanalAviso,
  esCanalEscrito,
  esEleccion,
  notaDeSustitucion,
  plazoDeRespuesta,
  porQueNoSeReprograma,
  rutaDePruebaValida,
  textoDelAviso,
  type CanalAMano,
  type CanalAviso,
  type CanalEscrito,
  type CausaCambio,
  type Eleccion,
} from "@/lib/cancelacion/cambio-fecha";
import {
  datosDelAvisoDe,
  huellaDe,
  mandarAvisos,
  registrarEleccion,
  ultimoCambio,
  type FilaCambio,
  type FilaRespuesta,
} from "@/lib/cancelacion/cambio-fecha-servidor";
import { experienceTitle } from "@/lib/admin/queries";
import type { Experience } from "@/lib/experiences/types";
import { fechaLimiteInicial } from "@/lib/grupo/salida-privada";
import { devueltoPorFuera, type PagoParaFuera } from "@/lib/payments/por-fuera";
import { conPruebaDelAviso, porQueNoSeMarcan, type RespuestaPorFuera } from "./respuestas-por-fuera";

type Ok<T = object> = ({ ok: true } & T) | { ok: false; error: string };

// Quién puede: la casa, o el equipo de una operadora de la casa con la
// facultad `devoluciones`, sobre las salidas de esa operadora
// (`lib/auth/devoluciones.ts`, la misma puerta que los reembolsos).

/** La salida a la que pertenece una fila de respuesta: por ahí se decide el alcance. */
async function slotDeRespuesta(sb: ReturnType<typeof createSupabaseAdminClient>, respuestaId: string): Promise<string | null> {
  const { data: r } = await sb.from("reprogramacion_respuestas").select("reprogramacion_id").eq("id", respuestaId).maybeSingle();
  const cambioId = (r as { reprogramacion_id?: string | null } | null)?.reprogramacion_id;
  if (!cambioId) return null;
  const { data: c } = await sb.from("slot_reprogramaciones").select("slot_id").eq("id", cambioId).maybeSingle();
  return ((c as { slot_id?: string | null } | null)?.slot_id as string | null) ?? null;
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;
/** Mediodía de CDMX de ese día: una fecha capturada sin hora no debe brincar de día en ninguna zona. */
const mediodia = (ymd: string): string => `${ymd}T12:00:00-06:00`;

export type EntradaReprogramar = {
  slotId: string;
  /** YYYY-MM-DD */
  inicio: string;
  fin: string | null;
  etiqueta: string;
  causa: { tipo: "imputable" } | { tipo: "cupo-minimo" } | { tipo: "fuerza-mayor"; clase: string; documento: string | null };
  /** La frase para el cliente. */
  motivo: string;
  /** Si ya se avisó por fuera: el día REAL de ese aviso, por dónde, y la prueba. */
  avisadoPorFuera: { el: string; canal: CanalAviso; prueba: string | null } | null;
  /** La salida se cerró sola al pasar su fecha: vuelve a la venta en la nueva. */
  reabrir: boolean;
  /**
   * Quién ya respondió por fuera (legal, D33 §10): se escribe en el mismo paso
   * y a esas reservas NO les sale el aviso con las dos opciones.
   */
  respondieronPorFuera?: RespuestaPorFuera[];
};

export async function reprogramarSalida(
  i: EntradaReprogramar,
): Promise<Ok<{ reservas: number; enviados: number; sinCorreo: number; fallidos: number; responderHasta: string; yaRespondieron: number; sinAnotar: number }>> {
  const auth = await quienDevuelve();
  if (!auth.ok) return auth;
  if (!(await devuelveEnSalida(auth, i.slotId))) return { ok: false, error: FUERA_DE_SU_ALCANCE };
  const sb = createSupabaseAdminClient();

  const { data: s } = await sb.from("experience_slots").select(COLS_CLAUSULA).eq("id", i.slotId).maybeSingle();
  const slot = s as FilaDeSalida | null;
  if (!slot) return { ok: false, error: "No se encontró esa salida." };
  if (slot.status === "cancelled") return { ok: false, error: "Esa salida está cancelada: no se reprograma." };
  if (!slot.starts_at) return { ok: false, error: "Esa salida no tiene fecha: pónsela desde «Editar cupo y fechas»." };

  const ahora = new Date();
  const hoy = ymdCdmx(ahora);
  const fin = i.fin && i.fin.trim() ? i.fin.trim() : null;
  const avisoEl = i.avisadoPorFuera ? i.avisadoPorFuera.el : hoy;
  const porque = porQueNoSeReprograma({
    hoy,
    inicioActual: ymdCdmx(slot.starts_at),
    finActual: slot.ends_at ? ymdCdmx(slot.ends_at) : null,
    inicioNuevo: i.inicio,
    finNuevo: fin,
    motivo: i.motivo,
    avisoEl,
  });
  if (porque) return { ok: false, error: porque };
  const etiqueta = i.etiqueta.trim();
  if (!etiqueta) return { ok: false, error: "La etiqueta de la fecha nueva no puede quedar vacía." };

  // El aviso: cuándo y por dónde se dio de verdad.
  let avisoAt = ahora.toISOString();
  let avisoCanal: CanalAviso = "correo";
  let avisoPrueba: string | null = null;
  if (i.avisadoPorFuera) {
    if (!YMD.test(i.avisadoPorFuera.el) || !esCanalAviso(i.avisadoPorFuera.canal)) return { ok: false, error: "Revisa el día y el canal del aviso." };
    avisoCanal = i.avisadoPorFuera.canal;
    // Un aviso de hoy mismo no se fecha a mediodía si todavía no es mediodía.
    avisoAt = i.avisadoPorFuera.el === hoy ? ahora.toISOString() : mediodia(i.avisadoPorFuera.el);
    if (i.avisadoPorFuera.prueba != null && !rutaDePruebaValida(i.avisadoPorFuera.prueba)) return { ok: false, error: "La prueba del aviso no se subió bien: súbela otra vez." };
    avisoPrueba = i.avisadoPorFuera.prueba;
    // Lo escrito se prueba con lo escrito. Una llamada no deja archivo.
    if (!avisoPrueba && (avisoCanal === "whatsapp" || avisoCanal === "correo")) {
      return { ok: false, error: "Sube la prueba del aviso que se dio por fuera: el chat exportado o las capturas donde se ven la fecha, quién escribe y las dos fechas." };
    }
  }

  // La causa decide la bonificación del 20 % de quien pida su devolución.
  const causa: CausaCambio = i.causa.tipo;
  let fuerzaMayor: string | null = null;
  let documento: string | null = null;
  if (i.causa.tipo === "fuerza-mayor") {
    if (!esFuerzaMayor(i.causa.clase)) return { ok: false, error: "Elige qué fuerza mayor fue." };
    fuerzaMayor = i.causa.clase;
    if (pideDocumento(i.causa.clase)) {
      if (!rutaDePruebaValida(i.causa.documento)) {
        return { ok: false, error: "Sube el documento que acredita la fuerza mayor (reporte, aviso o cierre de la autoridad) antes de reprogramar." };
      }
      documento = i.causa.documento;
    }
  }
  if (i.causa.tipo === "cupo-minimo") {
    // Las mismas condiciones que al cancelar (D26), medidas al día del aviso.
    const puede = puedeCancelarPorCupo(paraClausula(slot), await lugaresPagados(sb, slot.id), new Date(avisoAt));
    if (!puede.ok) return { ok: false, error: `No aplica «cupo mínimo» como causa: ${puede.porque} La causa es «por causa de quien opera».` };
  }

  // Las reservas pagadas: a cada una le toca elegir.
  const { data: rs, error: errRs } = await sb
    .from("reservations")
    .select("id, clausula_minimo, clausula_limite")
    .eq("slot_id", slot.id)
    .in("status", [...ESTADOS_PAGADOS]);
  if (errRs) return { ok: false, error: `No se pudieron leer las reservas de la salida: ${errRs.message}.` };
  const reservas = (rs ?? []) as { id: string; clausula_minimo: number | null; clausula_limite: string | null }[];

  // Quién ya respondió por fuera. Una reserva con su pago ya devuelto en el
  // procesador TIENE que venir marcada como «pidió su devolución» (§10.2).
  let marcadas: RespuestaPorFuera[] = i.respondieronPorFuera ?? [];
  {
    const idsResv = reservas.map((r) => r.id);
    const { data: pagosRaw, error: errPagos } = idsResv.length
      ? await sb.from("payments").select("id, reservation_id, status, amount_mxn, refunded_mxn").in("reservation_id", idsResv)
      : { data: [], error: null };
    if (errPagos) return { ok: false, error: `No se pudieron leer los pagos de la salida: ${errPagos.message}. La fecha no se movió.` };
    const pagos = (pagosRaw ?? []) as (PagoParaFuera & { reservation_id: string })[];
    const { data: libro, error: errLibro } = pagos.length
      ? await sb.from("reembolsos").select("payment_id").in("payment_id", pagos.map((p) => p.id)).in("estado", ["solicitado", "confirmado"])
      : { data: [], error: null };
    if (errLibro) return { ok: false, error: `No se pudo leer el libro de reembolsos: ${errLibro.message}. La fecha no se movió.` };
    const conLibro = new Set(((libro ?? []) as { payment_id: string }[]).map((r) => r.payment_id));
    const devueltas = idsResv.filter((id) => devueltoPorFuera(pagos.filter((p) => p.reservation_id === id), conLibro).cerrable);
    const mal = porQueNoSeMarcan({
      marcadas,
      pagadas: idsResv,
      devueltas,
      aviso: i.avisadoPorFuera ? { el: i.avisadoPorFuera.el, prueba: avisoPrueba } : null,
      hoy,
    });
    if (mal) return { ok: false, error: mal };
    for (const m of marcadas) {
      if (m.prueba != null && !rutaDePruebaValida(m.prueba)) return { ok: false, error: "El archivo de una respuesta no se subió bien: súbelo otra vez." };
    }
    marcadas = conPruebaDelAviso(marcadas, avisoPrueba);
    // Lo registrado a mano lleva el nombre de quien lo registró (lo exige la base).
    if (marcadas.length && !auth.quien) return { ok: false, error: "No se pudo identificar tu sesión: vuelve a entrar y reprograma otra vez." };
  }

  let encuesta = false;
  if (reservas.length) {
    const { count } = await sb.from("experience_feedback").select("id", { count: "exact", head: true }).in("reservation_id", reservas.map((r) => r.id));
    encuesta = (count ?? 0) > 0;
  }

  let responderHasta: string;
  try {
    responderHasta = plazoDeRespuesta(hoy, i.inicio);
  } catch (e) {
    return { ok: false, error: `No se pudo calcular el plazo para responder: ${(e as Error).message}` };
  }

  const { data: exp } = await sb.from("experiences").select("slug, data").eq("id", slot.experience_id).maybeSingle();
  const experiencia = experienceTitle((exp?.data ?? null) as Partial<Experience> | null, (exp?.slug as string) ?? "");
  const aInicio = `${i.inicio}T12:00:00.000Z`;
  const aFin = fin ? `${fin}T23:00:00.000Z` : null;
  // La fila como va a quedar: el texto del aviso sale de la misma función que
  // después lo arma para el correo y para la liga.
  const provisional: FilaCambio = {
    id: "",
    slot_id: slot.id,
    de_inicio: slot.starts_at,
    de_fin: slot.ends_at,
    de_etiqueta: slot.label ?? "",
    a_inicio: aInicio,
    a_fin: aFin,
    a_etiqueta: etiqueta,
    causa,
    motivo: i.motivo.trim(),
    aviso_at: avisoAt,
    aviso_canal: avisoCanal,
    aviso_prueba_path: avisoPrueba,
    documento_path: documento,
    responder_hasta: responderHasta,
    encuesta_enviada: encuesta,
    created_at: ahora.toISOString(),
  };
  const textoBase = textoDelAviso(datosDelAvisoDe(provisional, experiencia, causa === "imputable"));
  const respuestas = reservas.map((r) => {
    const conBonificacion = debeBonificacion(causa, clausulaDeReserva(r) != null);
    return {
      reservation_id: r.id,
      token: randomBytes(24).toString("base64url"),
      con_bonificacion: conBonificacion,
      aviso_huella: huellaDe(textoDelAviso(datosDelAvisoDe(provisional, experiencia, conBonificacion))),
    };
  });

  const { data: id, error } = await sb.rpc("reprogramar_salida", {
    p_slot: slot.id,
    p_a_inicio: aInicio,
    p_a_fin: aFin,
    p_a_etiqueta: etiqueta,
    p_causa: causa,
    p_fuerza_mayor: fuerzaMayor,
    p_documento: documento,
    p_motivo: i.motivo.trim(),
    p_aviso_at: avisoAt,
    p_aviso_canal: avisoCanal,
    p_aviso_prueba: avisoPrueba,
    p_aviso_texto: textoBase,
    p_aviso_huella: huellaDe(textoBase),
    p_responder_hasta: responderHasta,
    p_encuesta: encuesta,
    p_reabrir: !!i.reabrir,
    // La fecha para apartar en el espacio del grupo se recalcula hacia la fecha
    // nueva con la regla de siempre (dos semanas antes). La base sólo la
    // escribe si la salida ya tenía una.
    p_fecha_limite: fechaLimiteInicial(i.inicio, ahora),
    p_quien: auth.quien,
    p_respuestas: respuestas,
  });
  if (error || !id) {
    const falta = /reprogramar_salida|schema cache|PGRST202/i.test(error?.message ?? "");
    return {
      ok: false,
      error: falta
        ? "Falta aplicar la migración 0095 (cambio de fecha): la fecha no se movió."
        : `No se pudo reprogramar: ${error?.message ?? "sin respuesta de la base"}. La fecha no se movió.`,
    };
  }

  // El aviso sale el mismo día (D33 §7). Si un correo falla, el cambio ya está
  // escrito: se reenvía desde la cápsula.
  const cambio = await ultimoCambio(sb, slot.id);

  // Primero lo que ya se respondió por fuera; después el aviso, que sale sólo
  // a quien quedó «sin respuesta» (§10.3). Una marca que no se pueda escribir
  // no manda el aviso a esa reserva: se dice, y se anota a mano desde
  // «Cambio de fecha».
  let sinAnotar = 0;
  if (cambio && marcadas.length) {
    const { data: filas } = await sb
      .from("reprogramacion_respuestas")
      .select("id, reprogramacion_id, reservation_id, token, con_bonificacion, respuesta, respondio_at, canal, prueba_path, aviso_enviado_at, recordatorio_at")
      .eq("reprogramacion_id", cambio.id)
      .in("reservation_id", marcadas.map((m) => m.reservationId));
    const porReserva = new Map(((filas ?? []) as FilaRespuesta[]).map((f) => [f.reservation_id, f]));
    for (const m of marcadas) {
      const fila = porReserva.get(m.reservationId);
      const r = fila
        ? await registrarEleccion(sb, { fila, eleccion: m.eleccion, cuando: m.el === hoy ? ahora.toISOString() : mediodia(m.el), canal: m.canal, quien: auth.quien, prueba: m.prueba })
        : { ok: false as const, error: "sin fila" };
      if (!r.ok) {
        console.error("reprogramar / respuesta por fuera:", r.error);
        sinAnotar += 1;
      }
    }
  }
  const envio = cambio
    ? await mandarAvisos(sb, cambio, { excepto: new Set(marcadas.map((m) => m.reservationId)) })
    : { enviados: 0, sinCorreo: 0, fallidos: reservas.length };

  await avisarALaCasaSiEquipo(
    auth,
    slot.id,
    "reprogramacion",
    `Fecha nueva: ${i.inicio}${i.fin && i.fin !== i.inicio ? ` a ${i.fin}` : ""}. Causa: ${i.causa.tipo === "fuerza-mayor" ? `fuerza mayor (${i.causa.clase})` : i.causa.tipo}. ${reservas.length} reserva${reservas.length === 1 ? "" : "s"} pagada${reservas.length === 1 ? "" : "s"} con aviso.`,
  );
  revalidatePath("/caminante/admin/salidas");
  return { ok: true, reservas: reservas.length, ...envio, responderHasta, yaRespondieron: marcadas.length - sinAnotar, sinAnotar };
}

async function filaDeRespuesta(sb: ReturnType<typeof createSupabaseAdminClient>, id: string): Promise<FilaRespuesta | null> {
  const { data } = await sb
    .from("reprogramacion_respuestas")
    .select("id, reprogramacion_id, reservation_id, token, con_bonificacion, respuesta, respondio_at, canal, prueba_path, aviso_enviado_at, recordatorio_at")
    .eq("id", id)
    .maybeSingle();
  return (data as FilaRespuesta | null) ?? null;
}

/** La casa registra a mano lo que una persona contestó por fuera (D33 §5): fecha real, canal y archivo. */
export async function registrarRespuestaAMano(i: {
  respuestaId: string;
  eleccion: Eleccion;
  /** YYYY-MM-DD: el día en que la persona contestó. */
  el: string;
  canal: CanalAMano;
  prueba: string | null;
}): Promise<Ok<{ bonificacion: boolean }>> {
  const auth = await quienDevuelve();
  if (!auth.ok) return auth;
  // Lo registrado a mano lleva el nombre de quien lo registró (lo exige también la base).
  if (!auth.quien) return { ok: false, error: "No se pudo identificar tu sesión: vuelve a entrar y regístralo otra vez." };
  if (!esEleccion(i.eleccion) || !esCanalAMano(i.canal)) return { ok: false, error: "Revisa la respuesta y el canal." };
  const hoy = ymdCdmx(new Date());
  if (!YMD.test(i.el) || i.el > hoy) return { ok: false, error: "Pon el día en que la persona contestó (no puede ser futuro)." };
  if (i.prueba != null && !rutaDePruebaValida(i.prueba)) return { ok: false, error: "La prueba no se subió bien: súbela otra vez." };
  if (!i.prueba && (i.canal === "whatsapp" || i.canal === "correo")) {
    return { ok: false, error: "Sube la captura o el correo donde la persona lo dice: la aceptación es por escrito." };
  }
  const sb = createSupabaseAdminClient();
  if (!(await devuelveEnSalida(auth, await slotDeRespuesta(sb, i.respuestaId)))) return { ok: false, error: FUERA_DE_SU_ALCANCE };
  const fila = await filaDeRespuesta(sb, i.respuestaId);
  if (!fila) return { ok: false, error: "No se encontró esa reserva en el cambio de fecha." };
  const r = await registrarEleccion(sb, {
    fila,
    eleccion: i.eleccion,
    cuando: i.el === hoy ? new Date().toISOString() : mediodia(i.el),
    canal: i.canal,
    quien: auth.quien,
    prueba: i.prueba,
  });
  revalidatePath("/caminante/admin/salidas");
  return r;
}

/**
 * Un «sí voy» por escrito sustituye a una petición de devolución (legal, §5):
 * mientras no se haya devuelto el dinero ni pagado la bonificación. La
 * respuesta original no se edita; se añade el renglón que la sustituye, y la
 * bonificación que había nacido se cancela con la misma nota. Todo en una
 * transacción (`sustituir_devolucion_por_aceptacion`, 0096).
 *
 * Al revés —de «sí voy» a «quiero mi devolución»— no pasa por aquí: es una
 * cancelación de la persona y va por «Reembolsar o cancelar».
 */
export async function sustituirPorAceptacion(i: {
  respuestaId: string;
  /** YYYY-MM-DD: el día de su mensaje. */
  el: string;
  canal: CanalEscrito;
  prueba: string | null;
  nota: string;
}): Promise<Ok> {
  const auth = await quienDevuelve();
  if (!auth.ok) return auth;
  if (!auth.quien) return { ok: false, error: "No se pudo identificar tu sesión: vuelve a entrar y regístralo otra vez." };
  if (!esCanalEscrito(i.canal)) return { ok: false, error: "Hace falta su mensaje por escrito: elige por dónde lo mandó." };
  const hoy = ymdCdmx(new Date());
  if (!YMD.test(i.el) || i.el > hoy) return { ok: false, error: "Pon el día de su mensaje (no puede ser futuro)." };
  if (!i.prueba || !rutaDePruebaValida(i.prueba)) return { ok: false, error: "Sube la captura o el correo donde dice que sí va: sin su mensaje por escrito no se sustituye." };

  const sb = createSupabaseAdminClient();
  if (!(await devuelveEnSalida(auth, await slotDeRespuesta(sb, i.respuestaId)))) return { ok: false, error: FUERA_DE_SU_ALCANCE };
  const { data: id, error } = await sb.rpc("sustituir_devolucion_por_aceptacion", {
    p_respuesta: i.respuestaId,
    p_recibida_at: i.el === hoy ? new Date().toISOString() : mediodia(i.el),
    p_canal: i.canal,
    p_prueba: i.prueba,
    p_quien: auth.quien,
    p_nota: notaDeSustitucion(i.el, i.canal, (i.nota || "").slice(0, 500)),
  });
  if (error || !id) {
    const falta = /sustituir_devolucion_por_aceptacion|schema cache|PGRST202/i.test(error?.message ?? "");
    return {
      ok: false,
      error: falta
        ? "Falta aplicar la migración 0096: no se cambió nada."
        : `No se pudo registrar: ${error?.message ?? "sin respuesta de la base"} No se cambió nada.`,
    };
  }
  revalidatePath("/caminante/admin/salidas");
  revalidatePath("/caminante/admin/pagos");
  return { ok: true };
}

/** Vuelve a mandarle el aviso a una persona que no ha respondido. */
export async function reenviarAvisoDeCambio(respuestaId: string): Promise<Ok> {
  const auth = await quienDevuelve();
  if (!auth.ok) return auth;
  const sb = createSupabaseAdminClient();
  if (!(await devuelveEnSalida(auth, await slotDeRespuesta(sb, respuestaId)))) return { ok: false, error: FUERA_DE_SU_ALCANCE };
  const fila = await filaDeRespuesta(sb, respuestaId);
  if (!fila) return { ok: false, error: "No se encontró esa reserva en el cambio de fecha." };
  if (fila.respuesta) return { ok: false, error: "Esa persona ya respondió." };
  const { data: slotDe } = await sb.from("slot_reprogramaciones").select("slot_id").eq("id", fila.reprogramacion_id).maybeSingle();
  const cambio = slotDe?.slot_id ? await ultimoCambio(sb, slotDe.slot_id as string) : null;
  if (!cambio || cambio.id !== fila.reprogramacion_id) return { ok: false, error: "La fecha volvió a cambiar: ese aviso ya no es el vigente." };
  // A petición de quien reservó (D33 §12) no hay aviso de «elige»: a quien no
  // respondió ya se le escribió que su grupo cambió y que va su devolución.
  if (cambio.causa === "peticion-cliente") return { ok: false, error: "Este cambio lo pidió el grupo: a esta persona ya se le avisó que va su devolución. Si te dice por escrito que sí va, regístralo con «Registrar su respuesta»." };
  const r = await mandarAvisos(sb, cambio, { soloRespuestaId: fila.id });
  revalidatePath("/caminante/admin/salidas");
  if (r.sinCorreo) return { ok: false, error: "Esa persona no tiene correo: mándale su liga por WhatsApp." };
  if (!r.enviados) return { ok: false, error: "No se pudo mandar el correo. Inténtalo otra vez o mándale su liga." };
  return { ok: true };
}

/**
 * LA LIGA DE LA PERSONA — /caminante/cambio-de-fecha/<token>. Pública: el
 * token es la llave. Sólo por formulario (nunca al abrir la liga: un lector de
 * correo que precarga enlaces no puede aceptar por nadie).
 */
export async function responderCambio(formData: FormData): Promise<void> {
  const token = cleanCambioToken(formData.get("token"));
  const eleccion = formData.get("eleccion");
  if (!token) redirect("/caminante");
  const destino = `/caminante/cambio-de-fecha/${token}`;
  if (!esEleccion(eleccion)) redirect(destino);

  const sb = createSupabaseAdminClient();
  const { data } = await sb
    .from("reprogramacion_respuestas")
    .select("id, reprogramacion_id, reservation_id, token, con_bonificacion, respuesta, respondio_at, canal, prueba_path, aviso_enviado_at, recordatorio_at")
    .eq("token", token)
    .maybeSingle();
  const fila = data as FilaRespuesta | null;
  if (!fila) redirect("/caminante");
  // Ya respondió: la página lo dice; no hay nada que cambiar.
  if (fila.respuesta) redirect(destino);

  const r = await registrarEleccion(sb, { fila, eleccion, cuando: new Date().toISOString(), canal: "liga", quien: null, prueba: null });
  revalidatePath("/caminante/admin/salidas");
  redirect(r.ok ? destino : `${destino}?error=${encodeURIComponent(r.error)}`);
}
