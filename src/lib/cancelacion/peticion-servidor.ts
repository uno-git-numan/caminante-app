import "server-only";

// EL CAMBIO DE FECHA QUE PIDE QUIEN RESERVÓ (D33 §12) — lo que toca la base y
// manda correo. Las reglas y los textos viven en `peticion.ts` (puro).
//
// ⚠️ Todo tolera que la 0099 no esté aplicada: sin las tablas no hay petición
// que leer y las pantallas siguen como estaban.
//
// La fecha NO se mueve aquí hasta `confirmar_peticion_cambio`: mientras la
// petición está abierta, la salida, sus reservas y sus avisos siguen en la
// fecha original.

import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { experienceTitle } from "@/lib/admin/queries";
import { sendViaResend } from "@/lib/email/resend";
import { esc, firstName, p, shell } from "@/lib/payments/email-reembolso";
import { contactoDeVenta, type ContactoDeVenta } from "@/lib/payments/pago-loader";
import { ADMIN_EMAIL } from "@/lib/notifications/notify-admin";
import { diasNaturales, sumarDiasHabiles, ymdCdmx } from "@/lib/cancelacion/politica";
import { ESTADOS_PAGADOS } from "@/lib/cancelacion/cupo-servidor";
import { BONIFICACION_QUE_RECIBES, diaConAnio, fechaDeSalida, urlDeCambio } from "@/lib/cancelacion/cambio-fecha";
import { huellaDe } from "@/lib/cancelacion/cambio-fecha-servidor";
import {
  ASUNTO_ACUSE,
  ASUNTO_CONFIRMADO,
  ASUNTO_PETICION,
  ASUNTO_PETICION_RECORDATORIO,
  ASUNTO_SE_QUEDA,
  ASUNTO_SIN_TI,
  BOTON_NO_PUEDO,
  BOTON_VOY,
  cuentaComo,
  cuentaDeLaPeticion,
  faltaSuRespuesta,
  quienPidio,
  renglonesDeLaPeticion,
  textoDeAcuse,
  textoDeConfirmado,
  textoDeLaPeticion,
  textoDeSeQueda,
  textoDeSinTi,
  type CuentaDeLaPeticion,
  type DatosDeLaPeticion,
  type RespuestaPeticion,
} from "@/lib/cancelacion/peticion";
import type { Experience } from "@/lib/experiences/types";

export type FilaPeticion = {
  id: string;
  slot_id: string;
  de_inicio: string;
  de_fin: string | null;
  de_etiqueta: string;
  a_inicio: string;
  a_fin: string | null;
  a_etiqueta: string;
  privada: boolean;
  pidio_reservation_id: string;
  peticion_at: string;
  peticion_canal: string;
  peticion_prueba_path: string;
  aviso_huella: string;
  responder_hasta: string;
  created_at: string;
  estado: "abierta" | "confirmada" | "sin-cambio";
  cerrada_at: string | null;
  sin_ellas: boolean | null;
  reprogramacion_id: string | null;
};
const COLS =
  "id, slot_id, de_inicio, de_fin, de_etiqueta, a_inicio, a_fin, a_etiqueta, privada, pidio_reservation_id, peticion_at, peticion_canal, peticion_prueba_path, aviso_huella, responder_hasta, created_at, estado, cerrada_at, sin_ellas, reprogramacion_id";

export const nuevoToken = (): string => randomBytes(24).toString("base64url");

const fechaAnteriorDe = (x: FilaPeticion): string => fechaDeSalida(ymdCdmx(x.de_inicio), x.de_fin ? ymdCdmx(x.de_fin) : null);
const fechaNuevaDe = (x: FilaPeticion): string => fechaDeSalida(ymdCdmx(x.a_inicio), x.a_fin ? ymdCdmx(x.a_fin) : null);

