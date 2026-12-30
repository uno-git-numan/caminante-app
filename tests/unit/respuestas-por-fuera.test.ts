import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { conPruebaDelAviso, porQueNoSeMarcan, porQueNoSeRegistraPorFuera, RESPONDIO, type RespuestaPorFuera } from "@/lib/cancelacion/respuestas-por-fuera";
import { fraseParaReprogramar } from "@/lib/cancelacion/que-falta";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const m = (id: string, x: Partial<RespuestaPorFuera> = {}): RespuestaPorFuera => ({ reservationId: id, eleccion: "devolucion", el: "2026-12-20", canal: "whatsapp", prueba: null, ...x });
const base = { pagadas: ["a", "b", "c", "d"], devueltas: [] as string[], aviso: { el: "2026-12-16", prueba: "x/aviso.zip" }, hoy: "2026-12-30" };

describe("quién ya respondió por fuera al reprogramar (D33 §10)", () => {
  it("el caso del Izta: las tres devueltas van marcadas y las demás quedan sin respuesta", () => {
    expect(porQueNoSeMarcan({ ...base, devueltas: ["a", "b", "c"], marcadas: [m("a"), m("b"), m("c")] })).toBeNull();
  });
  it("una reserva con su pago ya devuelto tiene que venir marcada como devolución", () => {
    expect(porQueNoSeMarcan({ ...base, devueltas: ["a", "b"], marcadas: [m("a")] })).toContain("Hay 1 reserva con su pago ya devuelto en Stripe");
    expect(porQueNoSeMarcan({ ...base, devueltas: ["a"], marcadas: [m("a", { eleccion: "acepta" })] })).toContain(RESPONDIO.devolucion);
    expect(porQueNoSeMarcan({ ...base, devueltas: ["a", "b"], marcadas: [] })).toContain("Hay 2 reservas");
  });
  it("nadie responde antes del aviso, ni sin aviso, ni en el futuro", () => {
    expect(porQueNoSeMarcan({ ...base, aviso: null, marcadas: [m("a")] })).toContain("Ya se le avisó al grupo por fuera");
    expect(porQueNoSeMarcan({ ...base, marcadas: [m("a", { el: "2026-12-15" })] })).toContain("anterior al aviso");
    expect(porQueNoSeMarcan({ ...base, marcadas: [m("a", { el: "2026-12-31" })] })).toContain("no puede ser futuro");
  });
  it("lo escrito lleva archivo: el suyo o el del aviso; una llamada no", () => {
    expect(porQueNoSeMarcan({ ...base, aviso: { el: "2026-12-16", prueba: null }, marcadas: [m("a")] })).toContain("lleva su archivo");
    expect(porQueNoSeMarcan({ ...base, aviso: { el: "2026-12-16", prueba: null }, marcadas: [m("a", { prueba: "x/a.png" })] })).toBeNull();
    expect(porQueNoSeMarcan({ ...base, aviso: { el: "2026-12-16", prueba: null }, marcadas: [m("a", { canal: "telefono" })] })).toBeNull();
    expect(conPruebaDelAviso([m("a"), m("b", { prueba: "x/b.png" })], "x/aviso.zip").map((x) => x.prueba)).toEqual(["x/aviso.zip", "x/b.png"]);
  });
  it("sólo reservas pagadas de la salida, una vez cada una", () => {
    expect(porQueNoSeMarcan({ ...base, marcadas: [m("z")] })).toContain("no es una reserva pagada");
    expect(porQueNoSeMarcan({ ...base, marcadas: [m("a"), m("a")] })).toContain("dos veces");
  });
  it("sin marcas y sin devueltas no hay nada que decir", () => {
    expect(porQueNoSeMarcan({ ...base, aviso: null, marcadas: [] })).toBeNull();
  });
  it("la frase de lo que falta suma la lista y la de las marcas", () => {
    const p = { inicio: "", inicioPasado: false, finAntes: false, etiqueta: "", causa: "" as const, clase: "", faltaDocumento: false, motivo: "x", porFuera: false, avisoEl: "", hoy: "2026-12-30", pruebaObligada: false, hayPrueba: false };
    expect(fraseParaReprogramar({ ...p, respuestasPorFuera: "Hay 3 reservas…" })).toBe("Falta: la fecha nueva · por qué cambió (elige una de las opciones). Hay 3 reservas…");
    expect(fraseParaReprogramar({ ...p, inicio: "2027-02-01", etiqueta: "Feb 1", causa: "imputable" })).toBe("");
  });
});

