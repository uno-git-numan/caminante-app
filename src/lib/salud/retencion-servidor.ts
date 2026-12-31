import "server-only";

// LA RETENCIÓN DE SALUD, DEL LADO DEL SERVIDOR (D34 de legal; migración 0100).
//
// Hasta el 31 dic 2026 ningún proceso borraba datos de salud: el perfil vivo
// se quedaba para siempre y la lista de una salida de hace seis meses seguía
// enseñando las alergias de quien fue. Aquí vive lo que se hace cada día:
//
//   1. borrar el perfil vivo (titular y acompañantes) de quien ya no tiene una
//      salida en uso;
//   2. suprimir los seis campos de las copias firmadas que cumplieron dos años;
//   3. mandarle a quien pudo abrir la lista el correo de cierre.
//
// La regla es pura y vive en `retencion.ts`. Esto LEE, le pregunta a la regla
// y ESCRIBE. Lo que la base admite lo decide la 0100: el candado de
// `registrations` sólo deja pasar la supresión, y sólo a los dos años.
//
// ⚠️ SIN LA 0100 NO CORRE NADA. Lo primero que hace es leer la tabla de
// corridas; si no existe, se detiene sin borrar. El borrado es irreversible y
// arranca el día en que Luis aprueba la migración, no el día en que el código
// llega a producción.
//
// ⚠️ De aquí sólo salen NÚMEROS e ids. El contenido de salud no se lee (los
// perfiles se buscan por «trae algo», sin traer el algo) y nunca va a un log.

import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { diaEnPalabras, diaEnZona } from "@/lib/fecha/zona";
import { HOLDING_STATUSES } from "@/lib/experiences/availability";
import { ADMIN_EMAIL, FROM } from "@/lib/notifications/notify-admin";
import { experienceTitle } from "@/lib/admin/queries";
import type { Experience } from "@/lib/experiences/types";
import {
  CAMPOS_DE_SALUD,
  asuntoDeCierre,
  cuerpoDeCierre,
  dejaDeMostrarseEl,
  planDeRetencion,
  tocaAvisoDeCierre,
  type DatosDeRetencion,
  type PlanDeRetencion,
} from "./retencion";

const SIN_SALUD = Object.fromEntries(CAMPOS_DE_SALUD.map((c) => [c, null])) as Record<(typeof CAMPOS_DE_SALUD)[number], null>;
/** «Trae contenido» en el idioma de PostgREST: alguno de los seis no es nulo. */
const TRAE_ALGO = CAMPOS_DE_SALUD.map((c) => `${c}.not.is.null`).join(",");

const PAGINA = 1000;
/** PostgREST corta en mil filas: se lee por páginas hasta que una llega corta. */
async function todas<T>(pagina: (desde: number, hasta: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let desde = 0; ; desde += PAGINA) {
    const { data, error } = await pagina(desde, desde + PAGINA - 1);
    if (error) throw new Error(error.message);
    const filas = (data ?? []) as T[];
    out.push(...filas);
    if (filas.length < PAGINA) return out;
  }
}

function trozos<T>(lista: readonly T[], n = 100): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < lista.length; i += n) out.push(lista.slice(i, i + n));
  return out;
}

type Salida = { id: string; experience_id: string; label: string | null; starts_at: string | null; ends_at: string | null; status: string; salud_aviso_de?: string | null };
type Reserva = { id: string; contact_id: string; slot_id: string | null; status: string };

/** El día (CDMX) en que termina una salida. Null si no tiene fecha. */
export function finDeSalida(s: { starts_at: string | null; ends_at: string | null } | null | undefined): string | null {
  const t = s?.ends_at ?? s?.starts_at ?? null;
  return t ? diaEnZona(t) : null;
}

type Leido = { datos: DatosDeRetencion; salidas: Salida[]; reservas: Reserva[] };