/** Las peticiones ABIERTAS de esas salidas, por salida. `null` = la 0099 no está aplicada. */
export async function peticionesAbiertas(sb: SupabaseClient, slotIds: string[]): Promise<Map<string, FilaPeticion> | null> {
  const out = new Map<string, FilaPeticion>();
  // Sin salidas igual se pregunta: de aquí sale si la pantalla ofrece la causa.
  const { data, error } = await sb.from("slot_peticiones_cambio").select(COLS).in("slot_id", slotIds.length ? slotIds : ["00000000-0000-0000-0000-000000000000"]).eq("estado", "abierta");
  if (error) return null;
  for (const f of (data ?? []) as FilaPeticion[]) out.set(f.slot_id, f);
  return out;
}

export async function peticionPorId(sb: SupabaseClient, id: string): Promise<FilaPeticion | null> {
  const { data, error } = await sb.from("slot_peticiones_cambio").select(COLS).eq("id", id).maybeSingle();
  return error ? null : ((data as FilaPeticion | null) ?? null);
}

// ── Cada reserva pagada y lo que respondió ───────────────────────────────────

export type ReservaDePeticion = {
  reservationId: string;
  nombre: string;
  email: string | null;
  /** La última respuesta de esa reserva (la que rige). `null` = sin respuesta. */
  respuesta: RespuestaPeticion | null;
  /** ¿Es una elección informada? (§12.8 a; la calcula la base). Sin respuesta, `false`. */
  informada: boolean;
  /** YYYY-MM-DD (CDMX). */
  respondioEl: string | null;
  respondioAt: string | null;
  canal: string | null;
  prueba: string | null;
  /** La reserva de quien pidió el cambio. */
  pidio: boolean;
  token: string | null;
  avisoEnviado: boolean;
  recordado: boolean;
  /** Lo pagado y todavía vivo. */
  pagado: number;
  politicaAceptada: boolean;
};

/**
 * Las reservas pagadas HOY de la salida, cada una con su última respuesta.
 * Quien pagó después de registrar la petición también sale aquí (sin liga
 * todavía): «entra a la lista de quienes tienen que responder» (§12.4).
 */
export async function reservasDePeticion(sb: SupabaseClient, x: FilaPeticion): Promise<ReservaDePeticion[]> {
  const { data: rs } = await sb
    .from("reservations")
    .select("id, contact_id, politica_aceptada_at, created_at")
    .eq("slot_id", x.slot_id)
    .in("status", [...ESTADOS_PAGADOS])
    .order("created_at", { ascending: true });
  const reservas = (rs ?? []) as { id: string; contact_id: string; politica_aceptada_at: string | null }[];
  if (!reservas.length) return [];
  const ids = reservas.map((r) => r.id);
  const [{ data: cs }, { data: resp }, { data: ligas }, { data: pagos }] = await Promise.all([
    sb.from("contacts").select("id, full_name, email").in("id", [...new Set(reservas.map((r) => r.contact_id))]),
    sb.from("peticion_respuestas").select("reservation_id, respuesta, informada, respondio_at, canal, prueba_path, orden").eq("peticion_id", x.id).order("orden", { ascending: true }),
    sb.from("peticion_ligas").select("reservation_id, token, aviso_enviado_at, recordatorio_at").eq("peticion_id", x.id),
    sb.from("payments").select("reservation_id, amount_mxn, refunded_mxn").in("reservation_id", ids).eq("status", "paid"),
  ]);
  const porContacto = new Map(((cs ?? []) as { id: string; full_name: string | null; email: string | null }[]).map((c) => [c.id, c]));
  // Ordenadas de vieja a nueva: la última que se escribe en el mapa es la que rige.
  const ultima = new Map<string, { respuesta: RespuestaPeticion; informada: boolean; respondio_at: string; canal: string; prueba_path: string | null }>();
  for (const r of (resp ?? []) as { reservation_id: string; respuesta: RespuestaPeticion; informada: boolean; respondio_at: string; canal: string; prueba_path: string | null }[]) ultima.set(r.reservation_id, r);
  const liga = new Map(((ligas ?? []) as { reservation_id: string; token: string; aviso_enviado_at: string | null; recordatorio_at: string | null }[]).map((l) => [l.reservation_id, l]));
  const pagado = new Map<string, number>();
  for (const pg of (pagos ?? []) as { reservation_id: string; amount_mxn: number | null; refunded_mxn: number | null }[]) {
    pagado.set(pg.reservation_id, (pagado.get(pg.reservation_id) ?? 0) + Number(pg.amount_mxn || 0) - Number(pg.refunded_mxn || 0));
  }
  return reservas.map((r) => {
    const c = porContacto.get(r.contact_id);
    const u = ultima.get(r.id) ?? null;
    const l = liga.get(r.id) ?? null;
    return {
      reservationId: r.id,
      nombre: (c?.full_name || c?.email || "—").trim(),
      email: c?.email ?? null,
      respuesta: u?.respuesta ?? null,
      informada: u?.informada === true,
      respondioEl: u ? ymdCdmx(u.respondio_at) : null,
      respondioAt: u?.respondio_at ?? null,
      canal: u?.canal ?? null,
      prueba: u?.prueba_path ?? null,
      pidio: r.id === x.pidio_reservation_id,
      token: l?.token ?? null,
      avisoEnviado: !!l?.aviso_enviado_at,
      recordado: !!l?.recordatorio_at,
      pagado: Math.round((pagado.get(r.id) ?? 0) * 100) / 100,
      politicaAceptada: !!r.politica_aceptada_at,
    };
  });
}

