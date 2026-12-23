import { NextResponse } from "next/server";
import { alcanceActual } from "@/lib/auth/alcance";
import { getCurrentUser } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { registrarConstancias } from "@/lib/legal/deslinde-firmado";

// LA CONSTANCIA DE LO YA FIRMADO (D35 de legal, 0098). Sólo la casa.
//
// Las firmas anteriores a D35 no guardaron su texto. Esto deja escrito, UNA
// vez por experiencia, el deslinde que tenía guardado ese día, y —si enlazaba
// un PDF fijo— la dirección y la huella de ese archivo.
//
//   GET  → cuenta y enseña qué se registraría. No escribe.
//   POST → registra. Idempotente: una constancia por experiencia.
//
// No tiene pantalla a propósito: se corre una vez, con la aprobación de Luis.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NOTA = "Deslinde guardado en la experiencia el día de la constancia (D35). Las firmas anteriores no guardaron su texto.";

// El documento enlazado se lee de su dirección pública (los PDF viven en
// /legal/ de este mismo sitio). Sólo https y con tope de tamaño.
async function bytesDe(url: string): Promise<ArrayBuffer | null> {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    const r = await fetch(u, { cache: "no-store" });
    if (!r.ok) return null;
    const b = await r.arrayBuffer();
    return b.byteLength > 0 && b.byteLength <= 20 * 1024 * 1024 ? b : null;
  } catch {
    return null;
  }
}

async function correr(aplicar: boolean) {
  if ((await alcanceActual())?.tipo !== "casa") return NextResponse.json({ error: "Sólo la casa." }, { status: 403 });
  const user = await getCurrentUser();
  try {
    const r = await registrarConstancias(createSupabaseAdminClient(), { aplicar, nota: NOTA, quien: user?.id ?? null, bytesDe });
    return NextResponse.json({ aplicado: aplicar, ...r });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo." }, { status: 500 });
  }
}

export const GET = () => correr(false);
export const POST = () => correr(true);
