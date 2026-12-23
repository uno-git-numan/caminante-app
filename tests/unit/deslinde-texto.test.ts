// EL TEXTO QUE SE FIRMA (D35 de legal, 0098).
//
// Lo que se afirma: el texto sale de un solo armador, su huella cambia con
// cualquier palabra y sólo con eso, no lleva datos de quien firma, y lo que se
// guarda se puede volver a leer tal cual.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Experience } from "@/lib/experiences/types";
import { huellaDe, huellaDeBytes, vigenteDe } from "@/lib/legal/deslinde-firmado";
import { MARCA_OPCIONAL, NOTA_CONSTANCIA, NOTA_FIRMADO, TITULO_ACEPTACION, eleccionesDe } from "@/lib/legal/deslinde-frases";
import {
  ES_HUELLA,
  ES_UUID,
  documentoSinRegistro,
  FRASE_ACEPTACION,
  FRASE_FIRMA,
  MENSAJE_TEXTO_CAMBIO,
  leerTextoGuardado,
  ligaDeFirma,
  limpiarHuella,
  serializarTexto,
  textoDelDeslinde,
} from "@/lib/legal/deslinde-texto";
import { clausulasEstandar } from "@/lib/legal/clausulas-estandar";
import { DOCUMENTOS_ENLAZADOS, huellaRegistrada } from "@/lib/legal/documentos-enlazados";

const leer = (f: string) => readFileSync(join(process.cwd(), f), "utf8");

const exp = (cambios: Partial<NonNullable<Experience["registration"]>> = {}): Experience =>
  ({
    slug: "prueba",
    cardTitle: "Caminata de prueba",
    cardPloc: "Estado de México",
    registration: {
      active: true,
      marco: 2,
      waiverVersion: "v1",
      waiverClauses: clausulasEstandar({ actividad: "senderismo", edadMinima: 18, conSeguro: false }),
      ...cambios,
    },
  }) as unknown as Experience;

describe("el armador único", () => {
  it("sin registro activo o sin cláusulas no hay texto que firmar", () => {
    expect(textoDelDeslinde(null, { tipo: "casa" })).toBeNull();
    expect(textoDelDeslinde(exp({ active: false }), { tipo: "casa" })).toBeNull();
    expect(textoDelDeslinde(exp({ waiverClauses: [] }), { tipo: "casa" })).toBeNull();
  });

  it("trae todo lo que el documento enseña: encabezado, cláusulas en orden, secciones, pie y la aceptación", () => {
    const e = exp();
    const t = textoDelDeslinde(e, { tipo: "casa" })!;
    expect(t.v).toBe(1);
    expect(t.encabezado.map((x) => x.etiqueta)).toEqual(["Organiza", "Ubicación", "RFC · Domicilio", "Contacto", "Versión del documento"]);
    const esperadas = clausulasEstandar({ actividad: "senderismo", edadMinima: 18, conSeguro: false })!;
    expect(t.declaraciones.clausulas.map((c) => c.texto)).toEqual(esperadas.map((c) => c.texto));
    expect(t.declaraciones.clausulas.filter((c) => c.opcional).length).toBe(esperadas.filter((c) => !c.obligatoria).length);
    expect(t.secciones.length).toBeGreaterThan(0);
    expect(t.aceptacion).toEqual({ casilla: FRASE_ACEPTACION, firma: FRASE_FIRMA });
  });

  it("el encabezado nombra a quien vende: la operadora con convenio, o NUMAN con ella en campo", () => {
    const conConvenio = textoDelDeslinde(exp(), { tipo: "operadora", nombre: "Operadora Ejemplo, S.A.", rfc: "OEJ010101AAA" })!;
    expect(conConvenio.encabezado[0].texto).toContain("Operadora Ejemplo, S.A., RFC OEJ010101AAA");
    expect(conConvenio.encabezado.some((x) => x.etiqueta === "Plataforma")).toBe(true);
    const sin = textoDelDeslinde(exp(), { tipo: "sin-convenio", nombre: "Operadora Ejemplo" })!;
    expect(sin.encabezado.find((x) => x.etiqueta === "Opera en campo")?.texto).toBe("Operadora Ejemplo");
  });

  it("no lleva ningún dato de quien firma: el mismo texto sirve a todos", () => {
    const llaves = Object.keys(textoDelDeslinde(exp(), { tipo: "casa" })!);
    expect(llaves).toEqual(["v", "titulo", "experiencia", "ubicacion", "version", "encabezado", "declaraciones", "secciones", "pie", "documento", "aceptacion"]);
  });

  it("el documento generado no cuenta como documento enlazado", () => {
    expect(textoDelDeslinde(exp({ waiverDocUrl: "/caminante/deslinde/prueba" }), { tipo: "casa" })!.documento).toBeNull();
    expect(documentoSinRegistro(exp({ waiverDocUrl: "/caminante/deslinde/prueba" }))).toBe(false);
  });
});

