import { NextResponse } from "next/server";
import { correrRetencion } from "@/lib/salud/retencion-servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Cron diario (Vercel): la retención de datos de salud (D34 de legal).
//
//   · borra el perfil vivo de quien ya no tiene una salida en uso (tres días
//     naturales después de que terminó la última);
//   · suprime los seis campos de las copias firmadas que cumplieron dos años;
//   · le manda a quien pudo abrir la lista el correo «la salida terminó:
//     destruye la lista».
//
// Corre a las 14:30 UTC (8:30 CDMX), después de `cerrar-salidas`. La regla y
// el porqué están en `lib/salud/retencion.ts` y `retencion-servidor.ts`.
//
// ⚠️ Sin la migración 0100 no hace nada y lo dice. Lo que devuelve y lo que
// escribe en su tabla son NÚMEROS: nunca un nombre ni un dato de salud.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  try {
    const r = await correrRetencion();
    if (!r.ok) console.error("cron salud:", r.error);
    else if (r.errores.length) console.error("cron salud · con errores:", r.errores.join(" · "));
    return NextResponse.json(r, { status: r.ok ? 200 : 503 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "error" }, { status: 500 });
  }
}
