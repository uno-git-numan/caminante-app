// EL TEXTO FIRMADO, DEL LADO DEL SERVIDOR (D35 de legal, migración 0098).
//
// La huella, el guardado por huella y la lectura. El armador puro está en
// `deslinde-texto.ts`; aquí sólo lo que toca la base.
//
// Todas las funciones reciben el cliente: las usan la página, la acción de
// firma y el registro de constancias, que corre fuera de Next.

import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Experience } from "@/lib/experiences/types";
import type { QuienOrganiza } from "@/lib/legal/deslinde-doc";
import { leerTextoGuardado, limpiarHuella, serializarTexto, textoDelDeslinde, type TextoDeslinde } from "@/lib/legal/deslinde-texto";

/** sha-256 del texto en UTF-8, en hexadecimal. La base comprueba lo mismo (CHECK de la 0098). */
export const huellaDe = (texto: string): string => createHash("sha256").update(texto, "utf8").digest("hex");

export type Vigente = { texto: TextoDeslinde; plano: string; huella: string };

/** El texto de hoy de una experiencia, con su huella. Null si no hay deslinde que firmar. */
export function vigenteDe(exp: Experience | null | undefined, quien: QuienOrganiza): Vigente | null {
  const texto = textoDelDeslinde(exp, quien);
  if (!texto) return null;
  const plano = serializarTexto(texto);
  return { texto, plano, huella: huellaDe(plano) };
}

/**
 * Quién responde frente al participante (D22): con convenio firmado vende la
 * operadora a nombre propio; sin convenio vende NUMAN y ella opera en campo.
 * Es parte del texto: sale en el encabezado del documento.
 */
export async function quienOrganizaDe(
  sb: SupabaseClient,
  operatorId: string | null | undefined,
): Promise<{ organiza: QuienOrganiza; esLaCasa: boolean }> {
  if (!operatorId) return { organiza: { tipo: "casa" }, esLaCasa: true };
  const { data } = await sb.from("operators").select("es_la_casa, name, razon_social, rfc, convenio_firmado_at").eq("id", operatorId).maybeSingle();
  const op = data as { es_la_casa: boolean | null; name: string | null; razon_social: string | null; rfc: string | null; convenio_firmado_at: string | null } | null;
  const esLaCasa = op?.es_la_casa === true;
  const organiza: QuienOrganiza =
    esLaCasa || !op
      ? { tipo: "casa" }
      : op.convenio_firmado_at
        ? { tipo: "operadora", nombre: op.razon_social?.trim() || op.name?.trim() || "La operadora", rfc: op.rfc?.trim() || null }
        : { tipo: "sin-convenio", nombre: op.name?.trim() || "La operadora" };
  return { organiza, esLaCasa };
}

const faltaLaTabla = (e: { code?: string; message?: string } | null): boolean =>
  !!e && (e.code === "PGRST205" || e.code === "42P01" || /deslinde_textos|schema cache/i.test(e.message ?? ""));

/**
 * Guarda el texto por su huella. Idempotente: el mismo texto ya guardado no es
 * un error. `sin-tabla` = la 0098 no está aplicada (la firma sigue como antes).
 */
export async function guardarTexto(
  sb: SupabaseClient,
  v: Vigente,
  experienceId: string,
): Promise<{ ok: true } | { ok: false; sinTabla: boolean; error: string }> {
  const { error } = await sb.from("deslinde_textos").upsert({ huella: v.huella, texto: v.plano, experience_id: experienceId }, { onConflict: "huella", ignoreDuplicates: true });
  if (!error) return { ok: true };
  return { ok: false, sinTabla: faltaLaTabla(error), error: error.message };
}

export type TextoGuardado = { huella: string; texto: TextoDeslinde; experienceId: string | null; guardadoAt: string };

/** Un texto guardado, por su huella. Vuelve a comprobar la huella al leer. */
export async function textoPorHuella(sb: SupabaseClient, huella: string | null | undefined): Promise<TextoGuardado | null> {
  const h = limpiarHuella(huella);
  if (!h) return null;
  const { data, error } = await sb.from("deslinde_textos").select("huella, texto, experience_id, creado_at").eq("huella", h).maybeSingle();
  if (error || !data) return null;
  const fila = data as { huella: string; texto: string; experience_id: string | null; creado_at: string };
  if (huellaDe(fila.texto) !== fila.huella) return null;
  const texto = leerTextoGuardado(fila.texto);
  return texto ? { huella: fila.huella, texto, experienceId: fila.experience_id, guardadoAt: fila.creado_at } : null;
}

export type Constancia = { huella: string; tomadaAt: string; documentoUrl: string | null; documentoHuella: string | null };

/** La constancia de una experiencia (lo firmado antes de D35), si existe. */
export async function constanciaDe(sb: SupabaseClient, experienceId: string): Promise<Constancia | null> {
  const { data, error } = await sb.from("deslinde_constancias").select("huella, tomada_at, documento_url, documento_huella").eq("experience_id", experienceId).maybeSingle();
  if (error || !data) return null;
  const f = data as { huella: string; tomada_at: string; documento_url: string | null; documento_huella: string | null };
  return { huella: f.huella, tomadaAt: f.tomada_at, documentoUrl: f.documento_url, documentoHuella: f.documento_huella };
}