// ── Los datos del aviso ──────────────────────────────────────────────────────

async function tituloDe(sb: SupabaseClient, slotId: string): Promise<{ experiencia: string; experienceId: string | null; anfitrionContactId: string | null }> {
  const { data: slot } = await sb.from("experience_slots").select("experience_id, anfitrion_contact_id").eq("id", slotId).maybeSingle();
  if (!slot?.experience_id) return { experiencia: "tu experiencia", experienceId: null, anfitrionContactId: null };
  const { data: exp } = await sb.from("experiences").select("slug, data").eq("id", slot.experience_id as string).maybeSingle();
  return {
    experiencia: experienceTitle((exp?.data ?? null) as Partial<Experience> | null, (exp?.slug as string) ?? "tu experiencia"),
    experienceId: slot.experience_id as string,
    anfitrionContactId: (slot.anfitrion_contact_id as string | null) ?? null,
  };
}

/**
 * Lo que dice el aviso, a partir de lo guardado. El nombre del anfitrión sólo
 * va si fue ÉL quien lo pidió y la salida es un grupo privado (§12.7).
 */
export async function datosDeLaPeticionDe(sb: SupabaseClient, x: Pick<FilaPeticion, "slot_id" | "de_inicio" | "de_fin" | "a_inicio" | "a_fin" | "privada" | "pidio_reservation_id" | "responder_hasta">): Promise<{ datos: DatosDeLaPeticion; experienceId: string | null }> {
  const t = await tituloDe(sb, x.slot_id);
  let anfitrion: string | null = null;
  if (x.privada && t.anfitrionContactId) {
    const { data: r } = await sb.from("reservations").select("contact_id").eq("id", x.pidio_reservation_id).maybeSingle();
    if (r?.contact_id === t.anfitrionContactId) {
      const { data: c } = await sb.from("contacts").select("full_name").eq("id", t.anfitrionContactId).maybeSingle();
      anfitrion = ((c?.full_name as string | null) ?? "").trim() || null;
    }
  }
  return {
    datos: {
      experiencia: t.experiencia,
      fechaAnterior: fechaDeSalida(ymdCdmx(x.de_inicio), x.de_fin ? ymdCdmx(x.de_fin) : null),
      fechaNueva: fechaDeSalida(ymdCdmx(x.a_inicio), x.a_fin ? ymdCdmx(x.a_fin) : null),
      fechaLimite: diaConAnio(x.responder_hasta),
      quienPidio: quienPidio({ privada: x.privada, anfitrion }),
      privada: x.privada,
    },
    experienceId: t.experienceId,
  };
}

