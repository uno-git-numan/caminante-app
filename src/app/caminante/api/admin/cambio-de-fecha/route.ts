import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { alcanceActual } from "@/lib/auth/alcance";
import { alcanceDevuelve } from "@/lib/auth/devoluciones";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { BUCKET_CAMBIO, rutaDePruebaValida } from "@/lib/cancelacion/cambio-fecha";

// LAS PRUEBAS DE UN CAMBIO DE FECHA (D33 de legal, 0095).
//
// Tres cosas se guardan aquí, todas en el bucket PRIVADO `cambio-de-fecha`:
//   · la prueba del aviso que se dio por fuera (chat exportado o capturas);
//   · la prueba de lo que cada persona contestó, cuando la casa lo registra a mano;
//   · el documento que acredita la fuerza mayor, si esa fue la causa.
// Se guarda la RUTA y se ve con una URL firmada de vida corta. No salen a
// ninguna herramienta externa: traen nombres y teléfonos de clientes.
//
// Mismo criterio que las devoluciones.

export const runtime = "nodejs";

const MAX_BYTES = 15 * 1024 * 1024;
// El chat exportado de WhatsApp es un .txt o un .zip (con adjuntos).
const EXT: Record<string, string> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "application/pdf": "pdf",
  "text/plain": "txt",
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
};
const FIRMA_SEGUNDOS = 300;

// Quien puede devolver y reprogramar (`lib/auth/devoluciones.ts`): la casa, o
// el equipo de una operadora de la casa con la facultad `devoluciones`.
async function esLaCasa(): Promise<boolean> {
  return alcanceDevuelve(await alcanceActual());
}

// POST /caminante/api/admin/cambio-de-fecha → { path }
export async function POST(request: Request) {
  if (!(await esLaCasa())) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Falta el archivo." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Máximo 15 MB." }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext) return NextResponse.json({ error: "Sube una imagen, un PDF, o el chat exportado (.txt o .zip)." }, { status: 400 });

  // Nombre aleatorio: el original no aporta nada dentro del bucket.
  const path = `${new Date().toISOString().slice(0, 7)}/${randomBytes(16).toString("hex")}.${ext}`;
  const sb = createSupabaseAdminClient();
  const { error } = await sb.storage.from(BUCKET_CAMBIO).upload(path, Buffer.from(await file.arrayBuffer()), {
    contentType: file.type,
    upsert: false,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ path });
}

// GET /caminante/api/admin/cambio-de-fecha?path=… → 302 a una URL firmada
export async function GET(request: Request) {
  if (!(await esLaCasa())) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  const path = new URL(request.url).searchParams.get("path") || "";
  if (!rutaDePruebaValida(path)) return NextResponse.json({ error: "Ruta inválida." }, { status: 400 });
  const sb = createSupabaseAdminClient();
  const { data, error } = await sb.storage.from(BUCKET_CAMBIO).createSignedUrl(path, FIRMA_SEGUNDOS);
  if (error || !data) return NextResponse.json({ error: error?.message || "No encontrado." }, { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
