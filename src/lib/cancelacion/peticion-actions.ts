"use server";

// EL CAMBIO DE FECHA QUE PIDE QUIEN RESERVÓ (D33 §12 de legal, migración 0099).
//
// Aquí se pregunta ANTES: registrar la petición NO mueve la fecha. Cada
// reserva pagada responde (por su liga, o la casa anota lo que contestó por
// fuera con su archivo) y la casa confirma con las respuestas a la vista.
// Tampoco se mueve dinero aquí: si el grupo cambia sin alguien, esa persona
// queda con su devolución del 100 % apuntada y la casa la confirma en
// «Reembolsar o cancelar» (regla `cambio-fecha`).
//
// Quién puede: la misma puerta que reprogramar y devolver
// (`lib/auth/devoluciones.ts`).

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { avisarALaCasaSiEquipo, devuelveEnSalida, FUERA_DE_SU_ALCANCE, quienDevuelve } from "@/lib/auth/devoluciones";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ymdCdmx } from "@/lib/cancelacion/politica";
import { ESTADOS_PAGADOS } from "@/lib/cancelacion/cupo-servidor";
import { cleanCambioToken, esCanalAMano, esCanalEscrito, plazoDeRespuesta, rutaDePruebaValida, type CanalAMano } from "@/lib/cancelacion/cambio-fecha";
import { fechaLimiteInicial } from "@/lib/grupo/salida-privada";
import {
  cuentaDeLaPeticion,
  faltaSuRespuesta,
  esCanalPeticion,
  esRespuestaPeticion,
  faltaParaLaPeticion,
  motivoDeLaPeticion,
  opcionesDeLaCasa,
  type CanalPeticion,
  type RespuestaPeticion,
} from "@/lib/cancelacion/peticion";
import {
  datosDeLaPeticionDe,
  huellaDeLaPeticion,
  mandarAcuse,
  mandarAvisosDePeticion,
  mandarCierre,
  nuevoToken,
  peticionPorId,
  registrarRespuestaDePeticion,
  reservasDePeticion,
} from "@/lib/cancelacion/peticion-servidor";

type Ok<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const YMD = /^\d{4}-\d{2}-\d{2}$/;
/** Mediodía de CDMX de ese día: una fecha capturada sin hora no debe brincar de día en ninguna zona. */
const mediodia = (ymd: string): string => `${ymd}T12:00:00-06:00`;
const FALTA_0099 = "Falta aplicar la migración 0099 (cambio de fecha a petición): no se cambió nada.";
const esFalta0099 = (m: string | undefined) => /peticion_cambio|peticiones_cambio|peticion_ligas|peticion_respuestas|schema cache|PGRST202|PGRST205/i.test(m ?? "");

export type EntradaPeticion = {
  slotId: string;
  /** La fecha que se pide. YYYY-MM-DD */
  inicio: string;
  fin: string | null;
  etiqueta: string;
  /** La reserva pagada de quien lo pidió. */
  pidio: string;
  /** El día REAL de la petición, por dónde llegó y el archivo donde lo pide por escrito. */
  peticionEl: string;
  canal: CanalPeticion;
  prueba: string | null;
  /**
   * Las demás personas que ya respondieron por fuera, una por una. Sin archivo
   * propio se guarda el de la petición (la misma captura del grupo).
   */
  yaRespondieron: { reservationId: string; respuesta: RespuestaPeticion; el: string; canal: CanalAMano; prueba: string | null }[];
};

/**
 * Registra la petición y manda el aviso a quien falta por responder.
 * ⚠️ NO mueve la fecha.
 */
