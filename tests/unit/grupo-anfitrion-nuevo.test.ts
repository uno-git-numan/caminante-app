import { describe, expect, it } from "vitest";
import { ligasDelFlyer } from "@/lib/experiences/flyer-ligas";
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
  it("el flyer de una fecha sale en vertical, en horizontal y para redes, siempre con su salida", () => {
    const l = ligasDelFlyer("donde-duermen", "f7c98764-c2c7-48fe-9d0d-e6f8b644f49e");
    expect(l.vertical).toBe("/caminante/admin/print/donde-duermen?o=v&salida=f7c98764-c2c7-48fe-9d0d-e6f8b644f49e");
    expect(l.horizontal).toBe("/caminante/admin/print/donde-duermen?o=h&salida=f7c98764-c2c7-48fe-9d0d-e6f8b644f49e");
    expect(l.redes).toBe("/caminante/admin/social/donde-duermen?salida=f7c98764-c2c7-48fe-9d0d-e6f8b644f49e");
    // La página de impresión entiende las dos orientaciones que se ofrecen.
    expect(leer("src/app/caminante/admin/print/[slug]/page.tsx")).toContain('const orient: "h" | "v" = o === "v" ? "v" : "h";');
  });
  it("cada salida por venir y cada grupo recién abierto ofrecen las tres, con clases que existen en el panel", () => {
    const f = leer("src/app/caminante/admin/salidas/FlyerDeFecha.tsx");
    for (const k of ["l.vertical", "l.horizontal", "l.redes"]) expect(f, k).toContain(`href={${k}}`);
    expect(f).not.toContain("matmenu"); // esas clases sólo existen dentro de `.kt`
    const c = leer("src/app/caminante/admin/salidas/Capsula.tsx");
    expect(c).toContain("{!s.pasada ? <FlyerDeFecha slug={s.slug} salidaId={s.id} /> : null}");
    expect(leer("src/app/caminante/admin/salidas/NuevaSalida.tsx")).toContain("<FlyerDeFecha slug={elegida.slug} salidaId={resultado.slotId} />");
    // Nadie arma esas direcciones a mano en otro lado de Salidas.
    for (const p of ["Capsula.tsx", "NuevaSalida.tsx"]) expect(leer(`src/app/caminante/admin/salidas/${p}`), p).not.toContain("&salida=");
  });
});