/** sha-256 de los bytes de un archivo (el PDF que una experiencia enlazaba). */
export const huellaDeBytes = (b: ArrayBuffer | Uint8Array): string => createHash("sha256").update(b instanceof Uint8Array ? b : new Uint8Array(b)).digest("hex");

export type ResultadoConstancias = {
  experiencias: {
    slug: string;
    firmasSinTexto: number;
    estado: "registrada" | "ya-tenia" | "sin-deslinde" | "por-registrar" | "error";
    huella: string | null;
    /** El documento propio que enlazaba (PDF fijo), con su huella, si lo había. */
    documentoUrl?: string | null;
    documentoHuella?: string | null;
    detalle?: string;
  }[];
};

/**
 * LA CONSTANCIA DE LO YA FIRMADO (D35, una sola vez).
 *
 * Las firmas anteriores a D35 no guardaron su texto y `registrations` no se
 * edita. Lo que sí se puede dejar escrito es el deslinde que cada experiencia
 * con firmas tenía guardado el día en que se construyó esto: «texto vigente
 * al <fecha>». No dice que sea lo que cada quien firmó; dice qué había ese día.
 *
 * Si la experiencia enlaza un documento propio (un PDF fijo), la constancia
 * lleva su dirección y la huella de ESE archivo (condición de legal): es lo
 * que la persona abría. Si el archivo no se puede leer, esa experiencia no se
 * registra: una constancia sin la huella de lo que se abría no sirve.
 *
 * Sin `aplicar` sólo cuenta. Con `aplicar` escribe; es idempotente (una
 * constancia por experiencia, y la tabla no se edita).
 */
export async function registrarConstancias(
  sb: SupabaseClient,
  o: { aplicar: boolean; nota: string; quien?: string | null; bytesDe: (url: string) => Promise<ArrayBuffer | Uint8Array | null> },
): Promise<ResultadoConstancias> {
  const { data: regs, error } = await sb.from("registrations").select("experience_id, deslinde_huella");
  if (error) throw new Error(`No se pudieron leer las firmas: ${error.message}`);
  const sinTexto = new Map<string, number>();
  for (const r of (regs ?? []) as { experience_id: string; deslinde_huella: string | null }[]) {
    if (!r.deslinde_huella) sinTexto.set(r.experience_id, (sinTexto.get(r.experience_id) ?? 0) + 1);
  }
  const out: ResultadoConstancias = { experiencias: [] };
  for (const [experienceId, n] of sinTexto) {
    const { data: e } = await sb.from("experiences").select("slug, data, operator_id").eq("id", experienceId).maybeSingle();
    const fila = e as { slug: string; data: Experience | null; operator_id: string | null } | null;
    const slug = fila?.slug ?? experienceId;
    const ya = await constanciaDe(sb, experienceId);
    if (ya) {
      out.experiencias.push({ slug, firmasSinTexto: n, estado: "ya-tenia", huella: ya.huella, documentoUrl: ya.documentoUrl, documentoHuella: ya.documentoHuella });
      continue;
    }
    const { organiza } = await quienOrganizaDe(sb, fila?.operator_id);
    const v = vigenteDe(fila?.data, organiza);
    if (!v) {
      // Tiene firmas pero hoy no tiene deslinde activo o cláusulas: no hay texto que dejar escrito.
      out.experiencias.push({ slug, firmasSinTexto: n, estado: "sin-deslinde", huella: null });
      continue;
    }
    const documentoUrl = v.texto.documento?.url ?? null;
    let documentoHuella: string | null = null;
    if (documentoUrl) {
      const bytes = await o.bytesDe(documentoUrl).catch(() => null);
      if (!bytes) {
        out.experiencias.push({ slug, firmasSinTexto: n, estado: "error", huella: v.huella, documentoUrl, detalle: "No se pudo leer el documento enlazado; no se registra sin su huella." });
        continue;
      }
      documentoHuella = huellaDeBytes(bytes);
      // Lo que el sitio sirve tiene que ser lo registrado: si no, el archivo
      // cambió en su lugar y la constancia mentiría.
      if (documentoHuella !== v.texto.documento?.huella) {
        out.experiencias.push({ slug, firmasSinTexto: n, estado: "error", huella: v.huella, documentoUrl, documentoHuella, detalle: "El documento que se sirve no es el registrado (documentos-enlazados.ts)." });
        continue;
      }
    }
    if (!o.aplicar) {
      out.experiencias.push({ slug, firmasSinTexto: n, estado: "por-registrar", huella: v.huella, documentoUrl, documentoHuella });
      continue;
    }
    const g = await guardarTexto(sb, v, experienceId);
    if (!g.ok) {
      out.experiencias.push({ slug, firmasSinTexto: n, estado: "error", huella: v.huella, detalle: g.error });
      continue;
    }
    const { error: errC } = await sb.from("deslinde_constancias").insert({
      experience_id: experienceId,
      huella: v.huella,
      nota: o.nota,
      registrada_por: o.quien ?? null,
      ...(documentoUrl ? { documento_url: documentoUrl, documento_huella: documentoHuella } : {}),
    });
    out.experiencias.push(
      errC
        ? { slug, firmasSinTexto: n, estado: "error", huella: v.huella, documentoUrl, documentoHuella, detalle: errC.message }
        : { slug, firmasSinTexto: n, estado: "registrada", huella: v.huella, documentoUrl, documentoHuella },
    );
  }
  out.experiencias.sort((a, b) => a.slug.localeCompare(b.slug));
  return out;
}
