import "server-only";

// EL FLYER DE UNA SOLA SALIDA (Luis, 30 dic 2026).
//
// El flyer de una experiencia lista TODAS sus fechas abiertas en la portada
// («3 fechas: …») y su botón lleva a la reserva pública. Para un grupo privado
// eso no sirve: el cartel que se le manda al grupo tiene que decir SU fecha y
// llevar a SU espacio. Con `?salida=<id>` las dos páginas del flyer (PDF y
// redes) enseñan sólo esa salida, y si es privada el botón lleva a su liga.

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { fetchOpenSlotsForTemplate, type SlotAvailabilityPublic } from "@/lib/experiences/availability";
import { ligaDelEspacio } from "@/lib/grupo/espacio";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type FlyerDeSalida = {
  slots: SlotAvailabilityPublic[];
  /** A dónde lleva el botón del cierre. `null` = la reserva pública de la experiencia. */
  reservaUrl: string | null;
  /** La fecha, para el nombre del archivo. «» si es el flyer de toda la experiencia. */
  etiqueta: string;
};

/**
 * Las salidas que van en el flyer. Sin `salida`, todas las abiertas (el flyer
 * de siempre). Con `salida`, sólo ésa; `null` si no existe, no es de esta
 * experiencia o se canceló.
 */
export async function salidasDelFlyer(experienceId: string, salida: string | undefined): Promise<FlyerDeSalida | null> {
  if (!salida) return { slots: await fetchOpenSlotsForTemplate(experienceId, { includePrivate: true }), reservaUrl: null, etiqueta: "" };
  if (!UUID.test(salida)) return null;
  const slots = await fetchOpenSlotsForTemplate(experienceId, { includePrivate: true, soloSalida: salida });
  if (slots.length !== 1) return null;
  const { data } = await createSupabaseAdminClient().from("experience_slots").select("access_token").eq("id", salida).maybeSingle();
  const token = (data as { access_token: string | null } | null)?.access_token ?? null;
  return { slots, reservaUrl: token ? ligaDelEspacio(token) : null, etiqueta: slots[0].label };
}
