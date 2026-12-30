import "server-only";

// CAMBIO DE FECHA (D33 de legal) — lo que toca la base y manda correo.
// Las reglas y los textos viven en `cambio-fecha.ts` (puro).
//
// ⚠️ Todo tolera que la 0095 no esté aplicada: sin las tablas no hay cambio de
// fecha que leer, y las pantallas que preguntan siguen como estaban.

import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { experienceTitle } from "@/lib/admin/queries";
import { sendViaResend } from "@/lib/email/resend";
import { esc, firstName, p, shell } from "@/lib/payments/email-reembolso";
import { contactoDeVenta, type ContactoDeVenta } from "@/lib/payments/pago-loader";
import { crearBonificaciones } from "@/lib/cancelacion/bonificaciones";
import { notifyCambioDeFecha } from "@/lib/notifications/notify-admin";
import { diasNaturales, sumarDiasHabiles, ymdCdmx } from "@/lib/cancelacion/politica";
import {
  ASUNTO_AVISO,
  ASUNTO_RECORDATORIO,
  BOTON_DEVOLUCION,
  BOTON_VOY,
  devolucionVencida,
  diaConAnio,
  fechaDeSalida,
  renglonesDelAviso,
  textoDelAviso,
  urlDeCambio,
  type CanalAMano,
  type CausaCambio,
  type DatosDelAviso,
  type Eleccion,
} from "@/lib/cancelacion/cambio-fecha";
import type { Experience } from "@/lib/experiences/types";

export const huellaDe = (texto: string): string => createHash("sha256").update(texto, "utf8").digest("hex");

export type FilaCambio = {
  id: string;
  slot_id: string;
  de_inicio: string;
  de_fin: string | null;
  de_etiqueta: string;
  a_inicio: string;
  a_fin: string | null;
  a_etiqueta: string;
  causa: CausaCambio;
  motivo: string;
  aviso_at: string;
  aviso_canal: string;
  aviso_prueba_path: string | null;
  documento_path: string | null;
  responder_hasta: string;
  encuesta_enviada: boolean;
  created_at: string;
};

export type FilaRespuesta = {
  id: string;
  reprogramacion_id: string;
  reservation_id: string;
  token: string;
  con_bonificacion: boolean;
  respuesta: Eleccion | null;
  respondio_at: string | null;
  canal: string | null;
  prueba_path: string | null;
  aviso_enviado_at: string | null;
  recordatorio_at: string | null;
  /**
   * Había pedido su devolución y después dijo por escrito que sí va (0096).
   * Donde viene, `respuesta` YA es `acepta`: es la que rige. La fila original
   * de la base sigue diciendo `devolucion`.
   */
  sustituida?: { el: string; canal: string; prueba: string } | null;
};

const COLS_CAMBIO =
  "id, slot_id, de_inicio, de_fin, de_etiqueta, a_inicio, a_fin, a_etiqueta, causa, motivo, aviso_at, aviso_canal, aviso_prueba_path, documento_path, responder_hasta, encuesta_enviada, created_at";
const COLS_RESPUESTA =
  "id, reprogramacion_id, reservation_id, token, con_bonificacion, respuesta, respondio_at, canal, prueba_path, aviso_enviado_at, recordatorio_at";

/**
 * La respuesta que RIGE de cada fila: la suya, salvo que un «sí voy» por
 * escrito haya sustituido a su petición de devolución (legal, §5; 0096). Todo
 * lo que decide algo —a quién se le propone el 100 %, quién cuenta como lugar,
 * qué ve la persona— lee las filas por aquí. Antes de la 0096 no hay tabla y
 * las filas pasan tal cual.
 */
export async function conSustituciones<T extends { id: string; respuesta: Eleccion | null }>(
  sb: SupabaseClient,
  filas: T[],
): Promise<(T & { sustituida: { el: string; canal: string; prueba: string } | null })[]> {
  const pidieron = filas.filter((f) => f.respuesta === "devolucion").map((f) => f.id);
  const porRespuesta = new Map<string, { el: string; canal: string; prueba: string }>();
  if (pidieron.length) {
    const { data, error } = await sb.from("reprogramacion_sustituciones").select("respuesta_id, recibida_at, canal, prueba_path").in("respuesta_id", pidieron);
    if (!error) {
      for (const x of (data ?? []) as { respuesta_id: string; recibida_at: string; canal: string; prueba_path: string }[]) {
        porRespuesta.set(x.respuesta_id, { el: ymdCdmx(x.recibida_at), canal: x.canal, prueba: x.prueba_path });
      }
    }
  }
  return filas.map((f) => {
    const x = porRespuesta.get(f.id) ?? null;
    return x ? { ...f, respuesta: "acepta" as const, sustituida: x } : { ...f, sustituida: null };
  });
}