async function leer(sb: SupabaseClient, hoy: string, conAviso: boolean): Promise<Leido> {
  const [reservas, salidas, perfiles, acompanantes, firmas, bajas] = await Promise.all([
    todas<Reserva>((a, b) => sb.from("reservations").select("id, contact_id, slot_id, status").order("id").range(a, b)),
    todas<Salida>((a, b) =>
      sb.from("experience_slots").select(`id, experience_id, label, starts_at, ends_at, status${conAviso ? ", salud_aviso_de" : ""}`).order("id").range(a, b),
    ),
    todas<{ contact_id: string }>((a, b) => sb.from("medical_profiles").select("contact_id").or(TRAE_ALGO).order("contact_id").range(a, b)),
    todas<{ id: string; guardian_contact_id: string }>((a, b) => sb.from("dependents").select("id, guardian_contact_id").or(TRAE_ALGO).order("id").range(a, b)),
    todas<{ id: string; reservation_id: string; salud_suprimida_at?: string | null }>((a, b) =>
      sb.from("registrations").select(`id, reservation_id${conAviso ? ", salud_suprimida_at" : ""}`).order("id").range(a, b),
    ),
    todas<{ reservation_id: string; dependent_id: string | null; full_name: string }>((a, b) =>
      sb.from("participant_withdrawals").select("reservation_id, dependent_id, full_name").order("reservation_id").range(a, b),
    ),
  ]);

  const salida = new Map(salidas.map((s) => [s.id, s]));
  const fin = (r: Reserva) => (r.slot_id ? finDeSalida(salida.get(r.slot_id)) : null);

  // Quién VA en cada firma sólo importa para los acompañantes que traen salud,
  // y sólo en las reservas de su titular. La lista congelada trae la copia de
  // salud de cada acompañante: se lee la de esas pocas firmas y de ella sólo
  // se toma el id.
  const titulares = new Set(acompanantes.map((a) => a.guardian_contact_id));
  const reservasDeTitulares = new Set(reservas.filter((r) => titulares.has(r.contact_id)).map((r) => r.id));
  const firmasQueImportan = firmas.filter((f) => reservasDeTitulares.has(f.reservation_id)).map((f) => f.id);
  const van = new Map<string, string[]>();
  const deBaja = new Set(bajas.map((b) => `${b.reservation_id}|${b.dependent_id ?? b.full_name}`));
  for (const ids of trozos(firmasQueImportan)) {
    const { data, error } = await sb.from("registrations").select("id, reservation_id, participants").in("id", ids);
    if (error) throw new Error(error.message);
    for (const g of (data ?? []) as { id: string; reservation_id: string; participants: { dependent_id?: string | null; full_name?: string }[] | null }[]) {
      van.set(
        g.id,
        (g.participants ?? [])
          .filter((p) => !!p.dependent_id && !deBaja.has(`${g.reservation_id}|${p.dependent_id ?? p.full_name ?? ""}`))
          .map((p) => p.dependent_id as string),
      );
    }
  }

  return {
    salidas,
    reservas,
    datos: {
      reservas: reservas.map((r) => ({ id: r.id, contactId: r.contact_id, fin: fin(r), cancelada: r.status === "cancelled" })),
      perfiles: perfiles.map((p) => p.contact_id),
      acompanantes: acompanantes.map((a) => ({ id: a.id, titular: a.guardian_contact_id })),
      firmas: firmas.map((f) => ({ id: f.id, reservaId: f.reservation_id, suprimida: !!f.salud_suprimida_at, van: van.get(f.id) ?? [] })),
    },
  };
}

export type ConteoDeRetencion = {
  dia: string;
  /** ¿Está aplicada la 0100? Sin ella el proceso no corre. */
  migracion: boolean;
  perfiles: { conSalud: number; seBorran: number; seConservan: number };
  acompanantes: { conSalud: number; seBorran: number; seConservan: number };
  copias: { total: number; enUso: number; bloqueadas: number; seSuprimen: number; sinFecha: number };
  /** La última corrida que quedó escrita, si la hay. */
  ultimaCorrida: { cuando: string; perfiles: number; acompanantes: number; copiasSuprimidas: number; avisosDeCierre: number; errores: string | null } | null;
};

async function hayMigracion(sb: SupabaseClient): Promise<boolean> {
  const { error } = await sb.from("salud_retencion_corridas").select("id").limit(1);
  return !error;
}