export const huellaDeLaPeticion = (d: DatosDeLaPeticion): { texto: string; huella: string } => {
  const texto = textoDeLaPeticion(d);
  return { texto, huella: huellaDe(texto) };
};

// ── Los correos ──────────────────────────────────────────────────────────────

const negritas = (s: string): string => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const plano = (s: string): string => s.replace(/\*\*/g, "");
const FUENTE = "font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;";
const boton = (href: string, texto: string, lleno: boolean) =>
  `<a href="${href}" style="display:inline-block;margin:0 8px 10px 0;padding:13px 22px;border-radius:999px;font-size:15px;font-weight:600;text-decoration:none;${
    lleno ? "background:#ff5d36;color:#ffffff;border:1px solid #ff5d36;" : "background:#ffffff;color:#3e4836;border:1px solid #d4cec6;"
  }">${esc(texto)}</a>`;
const UA = { ua: "caminante-cambio-de-fecha/1.0" } as const;

/** El aviso con las dos opciones (o su recordatorio: mismo correo, otro asunto), para UNA reserva. */
export async function correoDePeticion(i: { to: string; nombre: string | null; datos: DatosDeLaPeticion; token: string; recordatorio?: boolean }): Promise<boolean> {
  const r = renglonesDeLaPeticion(i.datos);
  const url = urlDeCambio(i.token);
  const html = shell(
    p(`Hola, ${esc(firstName(i.nombre))}:`) +
      r.antes.map((t) => p(negritas(t))).join("") +
      p(negritas(r.cierre)) +
      `<tr><td style="padding:4px 36px 8px;${FUENTE}">${boton(`${url}?elijo=voy`, BOTON_VOY, true)}${boton(`${url}?elijo=no-puedo`, BOTON_NO_PUEDO, false)}</td></tr>` +
      `<tr><td style="padding:0 36px 8px;${FUENTE}"><ul style="margin:0 0 10px;padding-left:20px;font-size:16px;line-height:1.6;color:#3e4836;">${r.opciones.map((o) => `<li style="margin-bottom:8px;">${negritas(o)}</li>`).join("")}</ul></td></tr>` +
      p(esc(r.despues)),
  );
  const text = textoDeLaPeticion(i.datos)
    .replace("{nombre}", firstName(i.nombre))
    .replace(`[${BOTON_VOY}] · [${BOTON_NO_PUEDO}]`, `${BOTON_VOY} o ${BOTON_NO_PUEDO}: ${url}`)
    .split("\n\n")
    .slice(1) // el asunto no se repite en el cuerpo
    .join("\n\n");
  return sendViaResend(i.to, (i.recordatorio ? ASUNTO_PETICION_RECORDATORIO : ASUNTO_PETICION)(i.datos.experiencia), html, { ...UA, text });
}

/** Un correo de resultado: saludo y párrafos de legal, sin botones. */
async function correoDeResultado(to: string, nombre: string | null, asunto: string, parrafos: string[]): Promise<boolean> {
  const html = shell(p(`Hola, ${esc(firstName(nombre))}:`) + parrafos.map((t) => p(negritas(t))).join(""));
  const text = [`Hola, ${firstName(nombre)}:`, ...parrafos.map(plano)].join("\n\n");
  return sendViaResend(to, asunto, html, { ...UA, text });
}

/**
 * Manda el aviso a las reservas pagadas a las que les falta responder: las que
 * no han dicho nada y las que sólo tienen anotado un «no puedo» que no cuenta
 * como elección (§12.8 a). A quien pagó después de registrar la petición le
 * abre su liga aquí mismo.
 * `soloReservationId` = reenviar a una sola (aunque ya se le haya mandado).
 */