/** El último cambio de fecha de cada salida: es el que rige. Vacío antes de la 0095. */
export async function ultimosCambios(sb: SupabaseClient, slotIds: string[]): Promise<Map<string, FilaCambio>> {
  const out = new Map<string, FilaCambio>();
  if (!slotIds.length) return out;
  const { data, error } = await sb.from("slot_reprogramaciones").select(COLS_CAMBIO).in("slot_id", slotIds).order("created_at", { ascending: false });
  if (error || !data) return out;
  for (const f of data as FilaCambio[]) if (!out.has(f.slot_id)) out.set(f.slot_id, f);
  return out;
}

export const ultimoCambio = async (sb: SupabaseClient, slotId: string): Promise<FilaCambio | null> =>
  (await ultimosCambios(sb, [slotId])).get(slotId) ?? null;

/**
 * El cambio de fecha que le toca a una reserva: el último de su salida, y la
 * fila de ESTA reserva en él. `respuesta` null = la reserva se pagó después del
 * cambio (compró ya la fecha nueva) y no tiene nada que elegir.
 */
export async function cambioDeReserva(
  sb: SupabaseClient,
  reservationId: string,
  slotId: string | null,
): Promise<{ cambio: FilaCambio; respuesta: FilaRespuesta | null } | null> {
  if (!slotId) return null;
  const cambio = await ultimoCambio(sb, slotId);
  if (!cambio) return null;
  const { data } = await sb
    .from("reprogramacion_respuestas")
    .select(COLS_RESPUESTA)
    .eq("reprogramacion_id", cambio.id)
    .eq("reservation_id", reservationId)
    .maybeSingle();
  const [respuesta] = data ? await conSustituciones(sb, [data as FilaRespuesta]) : [null];
  return { cambio, respuesta };
}

/** ¿A esta reserva se le devuelve por la regla `cambio-fecha`? Mientras no haya aceptado la fecha nueva, la pida cuando la pida. */
export const devuelvePorCambio = (c: { respuesta: FilaRespuesta | null } | null): c is { cambio: FilaCambio; respuesta: FilaRespuesta } =>
  !!c && !!c.respuesta && c.respuesta.respuesta !== "acepta";

export const fechaAnteriorDe = (c: FilaCambio): string => fechaDeSalida(ymdCdmx(c.de_inicio), c.de_fin ? ymdCdmx(c.de_fin) : null);
export const fechaNuevaDe = (c: FilaCambio): string => fechaDeSalida(ymdCdmx(c.a_inicio), c.a_fin ? ymdCdmx(c.a_fin) : null);

/** Lo que el aviso dice, a partir de la fila guardada. `avisadoEl` sólo si el aviso se dio antes y por fuera. */
export function datosDelAvisoDe(c: FilaCambio, experiencia: string, conBonificacion: boolean): DatosDelAviso {
  const avisoDia = ymdCdmx(c.aviso_at);
  return {
    experiencia,
    fechaAnterior: fechaAnteriorDe(c),
    fechaNueva: fechaNuevaDe(c),
    motivo: c.motivo,
    fechaLimite: diaConAnio(c.responder_hasta),
    conBonificacion,
    encuestaEnviada: c.encuesta_enviada,
    // «Como te avisamos el…» sólo si el aviso se dio antes de este registro o por otro canal.
    avisadoEl: c.aviso_canal !== "correo" || avisoDia < ymdCdmx(c.created_at) ? diaConAnio(avisoDia) : null,
  };
}