export async function registrarPeticion(
  i: EntradaPeticion,
): Promise<Ok<{ reservas: number; porResponder: number; enviados: number; sinCorreo: number; fallidos: number; responderHasta: string; todasAceptan: boolean }>> {
  const auth = await quienDevuelve();
  if (!auth.ok) return auth;
  if (!(await devuelveEnSalida(auth, i.slotId))) return { ok: false, error: FUERA_DE_SU_ALCANCE };
  if (!auth.quien) return { ok: false, error: "No se pudo identificar tu sesión: vuelve a entrar y regístrala otra vez." };
  const sb = createSupabaseAdminClient();

  const { data: s } = await sb.from("experience_slots").select("id, status, starts_at, ends_at, visibility, experience_id").eq("id", i.slotId).maybeSingle();
  const slot = s as { id: string; status: string; starts_at: string | null; ends_at: string | null; visibility: string | null; experience_id: string } | null;
  if (!slot) return { ok: false, error: "No se encontró esa salida." };
  if (slot.status === "cancelled") return { ok: false, error: "Esa salida está cancelada." };
  if (!slot.starts_at) return { ok: false, error: "Esa salida no tiene fecha: pónsela desde «Editar cupo y fechas»." };
  // Salida pública: legal pide además cerrar la venta mientras la petición
  // está abierta (§12.5), y esa puerta todavía no existe en las cuatro vías
  // de cobro. Se dice en vez de dejarlo a medias.
  if ((slot.visibility ?? "public") !== "private") {
    return { ok: false, error: "Por ahora el cambio a petición de quien reservó sólo está para grupos privados. En una salida pública hay que cerrar la venta mientras se pregunta, y eso todavía no está construido." };
  }
  // Operadora externa: sólo con su «sí» por escrito (§12.6); todavía no se pide aquí.
  const { data: exp } = await sb.from("experiences").select("operator_id").eq("id", slot.experience_id).maybeSingle();
  const operatorId = (exp as { operator_id?: string | null } | null)?.operator_id ?? null;
  if (operatorId) {
    const { data: op } = await sb.from("operators").select("propia").eq("id", operatorId).maybeSingle();
    if ((op as { propia?: boolean | null } | null)?.propia !== true) {
      return { ok: false, error: "Esa salida es de una operadora externa: el cambio a petición necesita además su «sí» por escrito, y eso todavía no se registra aquí." };
    }
  }

  const ahora = new Date();
  const hoy = ymdCdmx(ahora);
  const fin = i.fin && i.fin.trim() ? i.fin.trim() : null;
  if (fin && !YMD.test(fin)) return { ok: false, error: "La fecha de fin no se entiende." };
  const inicioActual = ymdCdmx(slot.starts_at);
  const faltan = faltaParaLaPeticion({
    inicio: i.inicio,
    fin,
    inicioActual,
    finActual: slot.ends_at ? ymdCdmx(slot.ends_at) : null,
    etiqueta: i.etiqueta ?? "",
    pidio: i.pidio,
    peticionEl: i.peticionEl,
    hayPrueba: !!i.prueba,
    hoy,
  });
  if (faltan.length) return { ok: false, error: `Falta: ${faltan.join(" · ")}.` };
  if (!esCanalPeticion(i.canal)) return { ok: false, error: "La petición es por escrito: elige por dónde llegó." };
  if (!rutaDePruebaValida(i.prueba)) return { ok: false, error: "El archivo de la petición no se subió bien: súbelo otra vez." };

  const { data: rs, error: errRs } = await sb.from("reservations").select("id").eq("slot_id", slot.id).in("status", [...ESTADOS_PAGADOS]);
  if (errRs) return { ok: false, error: `No se pudieron leer las reservas de la salida: ${errRs.message}.` };
  const pagadas = ((rs ?? []) as { id: string }[]).map((r) => r.id);
  if (!pagadas.includes(i.pidio)) return { ok: false, error: "Quien pide el cambio tiene que tener una reserva pagada en esa salida." };

  // Lo que ya contestaron las demás, una por una.
  const vistas = new Set<string>([i.pidio]);
  const otras: { reservation_id: string; respuesta: RespuestaPeticion; respondio_at: string; canal: string; prueba_path: string }[] = [];
  for (const m of i.yaRespondieron ?? []) {
    if (!pagadas.includes(m.reservationId)) return { ok: false, error: "Una de las respuestas no es de una reserva pagada de esa salida: recarga la página." };
    if (vistas.has(m.reservationId)) return { ok: false, error: "Una reserva viene marcada dos veces." };
    vistas.add(m.reservationId);
    if (!esRespuestaPeticion(m.respuesta) || !esCanalAMano(m.canal)) return { ok: false, error: "Revisa la respuesta y el canal de cada persona." };
    if (!YMD.test(m.el) || m.el > hoy) return { ok: false, error: "El día en que respondió cada persona no puede ser futuro." };
    // «Sí voy» es por escrito (§12.3). «No puedo» se anota como llegue.
    if (m.respuesta === "acepta" && !esCanalEscrito(m.canal)) return { ok: false, error: "La aceptación es por escrito: una llamada no alcanza. Que te lo mande por WhatsApp o correo." };
    if (m.prueba != null && !rutaDePruebaValida(m.prueba)) return { ok: false, error: "El archivo de una respuesta no se subió bien: súbelo otra vez." };
    otras.push({
      reservation_id: m.reservationId,
      respuesta: m.respuesta,
      respondio_at: m.el === hoy ? ahora.toISOString() : mediodia(m.el),
      canal: m.canal,
      // Sin archivo propio: el de la petición, donde se ve la conversación.
      prueba_path: m.prueba ?? i.prueba,
    });
  }

  // El plazo (§12.4, como en §7): 5 días hábiles, o la víspera de la fecha que
  // llegue primero —la que tiene o la que se pide—.
  let responderHasta: string;
  try {
    responderHasta = plazoDeRespuesta(hoy, i.inicio < inicioActual ? i.inicio : inicioActual);
  } catch (e) {
    return { ok: false, error: `No se pudo calcular el plazo para responder: ${(e as Error).message}` };
  }

  const aInicio = `${i.inicio}T12:00:00.000Z`;
  const aFin = fin ? `${fin}T23:00:00.000Z` : null;
  const { datos } = await datosDeLaPeticionDe(sb, {
    slot_id: slot.id,
    de_inicio: slot.starts_at,
    de_fin: slot.ends_at,
    a_inicio: aInicio,
    a_fin: aFin,
    privada: true,
    pidio_reservation_id: i.pidio,
    responder_hasta: responderHasta,
  });
  const { texto, huella } = huellaDeLaPeticion(datos);

  const { data: id, error } = await sb.rpc("registrar_peticion_cambio", {
    p_slot: slot.id,
    p_a_inicio: aInicio,
    p_a_fin: aFin,
    p_a_etiqueta: i.etiqueta.trim(),
    p_pidio: i.pidio,
    p_peticion_at: i.peticionEl === hoy ? ahora.toISOString() : mediodia(i.peticionEl),
    p_peticion_canal: i.canal,
    p_peticion_prueba: i.prueba,
    p_aviso_texto: texto,
    p_aviso_huella: huella,
    p_responder_hasta: responderHasta,
    p_quien: auth.quien,
    p_ligas: pagadas.map((reservation_id) => ({ reservation_id, token: nuevoToken() })),
    p_respuestas: otras,
  });
  if (error || !id) {
    const m = error?.message ?? "";
    return {
      ok: false,
      error: esFalta0099(m)
        ? FALTA_0099
        : /slot_peticiones_cambio_una_abierta/.test(m)
          ? "Esa salida ya tiene una petición de cambio abierta: ciérrala antes de registrar otra."
          : `No se pudo registrar la petición: ${m || "sin respuesta de la base"}. La fecha no se movió.`,
    };
  }

  const x = await peticionPorId(sb, id as string);
  let envio = { enviados: 0, sinCorreo: 0, fallidos: 0 };
  let todasAceptan = false;
  let porResponder = pagadas.length - 1;
  if (x) {
    await mandarAcuse(sb, x);
    // A quien le falta responder: quien no ha dicho nada y quien sólo tiene
    // anotado un «no puedo» de antes del aviso (§12.8 a).
    const antes = await reservasDePeticion(sb, x);
    porResponder = antes.filter(faltaSuRespuesta).length;
    todasAceptan = cuentaDeLaPeticion(antes).todasAceptan;
    envio = await mandarAvisosDePeticion(sb, x);
  }
  await avisarALaCasaSiEquipo(
    auth,
    slot.id,
    "reprogramacion",
    `Petición de cambio de fecha registrada (a petición de quien reservó): se pide el ${i.inicio}${fin && fin !== i.inicio ? ` a ${fin}` : ""}. La fecha NO se movió: falta que respondan las reservas pagadas y que se confirme.`,
  );
  revalidatePath("/caminante/admin/salidas");
  return { ok: true, reservas: pagadas.length, porResponder, ...envio, responderHasta, todasAceptan };
}

