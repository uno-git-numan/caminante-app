// QUIÉN PUEDE DEVOLVER Y REPROGRAMAR (22 dic 2026, 0097).
//
// Luis: «quiero que Catalina pueda ejecutar estas acciones». Catalina es equipo
// de Caminante. Lo que se afirma aquí es el contorno exacto de esa puerta: la
// casa siempre; el equipo de una operadora DE LA CASA con la facultad
// `devoluciones`; nadie más, y nunca por lo que se mira.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const propia = vi.hoisted(() => ({ valor: true as boolean | null, error: false }));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () =>
            propia.error ? { data: null, error: { message: "sin red" } } : { data: propia.valor == null ? null : { propia: propia.valor }, error: null },
        }),
      }),
    }),
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) } }) }));
vi.mock("@/lib/notifications/notify-equipo", () => ({ notifyActoDelEquipo: vi.fn() }));
const alcanzaSlot = vi.hoisted(() => vi.fn(async () => true));
vi.mock("@/lib/auth/alcance", () => ({
  alcanceActual: vi.fn(),
  alcanzaSlot,
  esOperador: (a: { tipo?: string } | null) => a?.tipo === "operador",
  equipoDelAlcance: (a: { tipo?: string; equipo?: unknown } | null) => (a && a.tipo !== "casa" ? (a.equipo ?? null) : null),
}));

import { alcanceDevuelve, devuelveEnSalida } from "@/lib/auth/devoluciones";
import { FACULTADES, FACULTADES_DE_OPERADORA, FACULTADES_SOLO_CASA } from "@/lib/equipo/facultades";
import type { Alcance } from "@/lib/auth/alcance";

const eq = (facultades: string[]) => ({ staffId: "s1", nombre: "Persona del equipo", numan: false, facultades, operadoras: [], duena: null });
const comoEquipo = (facultades: string[]): Alcance =>
  ({ tipo: "operador", operatorId: "op1", nombre: "Caminante", slug: "caminante", equipo: eq(facultades) }) as unknown as Alcance;

beforeEach(() => {
  propia.valor = true;
  propia.error = false;
  alcanzaSlot.mockClear();
});

describe("quién devuelve y reprograma", () => {
  it("la casa, siempre", async () => {
    expect(await alcanceDevuelve({ tipo: "casa" })).toBe(true);
  });
  it("sin sesión, no", async () => {
    expect(await alcanceDevuelve(null)).toBe(false);
  });
  it("el equipo de una operadora de la casa, sólo con la facultad prendida", async () => {
    expect(await alcanceDevuelve(comoEquipo(["clientes", "armar", "campo"]))).toBe(false);
    expect(await alcanceDevuelve(comoEquipo(["devoluciones"]))).toBe(true);
  });
  it("con el sombrero de una operadora EXTERNA la facultad no vale: el dinero no es suyo", async () => {
    propia.valor = false;
    expect(await alcanceDevuelve(comoEquipo(["devoluciones"]))).toBe(false);
  });
  it("si no se puede confirmar de quién es la operadora, no", async () => {
    propia.error = true;
    expect(await alcanceDevuelve(comoEquipo(["devoluciones"]))).toBe(false);
    propia.error = false;
    propia.valor = null;
    expect(await alcanceDevuelve(comoEquipo(["devoluciones"]))).toBe(false);
  });
  it("la dueña de una operadora (alcance sin `equipo`) no devuelve: lo hace Caminante", async () => {
    const duena = { tipo: "operador", operatorId: "op1", nombre: "Operadora", slug: "operadora" } as unknown as Alcance;
    expect(await alcanceDevuelve(duena)).toBe(false);
  });
  it("el equipo de numan (alcance `equipo`) tampoco, aunque la fila traiga la facultad", async () => {
    const numan = { tipo: "equipo", equipo: { ...eq(["devoluciones"]), numan: true } } as unknown as Alcance;
    expect(await alcanceDevuelve(numan)).toBe(false);
  });
});

describe("sobre cuál salida", () => {
  const base = { ok: true as const, quien: "u1", nombre: null };
  it("la casa, cualquiera, sin preguntar", async () => {
    expect(await devuelveEnSalida({ ...base, casa: true, alcance: { tipo: "casa" } }, "slot-x")).toBe(true);
    expect(alcanzaSlot).not.toHaveBeenCalled();
  });
  it("el equipo, sólo las de la operadora de su sombrero, y nunca sin salida", async () => {
    const q = { ...base, casa: false, alcance: comoEquipo(["devoluciones"]), nombre: "Persona del equipo" };
    expect(await devuelveEnSalida(q, null)).toBe(false);
    alcanzaSlot.mockResolvedValueOnce(false);
    expect(await devuelveEnSalida(q, "slot-ajeno")).toBe(false);
    alcanzaSlot.mockResolvedValueOnce(true);
    expect(await devuelveEnSalida(q, "slot-suyo")).toBe(true);
  });
});

describe("la facultad en el catálogo y en la base", () => {
  it("existe, sólo la da la casa, y una operadora no se la da a su equipo", () => {
    expect(FACULTADES).toContain("devoluciones");
    expect(FACULTADES_SOLO_CASA).toContain("devoluciones");
    expect(FACULTADES_DE_OPERADORA).not.toContain("devoluciones");
  });
  it("el CHECK de la 0097 acepta exactamente las facultades del código", () => {
    const sql = readFileSync(join(process.cwd(), "supabase/migrations/0097_facultad_devoluciones.sql"), "utf8");
    const m = sql.match(/facultades <@ array\[([^\]]+)\]/);
    expect(m).not.toBeNull();
    const enBase = m![1].split(",").map((x) => x.trim().replace(/'/g, ""));
    expect([...enBase].sort()).toEqual([...FACULTADES].sort());
  });
});

describe("las acciones pasan todas por la misma puerta", () => {
  const leer = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
  it("los reembolsos y el cambio de fecha no deciden por su cuenta quién puede", () => {
    for (const f of ["src/lib/payments/reembolsos.ts", "src/lib/cancelacion/cambio-fecha-actions.ts"]) {
      const s = leer(f);
      expect(s).toContain("quienDevuelve()");
      expect(s).not.toMatch(/alcance\.tipo\s*[!=]==\s*"casa"/);
      // Cada acción que recibe un id comprueba que la salida sea de las suyas.
      const acciones = (s.match(/await quienDevuelve\(\)/g) ?? []).length;
      const alcances = (s.match(/devuelveEnSalida\(auth/g) ?? []).length;
      expect(alcances).toBe(acciones);
    }
  });
});