async function tituloDeSalida(sb: SupabaseClient, slotId: string): Promise<{ experiencia: string; experienceId: string | null }> {
  const { data: slot } = await sb.from("experience_slots").select("experience_id").eq("id", slotId).maybeSingle();
  if (!slot?.experience_id) return { experiencia: "tu experiencia", experienceId: null };
  const { data: exp } = await sb.from("experiences").select("slug, data").eq("id", slot.experience_id as string).maybeSingle();
  return {
    experiencia: experienceTitle((exp?.data ?? null) as Partial<Experience> | null, (exp?.slug as string) ?? "tu experiencia"),
    experienceId: slot.experience_id as string,
  };
}

// ── El correo ────────────────────────────────────────────────────────────────

const negritas = (s: string): string => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const FUENTE = "font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;";
const boton = (href: string, texto: string, lleno: boolean) =>
  `<a href="${href}" style="display:inline-block;margin:0 8px 10px 0;padding:13px 22px;border-radius:999px;font-size:15px;font-weight:600;text-decoration:none;${
    lleno ? "background:#ff5d36;color:#ffffff;border:1px solid #ff5d36;" : "background:#ffffff;color:#3e4836;border:1px solid #d4cec6;"
  }">${esc(texto)}</a>`;

/** El aviso (o su recordatorio: mismo correo, otro asunto), para UNA reserva. */
export async function correoDeAviso(i: { to: string; nombre: string | null; datos: DatosDelAviso; token: string; recordatorio?: boolean }): Promise<boolean> {
  const r = renglonesDelAviso(i.datos);
  const url = urlDeCambio(i.token);
  const html = shell(
    p(`Hola, ${esc(firstName(i.nombre))}:`) +
      r.antes.map((t) => p(negritas(t))).join("") +
      `<tr><td style="padding:0 36px 8px;${FUENTE}"><ul style="margin:0 0 10px;padding-left:20px;font-size:16px;line-height:1.6;color:#3e4836;">${r.opciones.map((o) => `<li style="margin-bottom:8px;">${negritas(o)}</li>`).join("")}</ul></td></tr>` +
      p(negritas(r.cierre)) +
      `<tr><td style="padding:4px 36px 8px;${FUENTE}">${boton(`${url}?elijo=voy`, BOTON_VOY, true)}${boton(`${url}?elijo=devolucion`, BOTON_DEVOLUCION, false)}</td></tr>` +
      r.despues.map((t) => p(negritas(t))).join(""),
  );
  const text = textoDelAviso(i.datos)
    .replace("{nombre}", firstName(i.nombre))
    .replace(`[${BOTON_VOY}] · [${BOTON_DEVOLUCION}]`, `${BOTON_VOY} o ${BOTON_DEVOLUCION}: ${url}`)
    .split("\n\n")
    .slice(1) // el asunto no se repite en el cuerpo
    .join("\n\n");
  return sendViaResend(i.to, (i.recordatorio ? ASUNTO_RECORDATORIO : ASUNTO_AVISO)(i.datos.experiencia), html, { ua: "caminante-cambio-de-fecha/1.0", text });
}

/**
 * Manda el aviso a las reservas de un cambio que todavía no responden.
 * `recordatorio` = mismo correo con el otro asunto, a quien no lo ha recibido.
 * `soloRespuestaId` = reenviar a una sola persona (aunque ya se le haya mandado).
 */