/** La petición y su salida, con el alcance comprobado. */
async function peticionAlAlcance(peticionId: string) {
  const auth = await quienDevuelve();
  if (!auth.ok) return auth;
  const sb = createSupabaseAdminClient();
  const x = await peticionPorId(sb, peticionId);
  if (!x) return { ok: false as const, error: "No se encontró esa petición de cambio de fecha." };
  if (!(await devuelveEnSalida(auth, x.slot_id))) return { ok: false as const, error: FUERA_DE_SU_ALCANCE };
  return { ok: true as const, auth, sb, x };
}

/** La casa anota lo que una persona contestó por fuera: día real, canal y archivo. */
export async function registrarRespuestaDePeticionAMano(i: {
  peticionId: string;
  reservationId: string;
  respuesta: RespuestaPeticion;
  /** YYYY-MM-DD */
  el: string;
  canal: CanalAMano;
  prueba: string | null;
}): Promise<Ok<{ informada: boolean }>> {
  const c = await peticionAlAlcance(i.peticionId);
  if (!c.ok) return c;
  if (!c.auth.quien) return { ok: false, error: "No se pudo identificar tu sesión: vuelve a entrar y regístralo otra vez." };
  if (!esRespuestaPeticion(i.respuesta) || !esCanalAMano(i.canal)) return { ok: false, error: "Revisa la respuesta y el canal." };
  const hoy = ymdCdmx(new Date());
  if (!YMD.test(i.el) || i.el > hoy) return { ok: false, error: "Pon el día en que la persona contestó (no puede ser futuro)." };
  if (i.respuesta === "acepta" && !esCanalEscrito(i.canal)) return { ok: false, error: "La aceptación es por escrito: una llamada no alcanza. Que te lo mande por WhatsApp o correo." };
  if (i.prueba != null && !rutaDePruebaValida(i.prueba)) return { ok: false, error: "El archivo no se subió bien: súbelo otra vez." };
  // El «sí» es por escrito y con archivo. Un «no puedo» se anota como llegue:
  // si no es por escrito, con archivo y posterior al aviso, la base lo guarda
  // como «anotado» y a esa persona se le sigue preguntando (§12.8 a).
  if (!i.prueba && i.respuesta === "acepta") return { ok: false, error: "Sube la captura o el correo donde la persona dice que sí va." };
  const r = await registrarRespuestaDePeticion(c.sb, {
    peticionId: c.x.id,
    reservationId: i.reservationId,
    respuesta: i.respuesta,
    cuando: i.el === hoy ? new Date().toISOString() : mediodia(i.el),
    canal: i.canal,
    quien: c.auth.quien,
    prueba: i.prueba,
  });
  revalidatePath("/caminante/admin/salidas");
  return r;
}