export async function mandarAvisosDePeticion(
  sb: SupabaseClient,
  x: FilaPeticion,
  o: { recordatorio?: boolean; soloReservationId?: string } = {},
): Promise<{ enviados: number; sinCorreo: number; fallidos: number }> {
  const res = { enviados: 0, sinCorreo: 0, fallidos: 0 };
  if (x.estado !== "abierta") return res;
  const reservas = (await reservasDePeticion(sb, x)).filter((r) => faltaSuRespuesta(r) && (!o.soloReservationId || r.reservationId === o.soloReservationId));
  if (!reservas.length) return res;
  const { datos } = await datosDeLaPeticionDe(sb, x);
  for (const r of reservas) {
    let token = r.token;
    if (!token) {
      token = nuevoToken();
      const { error } = await sb.from("peticion_ligas").insert({ peticion_id: x.id, reservation_id: r.reservationId, token });
      if (error) { res.fallidos += 1; continue; }
    }
    if (!o.soloReservationId && (o.recordatorio ? r.recordado || !r.avisoEnviado : r.avisoEnviado)) continue;
    if (!r.email) { res.sinCorreo += 1; continue; }
    const ok = await correoDePeticion({ to: r.email, nombre: r.nombre, datos, token, recordatorio: o.recordatorio });
    if (!ok) { res.fallidos += 1; continue; }
    res.enviados += 1;
    const ahora = new Date().toISOString();
    // Un reenvío a quien ya lo tenía no mueve la marca del primer envío.
    if (o.recordatorio || !r.avisoEnviado) {
      await sb
        .from("peticion_ligas")
        .update(o.recordatorio ? { recordatorio_at: ahora } : { aviso_enviado_at: ahora })
        .eq("peticion_id", x.id)
        .eq("reservation_id", r.reservationId);
    }
  }
  return res;
}

/** El acuse a quien lo pidió, al registrar la petición (§12.7). */
export async function mandarAcuse(sb: SupabaseClient, x: FilaPeticion): Promise<boolean> {
  const quien = (await reservasDePeticion(sb, x)).find((r) => r.pidio);
  if (!quien?.email) return false;
  const { datos } = await datosDeLaPeticionDe(sb, x);
  return correoDeResultado(quien.email, quien.nombre, ASUNTO_ACUSE(datos.experiencia), [textoDeAcuse(datos)]);
}

/**
 * Los correos de cierre. `reservas` es la foto de ANTES de cerrar: después de
 * confirmar, la petición ya no deja leer quién era «sin respuesta».
 */
export async function mandarCierre(
  sb: SupabaseClient,
  x: FilaPeticion,
  reservas: ReservaDePeticion[],
  cierre: "confirmada" | "sin-cambio",
): Promise<{ enviados: number; sinCorreo: number; fallidos: number }> {
  const res = { enviados: 0, sinCorreo: 0, fallidos: 0 };
  const { datos } = await datosDeLaPeticionDe(sb, x);
  for (const r of reservas) {
    if (!r.email) { res.sinCorreo += 1; continue; }
    let ok: boolean;
    const como = cuentaComo(r);
    if (cierre === "sin-cambio") {
      ok = await correoDeResultado(r.email, r.nombre, ASUNTO_SE_QUEDA(datos.experiencia), [textoDeSeQueda(datos)]);
    } else if (como === "acepta") {
      ok = await correoDeResultado(r.email, r.nombre, ASUNTO_CONFIRMADO(datos.experiencia, datos.fechaNueva), [textoDeConfirmado(datos)]);
    } else {
      // Un «no puedo» que sólo estaba anotado cuenta como sin respuesta (§12.8 a).
      const caso = como === "no-puedo" ? "no-puedo" : "sin-respuesta";
      ok = await correoDeResultado(r.email, r.nombre, ASUNTO_SIN_TI(datos.experiencia), [
        textoDeSinTi({ experiencia: datos.experiencia, fechaNueva: datos.fechaNueva, caso }),
        // A quien no respondió se le debe además el 20 % (§12.4): el bloque de §7.
        ...(caso === "sin-respuesta" ? [BONIFICACION_QUE_RECIBES] : []),
      ]);
    }
    if (ok) res.enviados += 1;
    else res.fallidos += 1;
  }
  return res;
}

