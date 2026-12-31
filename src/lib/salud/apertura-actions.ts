"use server";

// ABRIR UNA COPIA BLOQUEADA DE SALUD — sólo la casa, con motivo y bitácora
// (D34 de legal, punto 3; migración 0100).
//
// Tres días después de que termina una salida, la copia de salud del registro
// firmado deja de mostrarse en todos lados. No se vacía: es la constancia de
// lo que la persona declaró, y se conserva dos años por si hay una
// reclamación. Para leerla hay UNA puerta, y es ésta:
//
//   · sólo la cuenta de la casa. Ni la operadora, ni su equipo con «Operar en
//     campo», ni el equipo con «Reprogramar y devolver» (condición de legal);
//   · con un motivo de la lista cerrada de legal;
//   · y la apertura se escribe en `salud_aperturas` ANTES de leer el
//     contenido. Si la bitácora no se pudo escribir, no se enseña nada.
//
// La base repite las tres cosas: el candado de `salud_aperturas` sólo acepta
// un correo de la casa, un motivo de la lista y una copia que no esté
// suprimida.

import { alcanceActual } from "@/lib/auth/alcance";
import { getCurrentUser } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { diaEnPalabras, diaEnZona } from "@/lib/fecha/zona";
import { CAMPOS_DE_SALUD, MOTIVOS_DE_APERTURA, enUso, type CampoDeSalud, type MotivoDeApertura } from "./retencion";

export type SaludDePersona = { nombre: string; acompanante: boolean } & Record<CampoDeSalud, string | null>;

export type CopiaAbierta =
  | { ok: false; error: string }
  | { ok: true; firmadaEl: string; personas: SaludDePersona[] };

const UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

function seis(snap: Record<string, unknown> | null | undefined): Record<CampoDeSalud, string | null> {
  const out = {} as Record<CampoDeSalud, string | null>;
  for (const c of CAMPOS_DE_SALUD) {
    const v = snap?.[c];
    out[c] = typeof v === "string" && v.trim() !== "" ? v.trim() : null;
  }
  return out;
}

export async function abrirCopiaBloqueada(registroId: string, motivo: string): Promise<CopiaAbierta> {
  if ((await alcanceActual())?.tipo !== "casa") return { ok: false, error: "Sólo la cuenta de la casa abre una copia bloqueada." };
  if (!UUID.test(registroId || "")) return { ok: false, error: "Elige de quién es la copia." };
  if (!(MOTIVOS_DE_APERTURA as readonly string[]).includes(motivo)) return { ok: false, error: "Elige el motivo." };
  const quien = (await getCurrentUser())?.email?.toLowerCase() ?? null;
  if (!quien) return { ok: false, error: "No se pudo identificar tu sesión: vuelve a entrar e inténtalo otra vez." };

  const sb = createSupabaseAdminClient();
  const { data: g, error: eReg } = await sb
    .from("registrations")
    .select("id, reservation_id, signed_at, salud_suprimida_at")
    .eq("id", registroId)
    .maybeSingle();
  if (eReg) return { ok: false, error: "Todavía no se puede abrir: la retención de salud no está activada en la base." };
  const reg = g as { id: string; reservation_id: string; signed_at: string; salud_suprimida_at: string | null } | null;
  if (!reg) return { ok: false, error: "Ese registro no existe." };
  if (reg.salud_suprimida_at) {
    return { ok: false, error: `La salud de esta copia se suprimió el ${diaEnPalabras(diaEnZona(reg.salud_suprimida_at))}: ya no hay contenido que abrir.` };
  }

  // ¿De verdad está bloqueada? Si la salida sigue en uso, la lista la enseña
  // a quien opera y no hay nada que abrir aquí.
  const { data: r } = await sb.from("reservations").select("slot_id, status").eq("id", reg.reservation_id).maybeSingle();
  const resv = r as { slot_id: string | null; status: string } | null;
  let fin: string | null = null;
  if (resv?.slot_id) {
    const { data: s } = await sb.from("experience_slots").select("starts_at, ends_at").eq("id", resv.slot_id).maybeSingle();
    const slot = s as { starts_at: string | null; ends_at: string | null } | null;
    const t = slot?.ends_at ?? slot?.starts_at ?? null;
    fin = t ? diaEnZona(t) : null;
  }
  if (enUso({ fin, cancelada: resv?.status === "cancelled" }, diaEnZona(new Date()))) {
    return { ok: false, error: "Esta copia no está bloqueada: la salida sigue en uso y la lista la muestra a quien opera." };
  }

  // La bitácora va PRIMERO. Sin ella no se lee el contenido.
  const { error: eBit } = await sb.from("salud_aperturas").insert({ registration_id: reg.id, motivo: motivo as MotivoDeApertura, quien });
  if (eBit) {
    console.error("abrirCopiaBloqueada · no se escribió la bitácora:", eBit.message);
    return { ok: false, error: "No se pudo dejar constancia de la apertura, así que no se abrió. Inténtalo de nuevo." };
  }

  const { data: c, error: eCopia } = await sb
    .from("registrations")
    .select("medical_snapshot, identity_snapshot, participants")
    .eq("id", reg.id)
    .maybeSingle();
  if (eCopia || !c) return { ok: false, error: "La apertura quedó anotada, pero no se pudo leer la copia. Inténtalo de nuevo." };
  const copia = c as {
    medical_snapshot: Record<string, unknown> | null;
    identity_snapshot: { full_name?: string } | null;
    participants: { full_name?: string; medical_snapshot?: Record<string, unknown> }[] | null;
  };
  return {
    ok: true,
    firmadaEl: diaEnPalabras(diaEnZona(reg.signed_at)),
    personas: [
      { nombre: copia.identity_snapshot?.full_name || "Titular", acompanante: false, ...seis(copia.medical_snapshot) },
      ...(copia.participants ?? []).map((p) => ({ nombre: p.full_name || "Acompañante", acompanante: true, ...seis(p.medical_snapshot) })),
    ],
  };
}