export async function mandarAvisos(
  sb: SupabaseClient,
  cambio: FilaCambio,
  o: {
    recordatorio?: boolean;
    soloRespuestaId?: string;
    /** Reservas que ya respondieron por fuera: a ésas no se les pregunta nada (D33 §10.3). */
    excepto?: ReadonlySet<string>;
  } = {},
): Promise<{ enviados: number; sinCorreo: number; fallidos: number }> {
  const res = { enviados: 0, sinCorreo: 0, fallidos: 0 };
  let q = sb.from("reprogramacion_respuestas").select(COLS_RESPUESTA).eq("reprogramacion_id", cambio.id).is("respuesta", null);
  if (o.soloRespuestaId) q = q.eq("id", o.soloRespuestaId);
  else q = q.is(o.recordatorio ? "recordatorio_at" : "aviso_enviado_at", null);
  const { data: filas } = await q;
  const pendientes = ((filas ?? []) as FilaRespuesta[]).filter((f) => !o.excepto?.has(f.reservation_id));
  if (!pendientes.length) return res;

  const { data: resvs } = await sb.from("reservations").select("id, contact_id, status").in("id", pendientes.map((f) => f.reservation_id));
  const porReserva = new Map(((resvs ?? []) as { id: string; contact_id: string; status: string }[]).map((r) => [r.id, r]));
  const contactIds = [...new Set([...porReserva.values()].map((r) => r.contact_id))];
  const { data: contactos } = contactIds.length ? await sb.from("contacts").select("id, full_name, email").in("id", contactIds) : { data: [] };
  const porContacto = new Map(((contactos ?? []) as { id: string; full_name: string | null; email: string | null }[]).map((c) => [c.id, c]));
  const { experiencia } = await tituloDeSalida(sb, cambio.slot_id);

  for (const f of pendientes) {
    const r = porReserva.get(f.reservation_id);
    // A una reserva ya cancelada no se le pregunta si va.
    if (!r || r.status === "cancelled") continue;
    const c = porContacto.get(r.contact_id);
    if (!c?.email) { res.sinCorreo += 1; continue; }
    const ok = await correoDeAviso({
      to: c.email,
      nombre: c.full_name,
      datos: datosDelAvisoDe(cambio, experiencia, f.con_bonificacion),
      token: f.token,
      recordatorio: o.recordatorio,
    });
    if (!ok) { res.fallidos += 1; continue; }
    res.enviados += 1;
    const ahora = new Date().toISOString();
    await sb
      .from("reprogramacion_respuestas")
      .update(o.recordatorio ? { recordatorio_at: ahora } : { aviso_enviado_at: f.aviso_enviado_at ?? ahora })
      .eq("id", f.id);
  }
  return res;
}

// ── La elección ──────────────────────────────────────────────────────────────

/** Lo pagado y todavía vivo de una reserva: sobre esto va el 20 %. */
async function pagadoVivo(sb: SupabaseClient, reservationId: string): Promise<number> {
  const { data } = await sb.from("payments").select("amount_mxn, refunded_mxn").eq("reservation_id", reservationId).eq("status", "paid");
  const n = ((data ?? []) as { amount_mxn: number | null; refunded_mxn: number | null }[]).reduce(
    (s, x) => s + Number(x.amount_mxn || 0) - Number(x.refunded_mxn || 0),
    0,
  );
  return Math.round(n * 100) / 100;
}

type Conteo = {
  van: number;
  devoluciones: number;
  sinRespuesta: number;
  /** Devoluciones elegidas que la casa todavía no confirma (la reserva sigue viva). */
  sinConfirmar: number;
  /** De ésas, las que ya pasaron del día hábil siguiente a la elección. */
  vencidas: number;
};

async function conteoDe(sb: SupabaseClient, cambioId: string, hoy: string = ymdCdmx(new Date())): Promise<Conteo> {
  const { data } = await sb.from("reprogramacion_respuestas").select("id, respuesta, respondio_at, reservation_id").eq("reprogramacion_id", cambioId);
  const filas = await conSustituciones(sb, (data ?? []) as { id: string; respuesta: Eleccion | null; respondio_at: string | null; reservation_id: string }[]);
  const porRevisar = filas.filter((f) => f.respuesta !== "acepta").map((f) => f.reservation_id);
  const canceladas = new Set<string>();
  if (porRevisar.length) {
    const { data: rs } = await sb.from("reservations").select("id, status").in("id", porRevisar);
    for (const r of (rs ?? []) as { id: string; status: string }[]) if (r.status === "cancelled") canceladas.add(r.id);
  }
  // Una reserva ya cancelada (se le devolvió) no es alguien a quien buscar ni a quien confirmarle.
  const sinConfirmar = filas.filter((f) => f.respuesta === "devolucion" && !canceladas.has(f.reservation_id));
  const vencida = (f: { respondio_at: string | null }): boolean => {
    if (!f.respondio_at) return false;
    try {
      return devolucionVencida(ymdCdmx(f.respondio_at), hoy);
    } catch {
      // Año sin lista de días de descanso: se cuenta el día natural siguiente.
      return diasNaturales(ymdCdmx(f.respondio_at), hoy) > 1;
    }
  };
  return {
    van: filas.filter((f) => f.respuesta === "acepta").length,
    devoluciones: filas.filter((f) => f.respuesta === "devolucion").length,
    sinRespuesta: filas.filter((f) => f.respuesta == null && !canceladas.has(f.reservation_id)).length,
    sinConfirmar: sinConfirmar.length,
    vencidas: sinConfirmar.filter(vencida).length,
  };
}