/** A la casa: alguien respondió, o toca decidir. Best-effort. */
async function avisarALaCasa(sb: SupabaseClient, x: FilaPeticion, titulo: string): Promise<void> {
  try {
    const [{ datos }, reservas] = await Promise.all([datosDeLaPeticionDe(sb, x), reservasDePeticion(sb, x)]);
    const c = cuentaDeLaPeticion(reservas);
    const renglon = `${c.aceptan} ${c.aceptan === 1 ? "acepta" : "aceptan"} · ${c.noPueden} no ${c.noPueden === 1 ? "puede" : "pueden"} · ${c.sinRespuesta} sin respuesta.`;
    const html = shell(
      p(`<b>${esc(titulo)}</b>`) +
        p(`${esc(datos.experiencia)}: del ${esc(datos.fechaAnterior)} al ${esc(datos.fechaNueva)}, a petición de quien reservó.`) +
        p(esc(renglon)) +
        p(
          c.todasAceptan
            ? "Todas las reservas pagadas aceptaron: ya puedes confirmar el cambio en Salidas. La fecha no se mueve hasta que lo confirmes."
            : `La fecha no se mueve hasta que lo confirmes en Salidas. Plazo para responder: ${esc(datos.fechaLimite)}.`,
        ),
    );
    await sendViaResend(ADMIN_EMAIL, `Cambio de fecha a petición · ${datos.experiencia}: ${renglon}`, html, UA);
  } catch (e) {
    console.error("petición de cambio / aviso a la casa:", (e as Error).message);
  }
}

// ── Responder ────────────────────────────────────────────────────────────────

/**
 * Deja escrita la respuesta de una reserva. La llaman la liga de la persona
 * (`canal: "liga"`) y la casa cuando registra lo que le contestaron por fuera.
 * La base decide si se puede (petición abierta; de «no puedo» a «acepta» sí).
 */
export async function registrarRespuestaDePeticion(
  sb: SupabaseClient,
  i: { peticionId: string; reservationId: string; respuesta: RespuestaPeticion; cuando: string; canal: string; quien: string | null; prueba: string | null },
): Promise<{ ok: true; /** Quedó como elección informada (un «sí» siempre lo es). */ informada: boolean } | { ok: false; error: string }> {
  const x = await peticionPorId(sb, i.peticionId);
  if (!x) return { ok: false, error: "No se encontró esa petición de cambio de fecha." };
  if (x.estado !== "abierta") return { ok: false, error: "Esa petición ya se cerró: revisa el correo más reciente." };
  const { data: resv } = await sb.from("reservations").select("id, status, slot_id").eq("id", i.reservationId).maybeSingle();
  if (!resv || resv.slot_id !== x.slot_id) return { ok: false, error: "No se encontró esa reserva en la salida." };
  if (!(ESTADOS_PAGADOS as readonly string[]).includes(resv.status as string)) return { ok: false, error: "Esa reserva ya no está pagada en esta salida." };
  const { error } = await sb.from("peticion_respuestas").insert({
    peticion_id: x.id,
    reservation_id: i.reservationId,
    respuesta: i.respuesta,
    respondio_at: i.cuando,
    canal: i.canal,
    registrada_por: i.canal === "liga" ? null : i.quien,
    prueba_path: i.canal === "liga" ? null : i.prueba,
  });
  if (error) {
    // Los mensajes del candado de la base ya son para persona.
    const m = error.message || "";
    return { ok: false, error: /ya había|ya se cerró/.test(m) ? m : `No se pudo guardar la respuesta: ${m}.` };
  }
  // ¿Quedó como elección informada? Lo decide la base (§12.8 a).
  const { data: escrita } = await sb.from("peticion_respuestas").select("informada").eq("peticion_id", x.id).eq("reservation_id", i.reservationId).order("orden", { ascending: false }).limit(1);
  const informada = ((escrita ?? [])[0] as { informada?: boolean } | undefined)?.informada === true;
  if (!informada) {
    // Sólo anotado: a esa persona se le manda (o se le vuelve a mandar) su liga para que confirme.
    await mandarAvisosDePeticion(sb, x, { soloReservationId: i.reservationId }).catch(() => undefined);
  }
  // Lo que anota la casa a mano no se le avisa a la casa.
  if (i.canal === "liga") {
    // Si quien retira su «sí» es quien pidió el cambio, ya no hay petición que confirmar (§12.8 d).
    const retiroQuienPidio = i.respuesta === "no-puedo" && i.reservationId === x.pidio_reservation_id;
    await avisarALaCasa(
      sb,
      x,
      i.respuesta === "acepta"
        ? "Una persona aceptó la fecha nueva"
        : retiroQuienPidio
          ? "Quien pidió el cambio ya no puede en la fecha nueva: cierra la petición con «La fecha se queda»"
          : "Una persona no puede en la fecha nueva",
    );
  }
  return { ok: true, informada };
}

