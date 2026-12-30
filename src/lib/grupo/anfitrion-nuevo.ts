// EL ANFITRIÓN QUE TODAVÍA NO ES CLIENTE. Puro.
//
// Un grupo privado sólo se abría con alguien de la lista de clientes: para un
// grupo de gente nueva había que ir primero a Comunidad a abrirle su tarjeta.
// Aquí se valida lo mínimo para abrirle ficha desde «+ Agregar salida»: su
// nombre y por dónde le llega su liga (celular o correo; con uno basta).

import { normalizeEmail, normalizePhoneMX } from "@/lib/crm/contacts";

export type AnfitrionNuevo =
  | { ok: true; nombre: string; /** E.164, «+52…». */ celular: string | null; correo: string | null }
  | { ok: false; error: string };

export function anfitrionNuevoValido(i: { nombre: string; telefono: string; correo: string }): AnfitrionNuevo {
  const nombre = (i.nombre || "").trim().replace(/\s+/g, " ");
  if (nombre.length < 2) return { ok: false, error: "Escribe el nombre del anfitrión." };
  const correoTxt = (i.correo || "").trim();
  const telTxt = (i.telefono || "").trim();
  if (!correoTxt && !telTxt) {
    return { ok: false, error: "El anfitrión necesita un celular o un correo: por ahí le llega su liga y con eso entra a su espacio." };
  }
  let correo: string | null = null;
  if (correoTxt) {
    correo = normalizeEmail(correoTxt);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return { ok: false, error: "Ese correo no se ve completo." };
  }
  let celular: string | null = null;
  if (telTxt) {
    const digitos = telTxt.replace(/\D/g, "");
    // Con «+» y otro país se respeta como viene; si no, es de México a 10 dígitos.
    if (telTxt.startsWith("+") && !digitos.startsWith("52")) {
      if (digitos.length < 8 || digitos.length > 15) return { ok: false, error: "Ese celular no se ve completo." };
      celular = `+${digitos}`;
    } else {
      const diez = normalizePhoneMX(telTxt);
      if (!diez) return { ok: false, error: "El celular lleva 10 dígitos." };
      celular = `+52${diez}`;
    }
  }
  return { ok: true, nombre, celular, correo };
}