describe("registrar lo devuelto por fuera: la pantalla fuerza el orden", () => {
  it("hay que decir por qué se devolvió", () => {
    expect(porQueNoSeRegistraPorFuera({ porCambioDeFecha: null, reprogramada: false, acepto: false })).toContain("cambio de fecha o por otro motivo");
  });
  it("por el cambio de fecha, sólo con la salida reprogramada y sin haber aceptado", () => {
    expect(porQueNoSeRegistraPorFuera({ porCambioDeFecha: true, reprogramada: false, acepto: false })).toContain("Primero reprograma la salida");
    expect(porQueNoSeRegistraPorFuera({ porCambioDeFecha: true, reprogramada: true, acepto: true })).toContain("aceptó la fecha nueva");
    expect(porQueNoSeRegistraPorFuera({ porCambioDeFecha: true, reprogramada: true, acepto: false })).toBeNull();
  });
  it("por otro motivo se registra sin reprogramar", () => {
    expect(porQueNoSeRegistraPorFuera({ porCambioDeFecha: false, reprogramada: false, acepto: false })).toBeNull();
  });
});

describe("el orden, en el código", () => {
  it("al reprogramar: valida las marcas antes de mover la fecha, anota y sólo después avisa, sin ellas", () => {
    const a = leer("src/lib/cancelacion/cambio-fecha-actions.ts");
    const rpc = a.indexOf('sb.rpc("reprogramar_salida"');
    expect(a.indexOf("porQueNoSeMarcan({")).toBeGreaterThan(0);
    expect(a.indexOf("porQueNoSeMarcan({")).toBeLessThan(rpc);
    const anota = a.indexOf("await registrarEleccion(sb, { fila, eleccion: m.eleccion");
    const avisa = a.indexOf("mandarAvisos(sb, cambio, { excepto: new Set(marcadas.map((m) => m.reservationId)) })");
    expect(anota).toBeGreaterThan(rpc);
    expect(avisa).toBeGreaterThan(anota);
    expect(leer("src/lib/cancelacion/cambio-fecha-servidor.ts")).toContain("filter((f) => !o.excepto?.has(f.reservation_id))");
  });
  it("lo devuelto por fuera: la regla del cambio sólo si se dijo que fue por eso, y se comprueba antes de escribir", () => {
    const r = leer("src/lib/payments/reembolsos.ts");
    const f = r.slice(r.indexOf("export async function registrarDevolucionPorFuera"));
    expect(f).toContain("porCambioDeFecha ? await cambioDeReserva(");
    expect(f.indexOf("porQueNoSeRegistraPorFuera({ porCambioDeFecha: true")).toBeLessThan(f.indexOf('from("reembolsos").insert('));
    expect(f.indexOf("porQueNoSeRegistraPorFuera({ porCambioDeFecha: true")).toBeLessThan(f.indexOf("crearBonificaciones("));
  });
  it("las dos pantallas usan las mismas reglas que el servidor", () => {
    expect(leer("src/app/caminante/admin/salidas/Reprogramar.tsx")).toContain("porQueNoSeMarcan({");
    expect(leer("src/app/caminante/admin/salidas/Capsula.tsx")).toContain("porQueNoSeRegistraPorFuera({");
  });
});