async function avisarALaCasa(sb: SupabaseClient, cambio: FilaCambio, tipo: "devolucion" | "pendientes" | "sin-confirmar", conBonificacion: boolean): Promise<void> {
  const [{ experiencia }, conteo] = await Promise.all([tituloDeSalida(sb, cambio.slot_id), conteoDe(sb, cambio.id)]);
  await notifyCambioDeFecha({
    experiencia,
    fechaNueva: fechaNuevaDe(cambio),
    tipo,
    ...conteo,
    responderHasta: diaConAnio(cambio.responder_hasta),
    dias: diasNaturales(ymdCdmx(new Date()), ymdCdmx(cambio.a_inicio)),
    conBonificacion,
  }).catch((e) => console.error("notifyCambioDeFecha:", (e as Error).message));
}

/**
 * Deja escrito lo que una reserva eligió. Lo llaman la liga de la persona
 * (`canal: "liga"`) y la casa cuando registra a mano lo que le contestaron por
 * fuera. Una respuesta dada no se cambia (lo impide también la base).
 *
 * Si elige la devolución y le corresponde, aquí nace su bonificación del 20 %
 * (D33 §4: «por reserva, cuando la persona elige la devolución»). El dinero no
 * se mueve aquí: la devolución la confirma la casa en Salidas.
 */
export async function registrarEleccion(
  sb: SupabaseClient,
  i: {
    fila: FilaRespuesta;
    eleccion: Eleccion;
    cuando: string;
    canal: "liga" | CanalAMano;
    quien: string | null;
    prueba: string | null;
  },
): Promise<{ ok: true; bonificacion: boolean } | { ok: false; error: string }> {
  const { data: fc } = await sb.from("slot_reprogramaciones").select(COLS_CAMBIO).eq("id", i.fila.reprogramacion_id).maybeSingle();
  const cambio = fc as FilaCambio | null;
  if (!cambio) return { ok: false, error: "No se encontró ese cambio de fecha." };
  const vigente = await ultimoCambio(sb, cambio.slot_id);
  if (!vigente || vigente.id !== cambio.id) {
    return { ok: false, error: "La fecha de esta salida volvió a cambiar: esta respuesta ya no aplica. Revisa el aviso más reciente." };
  }
  const { data: resv } = await sb.from("reservations").select("id, status").eq("id", i.fila.reservation_id).maybeSingle();
  if (!resv) return { ok: false, error: "No se encontró esa reserva." };
  if (resv.status === "cancelled") return { ok: false, error: "Esa reserva ya está cancelada." };

  const { data: escrita, error } = await sb
    .from("reprogramacion_respuestas")
    .update({
      respuesta: i.eleccion,
      respondio_at: i.cuando,
      canal: i.canal,
      registrada_por: i.canal === "liga" ? null : i.quien,
      prueba_path: i.canal === "liga" ? null : i.prueba,
    })
    .eq("id", i.fila.id)
    .is("respuesta", null)
    .select("id");
  if (error) return { ok: false, error: `No se pudo guardar la respuesta: ${error.message}.` };
  if (!escrita?.length) return { ok: false, error: "Esa reserva ya había respondido." };

  let bonificacion = false;
  if (i.eleccion === "devolucion") {
    if (i.fila.con_bonificacion) {
      const pagado = await pagadoVivo(sb, i.fila.reservation_id);
      const b = await crearBonificaciones(sb, {
        slotId: cambio.slot_id,
        porReserva: new Map([[i.fila.reservation_id, pagado]]),
        canceladaAt: i.cuando,
        quien: i.quien,
      });
      if (!b.ok) console.error("cambio de fecha / bonificación:", b.error);
      bonificacion = b.ok;
    }
    await avisarALaCasa(sb, cambio, "devolucion", i.fila.con_bonificacion);
  }
  return { ok: true, bonificacion };
}

