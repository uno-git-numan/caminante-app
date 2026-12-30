import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { anfitrionNuevoValido } from "@/lib/grupo/anfitrion-nuevo";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("el anfitrión que todavía no es cliente", () => {
  it("con nombre y celular basta; el celular queda en +52 a diez dígitos", () => {
    expect(anfitrionNuevoValido({ nombre: "  Ana   Prueba ", telefono: "55 1234 5678", correo: "" })).toEqual({ ok: true, nombre: "Ana Prueba", celular: "+525512345678", correo: null });
    expect(anfitrionNuevoValido({ nombre: "Ana Prueba", telefono: "+52 1 55-1234-5678", correo: "" })).toMatchObject({ ok: true, celular: "+525512345678" });
  });
  it("con nombre y correo basta; el correo va en minúsculas", () => {
    expect(anfitrionNuevoValido({ nombre: "Ana Prueba", telefono: "", correo: " Ana@Ejemplo.MX " })).toEqual({ ok: true, nombre: "Ana Prueba", celular: null, correo: "ana@ejemplo.mx" });
  });
  it("un celular de otro país se respeta si viene con «+»", () => {
    expect(anfitrionNuevoValido({ nombre: "Ana Prueba", telefono: "+1 (415) 555-0100", correo: "" })).toMatchObject({ ok: true, celular: "+14155550100" });
  });
  it("sin nombre, sin ningún medio, o con uno incompleto, no se abre nada", () => {
    expect(anfitrionNuevoValido({ nombre: " ", telefono: "5512345678", correo: "" })).toMatchObject({ ok: false });
    expect(anfitrionNuevoValido({ nombre: "Ana", telefono: "", correo: "" })).toMatchObject({ ok: false, error: expect.stringContaining("celular o un correo") });
    expect(anfitrionNuevoValido({ nombre: "Ana", telefono: "12345", correo: "" })).toMatchObject({ ok: false, error: "El celular lleva 10 dígitos." });
    expect(anfitrionNuevoValido({ nombre: "Ana", telefono: "", correo: "ana@ejemplo" })).toMatchObject({ ok: false });
    expect(anfitrionNuevoValido({ nombre: "Ana", telefono: "+44 12", correo: "" })).toMatchObject({ ok: false });
  });
  it("la acción valida antes de crear la ficha, busca una existente y devuelve el nombre tecleado", () => {
    const a = leer("src/lib/grupo/abrir.ts");
    expect(a.indexOf("puedeEditarExperiencia(input.experienceId)")).toBeLessThan(a.indexOf("findOrCreateContact("));
    expect(a.indexOf("anfitrionNuevoValido(input.anfitrionNuevo)")).toBeLessThan(a.indexOf("findOrCreateContact("));
    expect(a).toContain("anfitrion = { id: c.contact.id, nombre: v.nombre };");
    // Quien elige de la lista sigue comprobándose contra SU lista.
    expect(a).toContain("(await fetchPersonas()).find((p) => p.id === input.anfitrionContactId)");
  });
});

describe("el flyer de una sola salida", () => {
  it("las dos páginas del flyer leen ?salida= por la misma función y dan 404 si no es de esa experiencia", () => {
    for (const p of ["src/app/caminante/admin/print/[slug]/page.tsx", "src/app/caminante/admin/social/[slug]/page.tsx"]) {
      const s = leer(p);
      expect(s, p).toContain("await salidasDelFlyer((row as { id: string }).id, salida)");
      expect(s, p).toContain("if (!flyer) notFound();");
      expect(s, p).toContain("reservaUrl={flyer.reservaUrl}");
      expect(s, p).toContain("puedeEditarSlug(");
    }
  });
  it("sólo esa salida, de esa experiencia, aunque ya no se venda, y nunca una cancelada", () => {
    const a = leer("src/lib/experiences/availability.ts");
    expect(a).toContain('slotsQuery.eq("id", opts.soloSalida).neq("status", "cancelled")');
    expect(a.indexOf('.eq("experience_id", experienceId)')).toBeLessThan(a.indexOf("opts.soloSalida).neq"));
    const f = leer("src/lib/experiences/flyer-de-salida.ts");
    expect(f).toContain("if (!UUID.test(salida)) return null;");
    expect(f).toContain("token ? ligaDelEspacio(token) : null");
  });
  it("cambiar de formato en el flyer de redes no pierde la salida", () => {
    expect(leer("src/app/caminante/admin/social/[slug]/SocialExport.tsx")).toContain('href={`?f=${f}${salida ? `&salida=${salida}` : ""}`}');
  });
  it("cada salida por venir ofrece su flyer, con clases que existen en el panel", () => {
    const c = leer("src/app/caminante/admin/salidas/Capsula.tsx");
    expect(c).toContain("/caminante/admin/print/${s.slug}?o=v&salida=${s.id}");
    expect(c).toContain("/caminante/admin/social/${s.slug}?salida=${s.id}");
    expect(c).not.toContain("matmenu"); // esas clases sólo existen dentro de `.kt`
  });
});
