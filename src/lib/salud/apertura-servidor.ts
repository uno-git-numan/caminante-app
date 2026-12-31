import "server-only";

// Lo que la pantalla del roster necesita para enseñarle a la CASA las copias
// bloqueadas de una salida: cuáles ya se suprimieron y quién las ha abierto.
// Sin contenido de salud: eso sólo sale de `abrirCopiaBloqueada`.

import { alcanceActual } from "@/lib/auth/alcance";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { diaEnPalabras, diaEnZona } from "@/lib/fecha/zona";
import { MOTIVO, type MotivoDeApertura } from "./retencion";

export type AperturaEnPantalla = { registroId: string; cuando: string; motivo: string; quien: string };

export type CopiasDeLaSalida = {
  /** ¿Está aplicada la 0100? Sin ella no hay bitácora y no se abre nada. */
  disponible: boolean;
  /** Registros cuya salud ya se suprimió → el día, en palabras. */
  suprimidas: Record<string, string>;
  /** Las aperturas de estas copias, la más reciente primero. */
  aperturas: AperturaEnPantalla[];
};

/** Null si quien mira no es la casa: no ve ni el bloque. */
export async function copiasDeLaSalida(registroIds: string[]): Promise<CopiasDeLaSalida | null> {
  if ((await alcanceActual())?.tipo !== "casa") return null;
  const ids = [...new Set(registroIds)];
  if (!ids.length) return { disponible: true, suprimidas: {}, aperturas: [] };
  const sb = createSupabaseAdminClient();
  const [sup, ap] = await Promise.all([
    sb.from("registrations").select("id, salud_suprimida_at").in("id", ids),
    sb.from("salud_aperturas").select("registration_id, motivo, quien, abierta_at").in("registration_id", ids).order("abierta_at", { ascending: false }),
  ]);
  if (sup.error || ap.error) return { disponible: false, suprimidas: {}, aperturas: [] };
  const suprimidas: Record<string, string> = {};
  for (const g of (sup.data ?? []) as { id: string; salud_suprimida_at: string | null }[]) {
    if (g.salud_suprimida_at) suprimidas[g.id] = diaEnPalabras(diaEnZona(g.salud_suprimida_at));
  }
  return {
    disponible: true,
    suprimidas,
    aperturas: ((ap.data ?? []) as { registration_id: string; motivo: MotivoDeApertura; quien: string; abierta_at: string }[]).map((a) => ({
      registroId: a.registration_id,
      cuando: diaEnPalabras(diaEnZona(a.abierta_at)),
      motivo: MOTIVO[a.motivo] ?? a.motivo,
      quien: a.quien,
    })),
  };
}