/** Lo que el proceso haría HOY. No escribe nada. */
export async function contarRetencion(hoy: string = diaEnZona(new Date())): Promise<ConteoDeRetencion> {
  const sb = createSupabaseAdminClient();
  const migracion = await hayMigracion(sb);
  const { datos } = await leer(sb, hoy, migracion);
  const plan = planDeRetencion(datos, hoy);
  let ultimaCorrida: ConteoDeRetencion["ultimaCorrida"] = null;
  if (migracion) {
    const { data } = await sb
      .from("salud_retencion_corridas")
      .select("corrida_at, perfiles, acompanantes, copias_suprimidas, avisos_de_cierre, errores")
      .order("corrida_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const u = data as { corrida_at: string; perfiles: number; acompanantes: number; copias_suprimidas: number; avisos_de_cierre: number; errores: string | null } | null;
    if (u) ultimaCorrida = { cuando: u.corrida_at, perfiles: u.perfiles, acompanantes: u.acompanantes, copiasSuprimidas: u.copias_suprimidas, avisosDeCierre: u.avisos_de_cierre, errores: u.errores };
  }
  return { dia: hoy, migracion, ...resumen(datos, plan), ultimaCorrida };
}

function resumen(d: DatosDeRetencion, p: PlanDeRetencion): Pick<ConteoDeRetencion, "perfiles" | "acompanantes" | "copias"> {
  return {
    perfiles: { conSalud: d.perfiles.length, seBorran: p.perfiles.length, seConservan: d.perfiles.length - p.perfiles.length },
    acompanantes: { conSalud: d.acompanantes.length, seBorran: p.acompanantes.length, seConservan: d.acompanantes.length - p.acompanantes.length },
    copias: { total: d.firmas.length, enUso: p.enUso, bloqueadas: p.bloqueadas, seSuprimen: p.copias.length, sinFecha: p.copiasSinFecha },
  };
}

// ── El correo de cierre ──────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Quién pudo abrir la lista de una salida: la casa, la operadora dueña de la
 * experiencia (si tiene panel) y su equipo con la facultad «Operar en campo».
 * Es la misma lista de `alcanceVeSalud`, dicha en correos.
 */
async function quienPudoAbrir(sb: SupabaseClient, experienceId: string): Promise<string[]> {
  const correos = new Set<string>([ADMIN_EMAIL.toLowerCase()]);
  const { data: exp } = await sb.from("experiences").select("operator_id").eq("id", experienceId).maybeSingle();
  const operatorId = (exp as { operator_id: string | null } | null)?.operator_id ?? null;
  if (!operatorId) return [...correos];
  const [{ data: op }, { data: rel }] = await Promise.all([
    sb.from("operators").select("email, panel_activo").eq("id", operatorId).maybeSingle(),
    sb.from("staff_operadoras").select("staff_id").eq("operator_id", operatorId),
  ]);
  const o = op as { email: string | null; panel_activo: boolean | null } | null;
  if (o?.email && o.panel_activo) correos.add(o.email.toLowerCase());
  const staffIds = ((rel ?? []) as { staff_id: string }[]).map((r) => r.staff_id);
  if (staffIds.length) {
    const { data: staff } = await sb.from("staff").select("email, facultades, activo").in("id", staffIds);
    for (const s of (staff ?? []) as { email: string | null; facultades: string[] | null; activo: boolean }[]) {
      if (s.activo && s.email && (s.facultades ?? []).includes("campo")) correos.add(s.email.toLowerCase());
    }
  }
  return [...correos];
}

async function mandarCierre(para: string, experiencia: string, salida: string, desde: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const asunto = asuntoDeCierre(experiencia);
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · ${esc(salida)}</div>
<div style="padding:18px 20px 6px;font-size:16px;font-weight:600;color:#20211c;">${esc(asunto)}</div>
<p style="padding:0 20px 20px;margin:0;font-size:14.5px;line-height:1.6;color:#20211c;">${esc(cuerpoDeCierre(desde))}</p>
</div></body>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
    body: JSON.stringify({ from: FROM, to: [para], subject: asunto, html }),
  });
  return r.ok;
}

