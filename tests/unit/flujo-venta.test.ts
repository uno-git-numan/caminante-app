// EL CANDADO DE PUBLICAR Y COBRAR — deslinde y encuesta. Regla de Luis (9 jul y
// 3 ago 2026): no existe un evento sin deslinde, y todo prendido antes de publicar.
import { describe, expect, it } from "vitest";
import { deslindeListo, encuestaLista, listaParaPublicar } from "@/lib/experiences/flujo-venta";
import { evaluarChecklist, type ChecklistEntrada } from "@/lib/kit/checklist";

const registro = {
  active: true,
  waiverVersion: "v1",
  waiverDocUrl: "",
  waiverClauses: ["Acepto el riesgo."],
};
const encuesta = {
  active: true,
  version: "v1",
  locationLabel: "Hacienda San Andrés",
  npsEnabled: true,
  sections: [{ key: "guia", label: "El guía" }],
};

describe("deslindeListo", () => {
  it("con registro activo y al menos una cláusula, vende", () => {
    expect(deslindeListo({ registration: registro })).toEqual({ ok: true, faltantes: [] });
  });

  it("el PDF externo ya no se exige: el deslinde se genera de las cláusulas", () => {
    expect(deslindeListo({ registration: { ...registro, waiverDocUrl: "" } }).ok).toBe(true);
  });

  it("apagado o sin cláusulas: bloquea y dice qué falta", () => {
    const r = deslindeListo({ registration: { ...registro, active: false, waiverClauses: [] } });
    expect(r.ok).toBe(false);
    expect(r.faltantes).toHaveLength(2);
  });

  it("sin sección de registro, bloquea", () => {
    expect(deslindeListo({}).ok).toBe(false);
    expect(deslindeListo(null).ok).toBe(false);
  });
});

describe("encuestaLista", () => {
  it("activa, con categorías y con etiqueta de locación", () => {
    expect(encuestaLista({ feedback: encuesta }).ok).toBe(true);
  });

  it("nace apagada y eso bloquea publicar (caso hongos: 18 personas sin encuesta)", () => {
    const r = encuestaLista({ feedback: { ...encuesta, active: false } });
    expect(r.ok).toBe(false);
    expect(r.faltantes[0]).toMatch(/no está activa/);
  });

  it("una categoría sin etiqueta no cuenta", () => {
    const r = encuestaLista({ feedback: { ...encuesta, sections: [{ key: "x", label: "  " }] } });
    expect(r.faltantes.join(" ")).toMatch(/categorías/);
  });
});

describe("listaParaPublicar", () => {
  it("suma las faltas de los candados", () => {
    const r = listaParaPublicar({ registration: { ...registro, active: false }, feedback: { ...encuesta, active: false }, politicaCancelacion: "estandar" });
    expect(r.ok).toBe(false);
    expect(r.faltantes).toHaveLength(2);
  });

  it("con todo prendido, publica", () => {
    expect(listaParaPublicar({ registration: registro, feedback: encuesta, politicaCancelacion: "expedicion" }).ok).toBe(true);
  });

  // D23 de legal: el convenio obliga a elegir una política de cancelación, y el
  // cliente la ve antes de pagar. Sin variante no hay texto que mostrarle.
  it("sin política de cancelación elegida no se publica", () => {
    const r = listaParaPublicar({ registration: registro, feedback: encuesta });
    expect(r.ok).toBe(false);
    expect(r.faltantes).toHaveLength(1);
    expect(r.faltantes[0]).toMatch(/política de cancelación/);
  });
});

// El semáforo del Kit y la tarjeta de Experiencias leen el deslinde de
// `evaluarChecklist`. Pedía además un PDF enlazado y dejaba en «parcial» a toda
// experiencia con el deslinde generado (30 dic 2026). Tiene que decir lo mismo
// que el candado de publicar.
describe("el renglón «Deslinde» del checklist dice lo mismo que el candado", () => {
  const entrada = (registration: unknown) =>
    ({ photoBank: undefined, ficha: undefined, registration, feedback: undefined, guias: [], salidas: [] }) as unknown as ChecklistEntrada;
  const deslinde = (registration: unknown) => evaluarChecklist(entrada(registration)).find((i) => i.id === "deslinde")!;

  it("activo y con cláusulas está completo, con o sin documento enlazado", () => {
    for (const waiverDocUrl of ["", "/legal/deslinde-prueba.pdf"]) {
      const reg = { ...registro, waiverDocUrl };
      expect(deslinde(reg).estado).toBe("ok");
      expect(deslindeListo({ registration: reg }).ok).toBe(true);
      expect(deslinde(reg).detalle).not.toMatch(/PDF|documento/);
    }
  });
  it("sin activar o sin cláusulas no está completo, igual que el candado", () => {
    for (const reg of [{ ...registro, active: false }, { ...registro, waiverClauses: [] }]) {
      expect(deslinde(reg).estado).not.toBe("ok");
      expect(deslindeListo({ registration: reg }).ok).toBe(false);
    }
  });
});