// ── La liga de la persona ────────────────────────────────────────────────────

export type PeticionVista = {
  token: string;
  reservationId: string;
  /** `cerrada` = la petición ya se resolvió · `cancelada` = la reserva ya no es un lugar pagado. */
  estado: "pendiente" | RespuestaPeticion | "cerrada" | "cancelada";
  /** Cómo se cerró, para decírselo. */
  cierre: "confirmada" | "sin-cambio" | null;
  pila: string | null;
  datos: DatosDeLaPeticion;
  politicaAceptada: boolean;
  contacto: ContactoDeVenta;
  peticionId: string;
};

export async function fetchPeticionPorToken(token: string): Promise<PeticionVista | null> {
  const sb = createSupabaseAdminClient();
  const { data: l, error } = await sb.from("peticion_ligas").select("peticion_id, reservation_id").eq("token", token).maybeSingle();
  if (error || !l) return null;
  const x = await peticionPorId(sb, l.peticion_id as string);
  if (!x) return null;
  const [{ data: resv }, { datos, experienceId }, { data: ult }] = await Promise.all([
    sb.from("reservations").select("id, status, contact_id, politica_aceptada_at").eq("id", l.reservation_id as string).maybeSingle(),
    datosDeLaPeticionDe(sb, x),
    sb.from("peticion_respuestas").select("respuesta, informada").eq("peticion_id", x.id).eq("reservation_id", l.reservation_id as string).order("orden", { ascending: false }).limit(1),
  ]);
  if (!resv) return null;
  const { data: contacto } = await sb.from("contacts").select("full_name").eq("id", resv.contact_id as string).maybeSingle();
  const nombre = ((contacto?.full_name as string | null) ?? "").trim();
  const ultima = ((ult ?? [])[0] as { respuesta: RespuestaPeticion; informada: boolean } | undefined) ?? null;
  // Un «no puedo» que la casa sólo anotó no es su elección: la liga le sigue preguntando.
  const como = cuentaComo({ respuesta: ultima?.respuesta ?? null, informada: ultima?.informada === true });
  const respuesta: RespuestaPeticion | null = como === "sin-respuesta" ? null : como;

  let estado: PeticionVista["estado"] = "pendiente";
  if (x.estado !== "abierta") estado = "cerrada";
  else if (!(ESTADOS_PAGADOS as readonly string[]).includes(resv.status as string)) estado = "cancelada";
  else if (respuesta) estado = respuesta;

  return {
    token,
    reservationId: resv.id as string,
    estado,
    cierre: x.estado === "abierta" ? null : x.estado,
    pila: nombre ? firstName(nombre) : null,
    datos,
    politicaAceptada: !!resv.politica_aceptada_at,
    contacto: experienceId ? await contactoDeVenta(experienceId) : { whatsapp: null, email: null },
    peticionId: x.id,
  };
}

// ── Lo que Salidas enseña ────────────────────────────────────────────────────