/** Vuelve a mandarle el aviso a una persona que no ha respondido. */
export async function reenviarAvisoDePeticion(peticionId: string, reservationId: string): Promise<Ok> {
  const c = await peticionAlAlcance(peticionId);
  if (!c.ok) return c;
  if (c.x.estado !== "abierta") return { ok: false, error: "Esa petición ya se cerró." };
  const r = await mandarAvisosDePeticion(c.sb, c.x, { soloReservationId: reservationId });
  revalidatePath("/caminante/admin/salidas");
  if (r.sinCorreo) return { ok: false, error: "Esa persona no tiene correo: mándale su liga por WhatsApp." };
  if (!r.enviados) return { ok: false, error: "No se pudo mandar el correo (o esa persona ya respondió). Inténtalo otra vez o mándale su liga." };
  return { ok: true };
}

/**
 * CONFIRMAR: aquí se mueve la fecha. Con todas las reservas pagadas en «acepta»
 * no hay dinero de por medio. `sinEllas` (sólo grupo privado): el grupo cambia
 * sin quien dijo «no puedo» o no respondió; a esas reservas les queda apuntada
 * su devolución del 100 % (y el 20 % a quien no respondió), que la casa
 * confirma en «Reembolsar o cancelar».
 */
export async function confirmarPeticion(i: { peticionId: string; sinEllas: boolean }): Promise<Ok<{ van: number; salen: number; enviados: number; sinCorreo: number; fallidos: number }>> {
  const c = await peticionAlAlcance(i.peticionId);
  if (!c.ok) return c;
  const { sb, x, auth } = c;
  if (!auth.quien) return { ok: false, error: "No se pudo identificar tu sesión: vuelve a entrar y confírmalo otra vez." };
  if (x.estado !== "abierta") return { ok: false, error: "Esa petición ya se cerró." };

  const ahora = new Date();
  const inicio = ymdCdmx(x.a_inicio);
  if (inicio <= ymdCdmx(ahora)) return { ok: false, error: "La fecha que se pidió ya llegó o ya pasó: cierra la petición con «La fecha se queda» y, si hace falta, registra otra." };

  // La foto de ANTES: de aquí salen los correos, y es lo que la base vuelve a comprobar.
  const reservas = await reservasDePeticion(sb, x);
  const cuenta = cuentaDeLaPeticion(reservas);
  const puede = opcionesDeLaCasa(cuenta, x.privada, reservas.some((r) => r.pidio && r.respuesta === "acepta"));
  if (!puede.confirmar && !puede.cambiarSinEllas) return { ok: false, error: puede.porQueNo ?? "No se puede confirmar todavía." };
  if (!cuenta.todasAceptan) {
    if (!i.sinEllas) return { ok: false, error: "No todas las reservas pagadas han aceptado: la fecha no se mueve. Si el grupo decide cambiar sin esas personas, usa «Cambiar sin esas personas»." };
    if (!puede.cambiarSinEllas) return { ok: false, error: puede.porQueNo ?? "No se puede cambiar sin esas personas." };
  }

  const { datos } = await datosDeLaPeticionDe(sb, x);
  const { data: id, error } = await sb.rpc("confirmar_peticion_cambio", {
    p_peticion: x.id,
    p_sin_ellas: !cuenta.todasAceptan,
    p_motivo: motivoDeLaPeticion(datos.quienPidio),
    p_fecha_limite: fechaLimiteInicial(inicio, ahora),
    p_quien: auth.quien,
    p_tokens: reservas.map((r) => ({ reservation_id: r.reservationId, token: nuevoToken() })),
  });
  if (error || !id) {
    const m = error?.message ?? "";
    return { ok: false, error: esFalta0099(m) ? FALTA_0099 : `No se pudo confirmar: ${m || "sin respuesta de la base"} La fecha no se movió.` };
  }

  const envio = await mandarCierre(sb, x, reservas, "confirmada");
  const salen = cuenta.noPueden + cuenta.sinRespuesta;
  await avisarALaCasaSiEquipo(
    auth,
    x.slot_id,
    "reprogramacion",
    `Cambio de fecha confirmado a petición de quien reservó: ${datos.fechaAnterior} → ${datos.fechaNueva}. ${cuenta.aceptan} ${cuenta.aceptan === 1 ? "reserva va" : "reservas van"}.${salen ? ` ${salen} ${salen === 1 ? "sale" : "salen"} del grupo con su devolución del 100 % por confirmar en «Reembolsar o cancelar».` : ""}`,
    salen ? cuenta.sinEllas.devoluciones + cuenta.sinEllas.bonificaciones : null,
  );
  revalidatePath("/caminante/admin/salidas");
  return { ok: true, van: cuenta.aceptan, salen, ...envio };
}

