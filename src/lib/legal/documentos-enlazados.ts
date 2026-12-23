// LOS DOCUMENTOS FIJOS QUE UNA EXPERIENCIA ENLAZA COMO DESLINDE (D35 de legal,
// 22 dic 2026, opción 1).
//
// Tres experiencias publicadas no usan el documento generado: «Ver documento
// completo» abre un PDF fijo de `public/legal/`, que trae mucho más que las
// cláusulas cortas de la pantalla (riesgos por actividad, declaraciones,
// Términos y Condiciones). Mientras legal no lleve ese contenido a las
// cláusulas (D28 §4), el PDF se queda y la firma guarda su dirección y su
// huella sha-256.
//
// Las tres condiciones de legal:
//   1. El registro no afirma que la persona vio el marco generado: guarda las
//      cláusulas de la pantalla y el archivo enlazado.
//   2. El archivo NO SE CAMBIA EN SU LUGAR: un PDF distinto lleva otro nombre.
//      El invariante 28 compara los bytes de cada archivo con esta tabla en
//      cada build y tumba el deploy si alguno cambió bajo el mismo nombre.
//   3. Al firmar, si la huella del archivo no es la registrada, no hay firma.
//      La huella va DENTRO del texto que se hashea: si esta tabla cambia entre
//      que la pantalla se enseñó y que se firma, la comparación falla. Y un
//      documento enlazado que no esté aquí no se puede firmar.

/** Ruta pública del archivo → sha-256 de sus bytes. */
export const DOCUMENTOS_ENLAZADOS: Readonly<Record<string, string>> = {
  "/legal/deslinde-el-bosque-de-los-volcanes.pdf": "6517cf067088489876bb9919b7600c8cf41a5412d582daafd11369a4b82dfab1",
  "/legal/deslinde-el-fondo-de-la-barranca.pdf": "999b81d222bb918733ddf8fa779c8e25c01836cba72425787cf8945ed73738b1",
  "/legal/deslinde-ensenada-de-muertos.pdf": "60b6589aa62bd1f71549e4f7177585993f236810e76d1fbe4508be0188d83320",
  "/legal/deslinde-recoleccion-de-hongos.pdf": "b1e53de19901af88ad15419b4eb435605b51d9f1133ecc4f2f706c73c9b16f99",
};

const SITIOS = new Set(["caminante.numanhub.com"]);

/** La ruta pública de una dirección de este sitio (absoluta o relativa). Null si es de otro lado. */
export function rutaPublica(url: string): string | null {
  const u = url.trim();
  if (u.startsWith("/") && !u.startsWith("//")) return u.split(/[?#]/)[0];
  try {
    const p = new URL(u);
    return p.protocol === "https:" && SITIOS.has(p.hostname) ? p.pathname : null;
  } catch {
    return null;
  }
}

/** La huella registrada de un documento enlazado. Null = no está registrado: no se puede firmar con él. */
export function huellaRegistrada(url: string): string | null {
  const ruta = rutaPublica(url);
  return ruta ? DOCUMENTOS_ENLAZADOS[ruta] ?? null : null;
}
