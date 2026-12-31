import { NextResponse } from "next/server";
import { alcanceActual } from "@/lib/auth/alcance";
import { contarRetencion } from "@/lib/salud/retencion-servidor";

// LA RETENCIÓN DE SALUD, EN NÚMEROS (D34 de legal, 0100). Sólo la casa.
//
//   GET → qué haría hoy el proceso diario (cuántos perfiles vivos se borran,
//         cuántos se conservan, cuántas copias firmadas están bloqueadas o en
//         uso, cuántas se suprimen) y qué hizo la última corrida.
//
// No escribe y no tiene POST a propósito: borrar lo hace sólo el cron, una vez
// al día. Esto es para ver el conteo antes de aprobar y para comprobar después
// que corre. Devuelve números; ningún nombre ni dato de salud.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if ((await alcanceActual())?.tipo !== "casa") return NextResponse.json({ error: "Sólo la casa." }, { status: 403 });
  try {
    return NextResponse.json(await contarRetencion());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo." }, { status: 500 });
  }
}