async function avisarCierres(sb: SupabaseClient, l: Leido, hoy: string, errores: string[]): Promise<number> {
  const conLista = new Set(l.reservas.filter((r) => r.slot_id && HOLDING_STATUSES.includes(r.status)).map((r) => r.slot_id as string));
  let avisos = 0;
  for (const s of l.salidas) {
    const fin = finDeSalida(s);
    // Una salida cancelada no «terminó»; una sin nadie apuntado no tuvo lista.
    if (s.status === "cancelled" || !fin || !conLista.has(s.id)) continue;
    if (!tocaAvisoDeCierre(fin, s.salud_aviso_de ?? null, hoy)) continue;
    try {
      const { data: exp } = await sb.from("experiences").select("slug, data").eq("id", s.experience_id).maybeSingle();
      const e = exp as { slug: string; data: Partial<Experience> | null } | null;
      const experiencia = experienceTitle(e?.data ?? null, e?.slug || "Tu experiencia");
      const desde = diaEnPalabras(dejaDeMostrarseEl(fin));
      const para = await quienPudoAbrir(sb, s.experience_id);
      const r = await Promise.allSettled(para.map((p) => mandarCierre(p, experiencia, s.label || diaEnPalabras(fin), desde)));
      const salieron = r.filter((x) => x.status === "fulfilled" && x.value).length;
      if (!salieron) {
        errores.push(`aviso de cierre: no salió ningún correo de la salida ${s.id}`);
        continue;
      }
      // Se marca con el día de fin por el que se avisó: si después se
      // reprograma, su fin cambia y vuelve a avisar al terminar de verdad.
      const { error } = await sb.from("experience_slots").update({ salud_aviso_de: fin }).eq("id", s.id);
      if (error) errores.push(`aviso de cierre: salió pero no se marcó la salida ${s.id}: ${error.message}`);
      avisos += 1;
    } catch (e) {
      errores.push(`aviso de cierre de la salida ${s.id}: ${e instanceof Error ? e.message : "error"}`);
    }
  }
  return avisos;
}

// ── La corrida ───────────────────────────────────────────────────────────────

export type CorridaDeRetencion =
  | { ok: false; error: string }
  | { ok: true; dia: string; perfiles: number; acompanantes: number; copiasSuprimidas: number; avisosDeCierre: number; errores: string[] };

export async function correrRetencion(hoy: string = diaEnZona(new Date())): Promise<CorridaDeRetencion> {
  const sb = createSupabaseAdminClient();
  if (!(await hayMigracion(sb))) {
    return { ok: false, error: "La migración 0100 no está aplicada: la retención de salud no corre y no se borró nada." };
  }
  const l = await leer(sb, hoy, true);
  const plan = planDeRetencion(l.datos, hoy);
  const errores: string[] = [];

  // 1 · Perfiles vivos de titulares.
  let perfiles = 0;
  for (const ids of trozos(plan.perfiles)) {
    const { error, count } = await sb.from("medical_profiles").update(SIN_SALUD, { count: "exact" }).in("contact_id", ids);
    if (error) errores.push(`perfiles: ${error.message}`);
    else perfiles += count ?? 0;
  }
  // 2 · Perfiles vivos de acompañantes.
  let acompanantes = 0;
  for (const ids of trozos(plan.acompanantes)) {
    const { error, count } = await sb.from("dependents").update(SIN_SALUD, { count: "exact" }).in("id", ids);
    if (error) errores.push(`acompañantes: ${error.message}`);
    else acompanantes += count ?? 0;
  }
  // 3 · Copias firmadas que cumplieron dos años. La base vuelve a comprobar el
  //     plazo: si aquí hubiera un error de cuenta, el candado no lo deja pasar.
  let copiasSuprimidas = 0;
  for (const id of plan.copias) {
    const { data, error } = await sb.rpc("suprimir_salud_de_registro", { p_registro: id });
    if (error) errores.push(`copia ${id}: ${error.message}`);
    else if (data === true) copiasSuprimidas += 1;
  }
  // 4 · El correo de cierre a quien pudo abrir la lista.
  const avisosDeCierre = await avisarCierres(sb, l, hoy, errores);

  const { error: eCorrida } = await sb.from("salud_retencion_corridas").insert({
    dia: hoy,
    perfiles,
    acompanantes,
    copias_suprimidas: copiasSuprimidas,
    avisos_de_cierre: avisosDeCierre,
    errores: errores.length ? errores.join(" · ").slice(0, 2000) : null,
  });
  if (eCorrida) errores.push(`no se escribió la corrida: ${eCorrida.message}`);
  return { ok: true, dia: hoy, perfiles, acompanantes, copiasSuprimidas, avisosDeCierre, errores };
}
