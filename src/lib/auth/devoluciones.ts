// QUIÉN PUEDE DEVOLVER DINERO Y REPROGRAMAR UNA SALIDA COBRADA.
//
// Una sola respuesta para las dos familias de actos que mueven dinero de
// clientes desde Salidas: los reembolsos (`lib/payments/reembolsos.ts`) y el
// cambio de fecha (`lib/cancelacion/cambio-fecha-actions.ts`), más las rutas
// que guardan sus pruebas.
//
//   · LA CASA: siempre, sobre cualquier salida.
//   · EL EQUIPO DE UNA OPERADORA DE LA CASA con la facultad `devoluciones`
//     (0097): sobre las salidas de ESA operadora, con ese sombrero puesto.
//   · Nadie más. Ni la dueña de una operadora externa, ni su equipo, ni el
//     equipo de numan (alcance `equipo`).
//
// De dónde sale (Luis, 22 dic 2026): la salida del Izta cambió de fecha, varias
// personas pidieron su devolución y quien las atiende es Catalina, que es
// equipo de Caminante. Hasta ese día sólo la casa podía («lo que el equipo
// nunca: reembolsos», 0070): cada devolución esperaba a Luis.
//
// ⚠️ SÓLO OPERADORAS DE LA CASA (`operators.propia`). El dinero que se devuelve
// sale de la cuenta de la casa: por eso la facultad no vale con el sombrero de
// una operadora externa aunque la fila la traiga, y por eso una operadora no se
// la puede dar a su propio equipo (no está en `FACULTADES_DE_OPERADORA`).
//
// ⚠️ SE DECIDE POR QUIÉN SOY, NUNCA POR LO QUE MIRO (invariante #26). La casa
// con cualquier sombrero sigue siendo la casa.

import { alcanceActual, alcanzaSlot, equipoDelAlcance, esOperador, type Alcance } from "@/lib/auth/alcance";
import { tieneFacultad } from "@/lib/equipo/facultades";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notifyActoDelEquipo, type ActoDelEquipo } from "@/lib/notifications/notify-equipo";

export type QuienDevuelve =
  | { ok: true; quien: string | null; casa: boolean; alcance: Alcance; /** Nombre en el equipo; null si es la casa. */ nombre: string | null }
  | { ok: false; error: string };

const NO = "Las devoluciones y los cambios de fecha los hace Caminante: el dinero sale de su cuenta.";

/** ¿Este alcance puede devolver y reprogramar? No dice sobre CUÁL salida: eso es `devuelveEnSalida`. */
export async function alcanceDevuelve(alcance: Alcance | null): Promise<boolean> {
  if (!alcance) return false;
  if (alcance.tipo === "casa") return true;
  if (!esOperador(alcance) || !alcance.equipo) return false;
  if (!tieneFacultad(alcance.equipo, "devoluciones")) return false;
  const sb = createSupabaseAdminClient();
  const { data, error } = await sb.from("operators").select("propia").eq("id", alcance.operatorId).maybeSingle();
  // Sin poder confirmar que la operadora es de la casa, no: el menor privilegio.
  if (error || !data) return false;
  return (data as { propia: boolean | null }).propia === true;
}

/** La guarda de las server actions: quién es y si puede. */
export async function quienDevuelve(): Promise<QuienDevuelve> {
  const alcance = await alcanceActual();
  if (!alcance) return { ok: false, error: "No autorizado. Inicia sesión." };
  if (!(await alcanceDevuelve(alcance))) return { ok: false, error: NO };
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  const casa = alcance.tipo === "casa";
  return { ok: true, quien: data.user?.id ?? null, casa, alcance, nombre: casa ? null : equipoDelAlcance(alcance)?.nombre ?? null };
}

/**
 * ¿Esta salida es de las suyas? La casa, todas. El equipo, las de la operadora
 * de su sombrero. Va DESPUÉS de `quienDevuelve` en cada acción: el id de la
 * salida o de la reserva viaja desde el navegador y cambiarlo es abrir el
 * inspector.
 */
export async function devuelveEnSalida(q: Extract<QuienDevuelve, { ok: true }>, slotId: string | null | undefined): Promise<boolean> {
  if (q.casa) return true;
  if (!slotId) return false;
  return alcanzaSlot(q.alcance, slotId);
}

export const FUERA_DE_SU_ALCANCE = "Esa salida no es de la operadora con la que estás trabajando.";

/**
 * Si lo hizo el equipo y no la casa, la casa se entera en el momento: el
 * dinero sale de su cuenta. Best-effort; el rastro que vale es el de la base.
 */
export async function avisarALaCasaSiEquipo(
  q: Extract<QuienDevuelve, { ok: true }>,
  slotId: string | null | undefined,
  acto: ActoDelEquipo["acto"],
  detalle: string,
  montoMxn?: number | null,
): Promise<void> {
  if (q.casa) return;
  try {
    const sb = createSupabaseAdminClient();
    const { data } = slotId
      ? await sb.from("experience_slots").select("label, experiences ( slug, data )").eq("id", slotId).maybeSingle()
      : { data: null };
    const fila = data as { label?: string | null; experiences?: { slug?: string | null; data?: { cardTitle?: string; title?: string; titleAccent?: string } | null } | null } | null;
    const d = fila?.experiences?.data;
    const experiencia = d?.cardTitle || [d?.title, d?.titleAccent].filter(Boolean).join(" ").trim() || fila?.experiences?.slug || "—";
    await notifyActoDelEquipo({ quien: q.nombre || "Equipo", acto, experiencia, salida: fila?.label || "—", detalle, montoMxn });
  } catch (e) {
    console.error("avisarALaCasaSiEquipo:", e);
  }
}
