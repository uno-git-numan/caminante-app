import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { faltaParaReembolsar, faltaParaReprogramar, fraseDeFalta, type ParaReprogramar } from "@/lib/cancelacion/que-falta";
import { devueltoPorFuera, MARCA_POR_FUERA } from "@/lib/payments/por-fuera";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

const lleno: ParaReprogramar = {
  inicio: "2027-01-23",
  inicioPasado: false,
  finAntes: false,
  etiqueta: "Ene 23–24",
  causa: "imputable",
  clase: "",
  faltaDocumento: false,
  motivo: "Se movió por el pronóstico.",
  porFuera: false,
  avisoEl: "",
  hoy: "2026-12-30",
  pruebaObligada: false,
  hayPrueba: false,
};

describe("qué le falta a «Reprogramar»", () => {
  it("con todo, nada", () => {
    expect(faltaParaReprogramar(lleno)).toEqual([]);
    expect(fraseDeFalta([])).toBe("");
  });
  it("la pantalla del 23 dic: motivo y aviso por fuera llenos, sin fecha nueva ni causa", () => {
    const f = faltaParaReprogramar({ ...lleno, inicio: "", etiqueta: "", causa: "", motivo: "si", porFuera: true, avisoEl: "2026-12-16", pruebaObligada: true, hayPrueba: true });
    expect(f).toEqual(["la fecha nueva", "por qué cambió (elige una de las opciones)"]);
    expect(fraseDeFalta(f)).toBe("Falta: la fecha nueva · por qué cambió (elige una de las opciones).");
  });
  it("fuerza mayor: primero la clase, luego el documento", () => {
    expect(faltaParaReprogramar({ ...lleno, causa: "fuerza-mayor" })).toEqual(["qué fuerza mayor fue"]);
    expect(faltaParaReprogramar({ ...lleno, causa: "fuerza-mayor", clase: "clima", faltaDocumento: true })).toEqual(["el documento que acredita la fuerza mayor"]);
    expect(faltaParaReprogramar({ ...lleno, causa: "fuerza-mayor", clase: "clima" })).toEqual([]);
  });
  it("una fecha nueva que ya pasó, un fin antes del inicio y el aviso por fuera incompleto", () => {
    expect(faltaParaReprogramar({ ...lleno, inicioPasado: true })).toEqual(["una fecha nueva posterior a hoy"]);
    expect(faltaParaReprogramar({ ...lleno, finAntes: true })).toEqual(["un fin que no sea anterior al inicio"]);
    expect(faltaParaReprogramar({ ...lleno, porFuera: true, pruebaObligada: true })).toEqual(["el día real del aviso", "la prueba del aviso"]);
    expect(faltaParaReprogramar({ ...lleno, porFuera: true, avisoEl: "2026-12-31" })).toEqual(["un día del aviso que no sea futuro"]);
  });
  it("la misma lista apaga el botón y se le enseña a quien lo mira", () => {
    const r = leer("src/app/caminante/admin/salidas/Reprogramar.tsx");
    // Desde D33 §10 la lista incluye las marcas de quién ya respondió por fuera.
    expect(r).toContain("const listo = faltan.length === 0 && causaLista && avisoListo && !marcasMal;");
    expect(r).toContain("{fraseParaReprogramar(paraFaltar)}");
  });
});

describe("qué le falta a «Reembolsar»", () => {
  const base = { hayAviso: true, avisoAntesDeReservar: false, monto: 6750, pagado: 6750, faltaMotivo: false };
  it("con todo, nada", () => expect(faltaParaReembolsar(base)).toEqual([]));
  it("la propuesta de $0 en una salida que ya pasó: falta el monto y el motivo", () => {
    expect(faltaParaReembolsar({ ...base, monto: 0, faltaMotivo: true })).toEqual(["cuánto devolver (mayor que cero)", "el motivo, arriba"]);
  });
  it("sin aviso, con el aviso antes de la reserva, y un monto que pasa de lo pagado", () => {
    expect(faltaParaReembolsar({ ...base, hayAviso: false })).toEqual(["la fecha y la hora del aviso"]);
    expect(faltaParaReembolsar({ ...base, avisoAntesDeReservar: true })).toEqual(["una fecha del aviso posterior a su reserva"]);
    expect(faltaParaReembolsar({ ...base, monto: 7000 })).toEqual(["un monto que no pase de lo que pagó"]);
    expect(faltaParaReembolsar({ ...base, monto: Number.NaN })).toEqual(["cuánto devolver (mayor que cero)"]);
  });
  it("el botón de cada persona se apaga con esa lista y la dice", () => {
    const c = leer("src/app/caminante/admin/salidas/Capsula.tsx");
    expect(c).toContain("disabled={!!ocupado || faltan.length > 0 || !montoSirve}");
    expect(c).toContain("{fraseDeFalta(faltan)}");
  });
});

describe("devuelto directo en Stripe", () => {
  const p = (id: string, status: string, amount: number, refunded: number) => ({ id, status, amount_mxn: amount, refunded_mxn: refunded });
  it("todo devuelto y sin renglón en el libro: se puede cerrar el lugar", () => {
    const d = devueltoPorFuera([p("a", "refunded", 6750, 6750)], new Set());
    expect(d).toMatchObject({ monto: 6750, vivo: 0, cerrable: true });
    expect(d.pagos.map((x) => x.id)).toEqual(["a"]);
  });
  it("si salió del panel (tiene renglón) no es «por fuera»", () => {
    expect(devueltoPorFuera([p("a", "refunded", 6750, 6750)], new Set(["a"]))).toMatchObject({ monto: 0, cerrable: false });
  });
  it("con dinero todavía cobrado no se cierra: puede ser un ajuste", () => {
    expect(devueltoPorFuera([p("a", "refunded", 3375, 3375), p("b", "paid", 3375, 0)], new Set())).toMatchObject({ monto: 3375, vivo: 3375, cerrable: false });
    // Un parcial hecho por fuera deja el pago en «paid»: tampoco es una baja.
    expect(devueltoPorFuera([p("a", "paid", 6750, 1000)], new Set())).toMatchObject({ monto: 0, vivo: 5750, cerrable: false });
  });
  it("una reserva sin pagos o sólo cobrada no tiene nada por fuera", () => {
    expect(devueltoPorFuera([], new Set()).cerrable).toBe(false);
    expect(devueltoPorFuera([p("a", "paid", 6750, 0)], new Set()).cerrable).toBe(false);
  });
  it("registrar no le pide dinero a Stripe: sólo lista, comprueba y cierra por el camino del panel", () => {
    const a = leer("src/lib/payments/reembolsos.ts");
    const i = a.indexOf("export async function registrarDevolucionPorFuera");
    const cuerpo = a.slice(i, a.indexOf("export async function", i + 10));
    expect(i).toBeGreaterThan(0);
    expect(cuerpo).toContain("await quienDevuelve()");
    expect(cuerpo).toContain("devuelveEnSalida(auth");
    expect(cuerpo).toContain("stripe.refunds.list(");
    expect(cuerpo).not.toContain("refunds.create");
    expect(cuerpo).toContain("cerrarReembolsoDelPanel(sb, v.pago.id)");
    expect(cuerpo).toContain("MARCA_POR_FUERA");
    expect(MARCA_POR_FUERA).toMatch(/Stripe/);
  });
});
