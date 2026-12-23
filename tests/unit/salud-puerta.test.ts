// QUIÉN VE DATOS DE SALUD EN EL PANEL (legal, D34 punto e).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/alcance", () => ({ alcanceActual: vi.fn() }));

import { alcanceVeSalud } from "@/lib/auth/salud";
import type { Alcance } from "@/lib/auth/alcance";

const eq = (facultades: string[], numan = false) => ({ id: "e1", nombre: "Persona", numan, facultades }) as unknown as NonNullable<Extract<Alcance, { tipo: "operador" }>["equipo"]>;
const op = (equipo?: ReturnType<typeof eq>): Alcance => ({ tipo: "operador", operatorId: "o1", nombre: "Operadora", slug: "operadora", ...(equipo ? { equipo } : {}) });

describe("quién ve salud", () => {
  it("la casa y la operadora dueña de la cuenta", () => {
    expect(alcanceVeSalud({ tipo: "casa" })).toBe(true);
    expect(alcanceVeSalud(op())).toBe(true);
  });
  it("el equipo de una operadora sólo con la facultad «Operar en campo»", () => {
    expect(alcanceVeSalud(op(eq(["campo"])))).toBe(true);
    expect(alcanceVeSalud(op(eq(["clientes", "armar", "devoluciones"])))).toBe(false);
    expect(alcanceVeSalud(op(eq([])))).toBe(false);
  });
  it("ni el equipo de numan sin sombrero de operadora, ni quien no tiene sesión", () => {
    expect(alcanceVeSalud({ tipo: "equipo", equipo: eq(["onboarding", "campo"], true) } as Alcance)).toBe(false);
    expect(alcanceVeSalud(null)).toBe(false);
  });
});

describe("la puerta está puesta donde sale la salud", () => {
  const leer = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
  it("la consulta del roster no devuelve nada a quien no ve salud", () => {
    const s = leer("src/lib/admin/queries.ts");
    const i = s.indexOf("export async function fetchRoster(");
    expect(s.slice(i, i + 600)).toContain("if (!(await veSalud())) return null;");
  });
  it("el CSV lleva la misma guarda, y las ligas al roster no se dibujan sin ella", () => {
    expect(leer("src/app/caminante/admin/roster/[slotId]/csv/route.ts")).toContain("!(await veSalud())");
    expect(leer("src/app/caminante/admin/salidas/Capsula.tsx").match(/\{veRoster \? \(/g)?.length).toBe(2);
    expect(leer("src/app/caminante/admin/recursos/page.tsx")).toContain("{veRoster ? (");
    expect(leer("src/app/caminante/admin/recursos/Secciones.tsx")).toContain("{veRoster ? (");
  });
});
