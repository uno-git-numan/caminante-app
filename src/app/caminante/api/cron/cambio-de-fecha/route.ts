import { NextResponse } from "next/server";
import { revisarCambiosDeFecha } from "@/lib/cancelacion/cambio-fecha-servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Cron (Vercel, diario 9:10 CDMX): los cambios de fecha con reservas que no han
// respondido (D33 de legal, §5 y §7).
//  · Un día hábil antes del plazo → el recordatorio (mismo correo, otro
//    asunto), una sola vez, sólo a quien no ha respondido.
//  · Ese día, y cada día de los tres últimos antes de la salida nueva → aviso a
//    la casa: toda reserva sin aceptación se devuelve al 100 % antes de salir.
// El sistema nunca devuelve solo. Inerte antes de la 0095.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await revisarCambiosDeFecha()) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "error" }, { status: 500 });
  }
}