// ── La liga de la persona ────────────────────────────────────────────────────

export type CambioVista = {
  token: string;
  reservationId: string;
  /** `superada` = la fecha volvió a cambiar o la salida se canceló · `cancelada` = la reserva ya no existe como lugar. */
  estado: "pendiente" | "acepta" | "devolucion" | "superada" | "cancelada";
  pila: string | null;
  datos: DatosDelAviso;
  /** La reserva aceptó la política al pagar: los plazos se cuentan hacia la fecha nueva, y se le dice. */
  politicaAceptada: boolean;
  contacto: ContactoDeVenta;
  fila: FilaRespuesta;
};

export async function fetchCambioPorToken(token: string): Promise<CambioVista | null> {
  const sb = createSupabaseAdminClient();
  const { data: f, error } = await sb.from("reprogramacion_respuestas").select(COLS_RESPUESTA).eq("token", token).maybeSingle();
  if (error || !f) return null;
  const [fila] = await conSustituciones(sb, [f as FilaRespuesta]);
  const { data: fc } = await sb.from("slot_reprogramaciones").select(COLS_CAMBIO).eq("id", fila.reprogramacion_id).maybeSingle();
  const cambio = fc as FilaCambio | null;
  if (!cambio) return null;

  const [{ data: resv }, { data: slot }, vigente, titulo] = await Promise.all([
    sb.from("reservations").select("id, status, contact_id, politica_aceptada_at").eq("id", fila.reservation_id).maybeSingle(),
    sb.from("experience_slots").select("status").eq("id", cambio.slot_id).maybeSingle(),
    ultimoCambio(sb, cambio.slot_id),
    tituloDeSalida(sb, cambio.slot_id),
  ]);
  if (!resv) return null;
  const { data: contacto } = await sb.from("contacts").select("full_name").eq("id", resv.contact_id as string).maybeSingle();
  const nombre = ((contacto?.full_name as string | null) ?? "").trim();

  let estado: CambioVista["estado"] = "pendiente";
  if (fila.respuesta) estado = fila.respuesta;
  else if (!vigente || vigente.id !== cambio.id || slot?.status === "cancelled") estado = "superada";
  else if (resv.status === "cancelled") estado = "cancelada";

  return {
    token,
    reservationId: resv.id as string,
    estado,
    pila: nombre ? firstName(nombre) : null,
    datos: datosDelAvisoDe(cambio, titulo.experiencia, fila.con_bonificacion),
    politicaAceptada: !!resv.politica_aceptada_at,
    contacto: titulo.experienceId ? await contactoDeVenta(titulo.experienceId) : { whatsapp: null, email: null },
    fila,
  };
}

// ── Lo que Salidas enseña ────────────────────────────────────────────────────

export type RespuestaDeCambio = {
  id: string;
  reservationId: string;
  nombre: string;
  /** `devuelta` = sin respuesta y con la reserva ya cancelada (se le devolvió). */
  estado: "acepta" | "devolucion" | "sin-respuesta" | "devuelta";
  /** YYYY-MM-DD (CDMX). */
  respondioEl: string | null;
  canal: string | null;
  /** La ruta del archivo en el bucket privado; se abre por `api/admin/cambio-de-fecha?path=`. */
  prueba: string | null;
  avisoEnviado: boolean;
  tieneCorreo: boolean;
  liga: string;
  conBonificacion: boolean;
  /** La reserva ya está cancelada: si había pedido su devolución, ya salió. */
  reservaCancelada: boolean;
  /** Eligió su devolución hace más de un día hábil y la casa no la ha confirmado. */
  devolucionVencida: boolean;
  /** Había pedido su devolución y después dijo por escrito que sí va. */
  sustituida: { el: string; canal: string; prueba: string } | null;
};

export type CambioDeSalida = {
  id: string;
  fechaAnterior: string;
  fechaNueva: string;
  causa: CausaCambio;
  motivo: string;
  /** YYYY-MM-DD */
  avisoEl: string;
  avisoCanal: string;
  prueba: string | null;
  /** El documento de la fuerza mayor, si esa fue la causa. */
  documento: string | null;
  /** YYYY-MM-DD */
  responderHasta: string;
  vencido: boolean;
  respuestas: RespuestaDeCambio[];
};

