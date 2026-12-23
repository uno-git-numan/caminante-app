// CUÁNTO VIVEN LOS DATOS DE SALUD (D34 de legal). Regla pura.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ANIOS_DE_BLOQUEO,
  CAMPOS_DE_SALUD,
  DIAS_DE_GRACIA,
  MOTIVO,
  MOTIVOS_DE_APERTURA,
  copiaBloqueada,
  enUso,
  perfilSeBorra,
  seSuprimeEl,
  sinSalud,
  sumarAnios,
  sumarDias,
  traeSalud,
} from "@/lib/salud/retencion";

const decisiones = readFileSync(join(process.cwd(), "design/legal/DECISIONES-LEGAL-FISCAL-2026-11-11.md"), "utf8").replace(/\s+/g, " ");

describe("qué es contenido de salud", () => {
  it("son los seis campos del perfil, y sólo esos", () => {
    expect([...CAMPOS_DE_SALUD]).toEqual(["blood_type", "conditions", "medications", "allergies", "dietary_restrictions", "fitness_notes"]);
    const sql = readFileSync(join(process.cwd(), "supabase/migrations/0008_registrations_medical.sql"), "utf8");
    for (const c of CAMPOS_DE_SALUD) expect(sql).toMatch(new RegExp(`\\n\\s+${c} text`));
  });
  it("quitar la salud no toca el contacto de emergencia ni el bloque de la aseguradora", () => {
    const fila = { blood_type: "O+", conditions: "asma", medications: null, allergies: "", dietary_restrictions: "x", fitness_notes: "y", emergency_name: "Ana", curp: "ABCD", address: "Calle 1" };
    expect(sinSalud(fila)).toEqual({ blood_type: null, conditions: null, medications: null, allergies: null, dietary_restrictions: null, fitness_notes: null, emergency_name: "Ana", curp: "ABCD", address: "Calle 1" });
    expect(fila.blood_type).toBe("O+");
  });
  it("vacío y espacios no cuentan como contenido", () => {
    expect(traeSalud(null)).toBe(false);
    expect(traeSalud({ blood_type: "", conditions: "   ", allergies: null })).toBe(false);
    expect(traeSalud({ allergies: "nuez" })).toBe(true);
  });
});

describe("los plazos son los de la decisión", () => {
  it("tres días naturales y dos años", () => {
    expect(DIAS_DE_GRACIA).toBe(3);
    expect(ANIOS_DE_BLOQUEO).toBe(2);
    expect(decisiones).toContain("tres días naturales después de que termina la salida");
    expect(decisiones).toContain("A los dos años del final de la salida");
  });
  it("los motivos para abrir una copia bloqueada son la lista cerrada de legal", () => {
    expect([...MOTIVOS_DE_APERTURA]).toEqual(["reclamacion", "autoridad", "titular"]);
    expect(decisiones).toContain("reclamación o incidente de esa persona · requerimiento de autoridad · solicitud de la propia persona");
    expect(Object.values(MOTIVO).map((m) => m.toLowerCase()).join(" · ")).toBe("reclamación o incidente de esa persona · requerimiento de autoridad · solicitud de la propia persona");
  });
  it("sumar días y años cruza meses, años y bisiestos", () => {
    expect(sumarDias("2026-11-29", 3)).toBe("2026-12-02");
    expect(sumarDias("2026-12-30", 3)).toBe("2027-01-02");
    expect(sumarAnios("2026-11-29", 2)).toBe("2028-11-29");
    expect(sumarAnios("2028-02-29", 2)).toBe("2030-03-01");
    expect(() => sumarDias("29/11/2026", 1)).toThrow();
  });
});

describe("el perfil vivo", () => {
  const fin = "2026-11-29";
  it("sigue en uso durante la salida y los dos días siguientes; al tercero ya no", () => {
    const r = { fin, cancelada: false };
    expect(enUso(r, "2026-11-28")).toBe(true);
    expect(enUso(r, "2026-11-29")).toBe(true);
    expect(enUso(r, "2026-12-01")).toBe(true);
    expect(enUso(r, "2026-12-02")).toBe(false);
    expect(perfilSeBorra([r], "2026-12-01")).toBe(false);
    expect(perfilSeBorra([r], "2026-12-02")).toBe(true);
  });
  it("una reserva cancelada no retiene nada, aunque su fecha sea futura", () => {
    expect(perfilSeBorra([{ fin: "2027-03-01", cancelada: true }], "2026-12-22")).toBe(true);
  });
  it("otra reserva vigente a futuro lo conserva", () => {
    expect(perfilSeBorra([{ fin, cancelada: false }, { fin: "2027-01-17", cancelada: false }], "2026-12-22")).toBe(false);
  });
  it("una salida reprogramada cuenta por su fecha nueva", () => {
    expect(perfilSeBorra([{ fin: "2027-02-14", cancelada: false }], "2026-12-22")).toBe(false);
  });
  it("quien no tiene ninguna reserva no tiene para qué conservarlo", () => {
    expect(perfilSeBorra([], "2026-12-22")).toBe(true);
  });
});

describe("la copia firmada", () => {
  it("se bloquea en el mismo momento en que el perfil deja de usarse, y al cancelar", () => {
    expect(copiaBloqueada({ fin: "2026-11-29", cancelada: false }, "2026-12-01")).toBe(false);
    expect(copiaBloqueada({ fin: "2026-11-29", cancelada: false }, "2026-12-02")).toBe(true);
    expect(copiaBloqueada({ fin: "2027-03-01", cancelada: true }, "2026-12-22")).toBe(true);
  });
  it("se suprime dos años después del final de la salida", () => {
    expect(seSuprimeEl("2026-11-29")).toBe("2028-11-29");
    expect(seSuprimeEl(null)).toBeNull();
  });
});