describe("una experiencia que enlaza un PDF fijo (opción 1 de legal)", () => {
  const url = "https://caminante.numanhub.com/legal/deslinde-ensenada-de-muertos.pdf";
  const conPdf = () => vigenteDe(exp({ waiverDocUrl: url }), { tipo: "casa" })!;
  it("la firma guarda las cláusulas de la pantalla y el archivo con su huella, y NO el marco generado", () => {
    const t = conPdf().texto;
    expect(t.documento).toEqual({ url, huella: DOCUMENTOS_ENLAZADOS["/legal/deslinde-ensenada-de-muertos.pdf"] });
    expect(t.encabezado).toEqual([]);
    expect(t.secciones).toEqual([]);
    expect(t.pie).toBe("");
    expect(t.declaraciones.clausulas.length).toBeGreaterThan(0);
    expect(leerTextoGuardado(conPdf().plano)).toEqual(t);
  });
  it("la huella del archivo es parte de la huella del texto: otro archivo, otra firma", () => {
    const otra = vigenteDe(exp({ waiverDocUrl: "https://caminante.numanhub.com/legal/deslinde-recoleccion-de-hongos.pdf" }), { tipo: "casa" })!;
    expect(otra.huella).not.toBe(conPdf().huella);
    expect(conPdf().huella).not.toBe(vigenteDe(exp(), { tipo: "casa" })!.huella);
  });
  it("la tabla dice lo que hay en disco, byte por byte, y no falta ningún PDF", () => {
    for (const [ruta, huella] of Object.entries(DOCUMENTOS_ENLAZADOS)) {
      expect(huellaDeBytes(readFileSync(join(process.cwd(), "public", ruta))), ruta).toBe(huella);
    }
    const enDisco = readdirSync(join(process.cwd(), "public/legal")).filter((n) => /^deslinde-.*\.pdf$/.test(n)).map((n) => `/legal/${n}`).sort();
    expect(Object.keys(DOCUMENTOS_ENLAZADOS).sort()).toEqual(enDisco);
  });
  it("un documento sin registrar no se puede firmar: no hay texto y la acción lo rechaza antes de escribir", () => {
    for (const malo of ["https://ejemplo.mx/carta.pdf", "https://caminante.numanhub.com/legal/otro.pdf", "http://caminante.numanhub.com/legal/deslinde-ensenada-de-muertos.pdf", "//ejemplo.mx/legal/deslinde-ensenada-de-muertos.pdf"]) {
      expect(huellaRegistrada(malo), malo).toBeNull();
      expect(documentoSinRegistro(exp({ waiverDocUrl: malo })), malo).toBe(true);
      expect(textoDelDeslinde(exp({ waiverDocUrl: malo }), { tipo: "casa" }), malo).toBeNull();
    }
    expect(huellaRegistrada("/legal/deslinde-ensenada-de-muertos.pdf?x=1")).toBe(DOCUMENTOS_ENLAZADOS["/legal/deslinde-ensenada-de-muertos.pdf"]);
    const a = leer("src/lib/registration/actions.ts");
    expect(a.indexOf("if (documentoSinRegistro(experience))")).toBeGreaterThan(0);
    expect(a.indexOf("if (documentoSinRegistro(experience))")).toBeLessThan(a.search(/\.(insert|update|upsert)\(/));
  });
  it("la página del deslinde de hoy manda al archivo, y la de una firma lo nombra con su huella", () => {
    const p = leer("src/app/caminante/deslinde/[slug]/page.tsx");
    expect(p).toContain("if (t?.documento) redirect(t.documento.url);");
    expect(p).toContain("{DOCUMENTO_COMPLETO}");
  });
});

describe("la huella", () => {
  it("es sha-256 en hexadecimal y es estable: el mismo deslinde da la misma", () => {
    const a = vigenteDe(exp(), { tipo: "casa" })!;
    const b = vigenteDe(exp(), { tipo: "casa" })!;
    expect(a.huella).toMatch(ES_HUELLA);
    expect(a.huella).toBe(b.huella);
    expect(a.huella).toBe(huellaDe(a.plano));
    // Vector conocido: sha-256 de la cadena vacía.
    expect(huellaDe("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });

  it("cambia con una sola palabra de una cláusula, con quien organiza y con la versión", () => {
    const base = vigenteDe(exp(), { tipo: "casa" })!.huella;
    const cl = clausulasEstandar({ actividad: "senderismo", edadMinima: 18, conSeguro: false })!;
    const tocada = cl.map((c, i) => (i === 3 ? { ...c, texto: c.texto + " Sí." } : c));
    expect(vigenteDe(exp({ waiverClauses: tocada }), { tipo: "casa" })!.huella).not.toBe(base);
    expect(vigenteDe(exp(), { tipo: "sin-convenio", nombre: "Otra" })!.huella).not.toBe(base);
    expect(vigenteDe(exp({ waiverVersion: "v2" }), { tipo: "casa" })!.huella).not.toBe(base);
  });

  it("cambia si una cláusula pasa de obligatoria a opcional: no es lo mismo aceptar que elegir", () => {
    const cl = clausulasEstandar({ actividad: "senderismo", edadMinima: 18, conSeguro: false })!;
    const base = vigenteDe(exp({ waiverClauses: cl }), { tipo: "casa" })!.huella;
    const otra = cl.map((c, i) => (i === 0 ? { ...c, obligatoria: false } : c));
    expect(vigenteDe(exp({ waiverClauses: otra }), { tipo: "casa" })!.huella).not.toBe(base);
  });

  it("limpiarHuella sólo deja pasar 64 hexadecimales en minúscula (viaja en la URL y llega del navegador)", () => {
    const h = vigenteDe(exp(), { tipo: "casa" })!.huella;
    expect(limpiarHuella(h)).toBe(h);
    for (const malo of [h.toUpperCase(), h.slice(1), h + "0", `${h.slice(0, 63)}'`, "", null, undefined, 5]) expect(limpiarHuella(malo)).toBeNull();
  });
});

describe("lo guardado se vuelve a leer", () => {
  it("ida y vuelta sin perder nada", () => {
    const v = vigenteDe(exp(), { tipo: "casa" })!;
    expect(leerTextoGuardado(v.plano)).toEqual(v.texto);
    expect(serializarTexto(leerTextoGuardado(v.plano)!)).toBe(v.plano);
  });
  it("lo que no tiene la forma no se dibuja a medias", () => {
    expect(leerTextoGuardado("")).toBeNull();
    expect(leerTextoGuardado("no es json")).toBeNull();
    expect(leerTextoGuardado(JSON.stringify({ v: 2 }))).toBeNull();
    const v = vigenteDe(exp(), { tipo: "casa" })!;
    expect(leerTextoGuardado(JSON.stringify({ ...v.texto, secciones: "x" }))).toBeNull();
    expect(leerTextoGuardado(JSON.stringify({ ...v.texto, aceptacion: null }))).toBeNull();
  });
});

describe("la liga de cada firma", () => {
  const h = "a".repeat(64);
  const id = "11111111-2222-4333-8444-555555555555";
  it("la del REGISTRO si guardó su texto o su experiencia tiene constancia; si no, lo que había", () => {
    expect(ligaDeFirma({ slug: "x", registroId: id, huella: h, constancia: null, guardada: "/viejo" })).toBe(`/caminante/deslinde/x?firma=${id}`);
    expect(ligaDeFirma({ slug: "x", registroId: id, huella: null, constancia: h, guardada: "/viejo" })).toBe(`/caminante/deslinde/x?firma=${id}`);
    expect(ligaDeFirma({ slug: "x", registroId: id, huella: null, constancia: null, guardada: "/viejo" })).toBe("/viejo");
    expect(ligaDeFirma({ slug: null, registroId: id, huella: h, constancia: null, guardada: null })).toBeNull();
    expect(ES_UUID.test(id)).toBe(true);
    expect(ES_UUID.test(`${id}'`)).toBe(false);
  });
  it("la página de una firma sólo la abre su dueño o la casa, y pide sesión", () => {
    const s = leer("src/app/caminante/deslinde/[slug]/page.tsx");
    expect(s).toContain("if (!esSuya && !(await isCurrentUserAdmin())) notFound();");
    expect(s).toContain('if (!user) redirect("/caminante/perfil");');
    expect(s).toContain("reg.experience_id !== quien.experienceId");
  });
});

describe("lo que lee la persona al abrir su texto (palabras de legal)", () => {
  const decisiones = leer("design/legal/DECISIONES-LEGAL-FISCAL-2026-11-11.md").replace(/\s+/g, " ");
  it("los rótulos son los de la decisión D35, letra por letra", () => {
    expect(decisiones).toContain(`«${NOTA_FIRMADO.titulo}»`);
    expect(decisiones).toContain(`«${NOTA_FIRMADO.linea("{fecha de la firma}", "{huella}")}»`);
    expect(decisiones).toContain(`«${NOTA_CONSTANCIA.titulo("{fecha de la constancia}")}»`);
    expect(decisiones).toContain(`«${NOTA_CONSTANCIA.linea}»`);
    expect(decisiones).toContain(`«${TITULO_ACEPTACION}»`);
    expect(decisiones).toContain(`«${MARCA_OPCIONAL}»`);
  });
  it("la elección de cada quien se dice en su nota, no en el texto compartido", () => {
    expect(eleccionesDe({ imagen: true, informacion: false })).toEqual(["Uso de imagen: aceptaste", "Recibir información: no aceptaste"]);
    expect(decisiones).toContain("«Uso de imagen: aceptaste»");
  });
  it("el documento marca las opcionales con las mismas palabras que la pantalla", () => {
    expect(leer("src/app/caminante/deslinde/[slug]/page.tsx")).toContain("c.opcional ? ` ${MARCA_OPCIONAL}` : \"\"");
    for (const f of ["src/app/caminante/registro/[slug]/RegistrationForm.tsx", "src/app/caminante/registro/[slug]/DeslindeMovil.tsx"]) {
      expect(leer(f)).toContain("{MARCA_OPCIONAL}");
      expect(leer(f)).not.toContain("opcional, tú eliges");
    }
  });
});

describe("la constancia de lo ya firmado", () => {
  it("la huella de un documento enlazado es el sha-256 de sus bytes (los cuatro PDF fijos)", () => {
    const pdf = readFileSync(join(process.cwd(), "public/legal/deslinde-ensenada-de-muertos.pdf"));
    expect(huellaDeBytes(pdf)).toBe("60b6589aa62bd1f71549e4f7177585993f236810e76d1fbe4508be0188d83320");
    expect(huellaDeBytes(new Uint8Array())).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("la base exige dirección y huella juntas, y la ruta que las registra es sólo de la casa", () => {
    const sql = leer("supabase/migrations/0098_texto_firmado.sql");
    expect(sql).toContain("deslinde_constancias_documento_completo");
    expect(sql).toContain("documento_huella ~ '^[0-9a-f]{64}$'");
    const ruta = leer("src/app/caminante/api/admin/deslinde-constancias/route.ts");
    expect(ruta).toContain('(await alcanceActual())?.tipo !== "casa"');
  });
  it("sin poder leer el documento enlazado, esa experiencia no se registra", () => {
    expect(leer("src/lib/legal/deslinde-firmado.ts")).toContain("no se registra sin su huella");
  });
});

describe("lo que la pantalla marca es lo que se guarda", () => {
  it("las dos pantallas de registro leen la casilla y la frase de la firma del mismo archivo", () => {
    for (const f of ["src/app/caminante/registro/[slug]/RegistrationForm.tsx", "src/app/caminante/registro/[slug]/DeslindeMovil.tsx"]) {
      const s = leer(f);
      expect(s).toContain("{FRASE_ACEPTACION}");
      expect(s).toContain("{FRASE_FIRMA}");
      expect(s).not.toContain("acepto íntegramente la Carta");
      expect(s).toContain("deslindeHuella,");
      expect(s).toContain("res.textoCambio");
    }
  });
  it("el mensaje cuando el texto cambió es el de legal", () => {
    expect(leer("design/legal/BITACORA-PARA-LEGAL.md").replace(/\s+/g, " ")).toContain(MENSAJE_TEXTO_CAMBIO);
  });
  it("la firma compara antes de escribir y guarda el texto antes que la firma", () => {
    const s = leer("src/lib/registration/actions.ts");
    const compara = s.indexOf("MENSAJE_TEXTO_CAMBIO, textoCambio: true");
    const primeraEscritura = s.search(/\.(insert|update|upsert)\(/);
    const guarda = s.indexOf("guardarTexto(sb, vigente");
    const firma = s.indexOf('.from("registrations").insert(');
    expect(compara).toBeGreaterThan(0);
    expect(compara).toBeLessThan(primeraEscritura);
    expect(guarda).toBeGreaterThan(compara);
    expect(guarda).toBeLessThan(firma);
  });
  it("la base comprueba la misma huella que el código (sha-256 del texto en UTF-8)", () => {
    const sql = leer("supabase/migrations/0098_texto_firmado.sql");
    expect(sql).toContain("huella = encode(sha256(convert_to(texto, 'UTF8')), 'hex')");
  });
});