/** El cambio de fecha vigente de cada salida, con lo que respondió cada reserva. Sólo para la casa. */
export async function cambiosDeSalidas(sb: SupabaseClient, slotIds: string[]): Promise<Map<string, CambioDeSalida>> {
  const out = new Map<string, CambioDeSalida>();
  const cambios = await ultimosCambios(sb, slotIds);
  if (!cambios.size) return out;
  const { data: filas } = await sb
    .from("reprogramacion_respuestas")
    .select(COLS_RESPUESTA)
    .in("reprogramacion_id", [...cambios.values()].map((c) => c.id));
  const respuestas = await conSustituciones(sb, (filas ?? []) as FilaRespuesta[]);
  const resvIds = [...new Set(respuestas.map((r) => r.reservation_id))];
  const { data: resvs } = resvIds.length ? await sb.from("reservations").select("id, contact_id, status").in("id", resvIds) : { data: [] };
  const porReserva = new Map(((resvs ?? []) as { id: string; contact_id: string; status: string }[]).map((r) => [r.id, r]));
  const contactIds = [...new Set([...porReserva.values()].map((r) => r.contact_id))];
  const { data: contactos } = contactIds.length ? await sb.from("contacts").select("id, full_name, email").in("id", contactIds) : { data: [] };
  const porContacto = new Map(((contactos ?? []) as { id: string; full_name: string | null; email: string | null }[]).map((c) => [c.id, c]));
  const hoy = ymdCdmx(new Date());

  for (const [slotId, c] of cambios) {
    out.set(slotId, {
      id: c.id,
      fechaAnterior: fechaAnteriorDe(c),
      fechaNueva: fechaNuevaDe(c),
      causa: c.causa,
      motivo: c.motivo,
      avisoEl: ymdCdmx(c.aviso_at),
      avisoCanal: c.aviso_canal,
      prueba: c.aviso_prueba_path,
      documento: c.documento_path,
      responderHasta: c.responder_hasta,
      vencido: hoy > c.responder_hasta,
      respuestas: respuestas
        .filter((r) => r.reprogramacion_id === c.id)
        .map((r) => {
          const resv = porReserva.get(r.reservation_id);
          const contacto = resv ? porContacto.get(resv.contact_id) : undefined;
          return {
            id: r.id,
            reservationId: r.reservation_id,
            nombre: contacto?.full_name || contacto?.email || "—",
            estado: r.respuesta ?? (resv?.status === "cancelled" ? ("devuelta" as const) : ("sin-respuesta" as const)),
            respondioEl: r.respondio_at ? ymdCdmx(r.respondio_at) : null,
            canal: r.canal,
            prueba: r.prueba_path,
            avisoEnviado: !!r.aviso_enviado_at,
            tieneCorreo: !!contacto?.email,
            liga: urlDeCambio(r.token),
            conBonificacion: r.con_bonificacion,
            reservaCancelada: resv?.status === "cancelled",
            devolucionVencida:
              r.respuesta === "devolucion" && resv?.status !== "cancelled" && !!r.respondio_at && venceSinTronar(ymdCdmx(r.respondio_at), hoy),
            sustituida: r.sustituida,
          };
        })
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    });
  }
  return out;
}

/** `devolucionVencida`, pero un año sin lista de días de descanso no tumba la pantalla: cuenta el día natural. */
function venceSinTronar(eligioEl: string, hoy: string): boolean {
  try {
    return devolucionVencida(eligioEl, hoy);
  } catch {
    return diasNaturales(eligioEl, hoy) > 1;
  }
}

// ── El cron ──────────────────────────────────────────────────────────────────

/**
 * Una vez al día. Por cada cambio de fecha vigente cuya salida nueva no ha
 * empezado y con reservas sin responder:
 *   · un día hábil antes del plazo (o después, si se pasó) → el recordatorio, una vez;
 *   · ese día, y cada día de los tres últimos antes de la salida → aviso a la casa.
 * Y aparte, haya pasado o no la fecha nueva: cada día, la lista de devoluciones
 * que alguien eligió y la casa no ha confirmado (legal, §7: a más tardar el día
 * hábil siguiente). El sistema nunca devuelve solo.
 */