export type PeticionDeSalida = {
  id: string;
  fechaAnterior: string;
  fechaNueva: string;
  /** YYYY-MM-DD. */
  responderHasta: string;
  privada: boolean;
  /** El día en que lo pidió (YYYY-MM-DD) y por dónde. */
  pidioEl: string;
  canal: string;
  prueba: string;
  /** Sin el correo: a la pantalla sólo le importa si tiene. */
  reservas: (Omit<ReservaDePeticion, "token" | "respondioAt" | "email"> & { liga: string | null; tieneCorreo: boolean })[];
  cuenta: CuentaDeLaPeticion;
  /** Quien lo pidió sigue en «sí». Si lo retiró, sólo queda dejar la fecha (§12.8 d). */
  pidioAcepta: boolean;
};

/** `null` = la 0099 no está aplicada: la pantalla no ofrece la causa (un botón que no puede funcionar no se dibuja). */
export async function peticionesDeSalidas(sb: SupabaseClient, slotIds: string[]): Promise<Map<string, PeticionDeSalida> | null> {
  const out = new Map<string, PeticionDeSalida>();
  const abiertas = await peticionesAbiertas(sb, slotIds);
  if (!abiertas) return null;
  for (const x of abiertas.values()) {
    const reservas = await reservasDePeticion(sb, x);
    out.set(x.slot_id, {
      id: x.id,
      fechaAnterior: fechaAnteriorDe(x),
      fechaNueva: fechaNuevaDe(x),
      responderHasta: x.responder_hasta,
      privada: x.privada,
      pidioEl: ymdCdmx(x.peticion_at),
      canal: x.peticion_canal,
      prueba: x.peticion_prueba_path,
      reservas: reservas.map((r) => ({
        reservationId: r.reservationId,
        nombre: r.nombre,
        respuesta: r.respuesta,
        informada: r.informada,
        respondioEl: r.respondioEl,
        canal: r.canal,
        prueba: r.prueba,
        pidio: r.pidio,
        avisoEnviado: r.avisoEnviado,
        recordado: r.recordado,
        pagado: r.pagado,
        politicaAceptada: r.politicaAceptada,
        liga: r.token ? urlDeCambio(r.token) : null,
        tieneCorreo: !!r.email,
      })),
      cuenta: cuentaDeLaPeticion(reservas),
      pidioAcepta: reservas.some((r) => r.pidio && r.respuesta === "acepta"),
    });
  }
  return out;
}

// ── El cron diario ───────────────────────────────────────────────────────────

/**
 * Las peticiones abiertas: a quien pagó después se le manda su aviso; un día
 * hábil antes del plazo sale el recordatorio; y desde el día del plazo la casa
 * recibe cada día el aviso de que le toca decidir. El sistema nunca mueve la
 * fecha solo.
 */
export async function revisarPeticiones(ahora: Date = new Date()): Promise<{ avisos: number; recordatorios: number; avisosALaCasa: number; errores: string[] }> {
  const sb = createSupabaseAdminClient();
  const res = { avisos: 0, recordatorios: 0, avisosALaCasa: 0, errores: [] as string[] };
  const { data, error } = await sb.from("slot_peticiones_cambio").select(COLS).eq("estado", "abierta");
  if (error || !data?.length) return res; // antes de la 0099, o nada abierto
  const hoy = ymdCdmx(ahora);
  for (const x of data as FilaPeticion[]) {
    try {
      const { data: slot } = await sb.from("experience_slots").select("status").eq("id", x.slot_id).maybeSingle();
      if (!slot || slot.status === "cancelled") continue;
      res.avisos += (await mandarAvisosDePeticion(sb, x)).enviados;
      let tocaRecordar: boolean;
      try {
        tocaRecordar = sumarDiasHabiles(hoy, 1) >= x.responder_hasta;
      } catch {
        tocaRecordar = diasNaturales(hoy, x.responder_hasta) <= 1;
      }
      if (tocaRecordar && hoy <= x.responder_hasta) res.recordatorios += (await mandarAvisosDePeticion(sb, x, { recordatorio: true })).enviados;
      if (hoy >= x.responder_hasta) {
        await avisarALaCasa(sb, x, "Venció el plazo para responder: te toca decidir");
        res.avisosALaCasa += 1;
      }
    } catch (e) {
      res.errores.push(`${x.id}: ${(e as Error).message}`);
    }
  }
  return res;
}