/** La fecha se queda: se cierra la petición y se le avisa a cada reserva pagada. */
export async function cerrarPeticionSinCambio(peticionId: string): Promise<Ok<{ enviados: number; sinCorreo: number; fallidos: number }>> {
  const c = await peticionAlAlcance(peticionId);
  if (!c.ok) return c;
  const { sb, x, auth } = c;
  if (x.estado !== "abierta") return { ok: false, error: "Esa petición ya se cerró." };
  const reservas = await reservasDePeticion(sb, x);
  const { error } = await sb.rpc("cerrar_peticion_sin_cambio", { p_peticion: x.id, p_quien: auth.quien });
  if (error) return { ok: false, error: esFalta0099(error.message) ? FALTA_0099 : `No se pudo cerrar: ${error.message}` };
  const envio = await mandarCierre(sb, x, reservas, "sin-cambio");
  await avisarALaCasaSiEquipo(auth, x.slot_id, "reprogramacion", "Petición de cambio de fecha cerrada: la fecha se queda como estaba.");
  revalidatePath("/caminante/admin/salidas");
  return { ok: true, ...envio };
}

/**
 * LA LIGA DE LA PERSONA — /caminante/cambio-de-fecha/<token>, cuando el token
 * es de una petición. Pública: el token es la llave. Sólo por formulario.
 */
export async function responderPeticion(formData: FormData): Promise<void> {
  const token = cleanCambioToken(formData.get("token"));
  const respuesta = formData.get("respuesta");
  if (!token) redirect("/caminante");
  const destino = `/caminante/cambio-de-fecha/${token}`;
  if (!esRespuestaPeticion(respuesta)) redirect(destino);

  const sb = createSupabaseAdminClient();
  const { data: l } = await sb.from("peticion_ligas").select("peticion_id, reservation_id").eq("token", token).maybeSingle();
  if (!l) redirect("/caminante");
  const r = await registrarRespuestaDePeticion(sb, {
    peticionId: l.peticion_id as string,
    reservationId: l.reservation_id as string,
    respuesta,
    cuando: new Date().toISOString(),
    canal: "liga",
    quien: null,
    prueba: null,
  });
  revalidatePath("/caminante/admin/salidas");
  redirect(r.ok ? destino : `${destino}?error=${encodeURIComponent(r.error)}`);
}