export async function revisarCambiosDeFecha(
  ahora: Date = new Date(),
): Promise<{ recordatorios: number; avisosALaCasa: number; devolucionesSinConfirmar: number; errores: string[] }> {
  const sb = createSupabaseAdminClient();
  const res = { recordatorios: 0, avisosALaCasa: 0, devolucionesSinConfirmar: 0, errores: [] as string[] };
  const hoy = ymdCdmx(ahora);

  // Las devoluciones elegidas y sin confirmar.
  try {
    const { data: pidieron, error: e1 } = await sb.from("reprogramacion_respuestas").select("reprogramacion_id").eq("respuesta", "devolucion");
    const ids = [...new Set(((e1 ? [] : pidieron) ?? []).map((x) => (x as { reprogramacion_id: string }).reprogramacion_id))];
    if (ids.length) {
      const { data: de } = await sb.from("slot_reprogramaciones").select("slot_id").in("id", ids);
      // Sólo el cambio vigente de cada salida: si la fecha volvió a cambiar, la
      // elección se abrió otra vez y a esa persona se le busca por «sin respuesta».
      const vigentes = await ultimosCambios(sb, [...new Set(((de ?? []) as { slot_id: string }[]).map((d) => d.slot_id))]);
      for (const c of vigentes.values()) {
        try {
          if (!ids.includes(c.id)) continue;
          const { data: slot } = await sb.from("experience_slots").select("status").eq("id", c.slot_id).maybeSingle();
          // Salida cancelada: esas devoluciones van por la cancelación, con su propia lista.
          if (!slot || slot.status === "cancelled") continue;
          const conteo = await conteoDe(sb, c.id, hoy);
          if (!conteo.sinConfirmar) continue;
          const { count } = await sb
            .from("reprogramacion_respuestas")
            .select("id", { count: "exact", head: true })
            .eq("reprogramacion_id", c.id)
            .eq("respuesta", "devolucion")
            .eq("con_bonificacion", true);
          await avisarALaCasa(sb, c, "sin-confirmar", (count ?? 0) > 0);
          res.devolucionesSinConfirmar += conteo.sinConfirmar;
        } catch (e) {
          res.errores.push(`${c.id}: ${(e as Error).message}`);
        }
      }
    }
  } catch (e) {
    res.errores.push(`sin confirmar: ${(e as Error).message}`);
  }

  const { data, error } = await sb.from("slot_reprogramaciones").select("slot_id").gt("a_inicio", ahora.toISOString());
  if (error || !data?.length) return res; // antes de la 0095, o nada por venir
  const cambios = await ultimosCambios(sb, [...new Set((data as { slot_id: string }[]).map((d) => d.slot_id))]);

  for (const c of cambios.values()) {
    try {
      if (ymdCdmx(c.a_inicio) <= hoy) continue;
      const { data: slot } = await sb.from("experience_slots").select("status").eq("id", c.slot_id).maybeSingle();
      if (!slot || slot.status === "cancelled") continue;
      const conteo = await conteoDe(sb, c.id);
      if (conteo.sinRespuesta === 0) continue;

      let tocaRecordar: boolean;
      try {
        tocaRecordar = sumarDiasHabiles(hoy, 1) >= c.responder_hasta;
      } catch {
        // Año sin lista de días de descanso: se recuerda la víspera natural.
        tocaRecordar = diasNaturales(hoy, c.responder_hasta) <= 1;
      }
      let mandados = 0;
      if (tocaRecordar) {
        const r = await mandarAvisos(sb, c, { recordatorio: true });
        mandados = r.enviados;
        res.recordatorios += r.enviados;
      }
      const faltan = diasNaturales(hoy, ymdCdmx(c.a_inicio));
      if (mandados > 0 || faltan <= 3) {
        const { count } = await sb
          .from("reprogramacion_respuestas")
          .select("id", { count: "exact", head: true })
          .eq("reprogramacion_id", c.id)
          .is("respuesta", null)
          .eq("con_bonificacion", true);
        await avisarALaCasa(sb, c, "pendientes", (count ?? 0) > 0);
        res.avisosALaCasa += 1;
      }
    } catch (e) {
      res.errores.push(`${c.id}: ${(e as Error).message}`);
    }
  }
  return res;
}
