// DEVOLUCIONES HECHAS DIRECTO EN STRIPE. Puro.
//
// El 23–30 dic 2026 «Reembolsar» no dejó devolver en la salida del Izta y Luis
// devolvió tres reservas desde el tablero de Stripe. El webhook marcó los tres
// PAGOS como devueltos, pero la reserva no se toca cuando el reembolso no salió
// del panel (puede ser un ajuste): las tres personas siguieron con su lugar, en
// el roster y en la lista de quien recibe los avisos de la salida, sin motivo
// escrito en ningún lado.
//
// Aquí se decide qué reservas están en ese estado. Lo usan Salidas (para
// enseñarlas) y la acción que las cierra (para volver a comprobarlo).

export type PagoParaFuera = {
  id: string;
  status: string;
  amount_mxn: number | null;
  refunded_mxn: number | null;
};

export type DevueltoPorFuera = {
  /** Los pagos devueltos por completo que no tienen renglón en el libro de reembolsos. */
  pagos: PagoParaFuera[];
  /** Lo que Stripe devolvió por esos pagos, según la base. */
  monto: number;
  /** Lo que sigue cobrado y sin devolver en la reserva. */
  vivo: number;
  /**
   * Se puede cerrar el lugar: hay algo devuelto por fuera y no queda nada
   * cobrado. Con dinero vivo no es una baja: puede ser un ajuste de precio.
   */
  cerrable: boolean;
};

const n = (x: number | null | undefined) => Number(x || 0);

/**
 * @param conLibro ids de los pagos que YA tienen un reembolso vivo (pedido o
 *   confirmado) en el libro: ésos salieron del panel, o ya se registraron.
 */
export function devueltoPorFuera(pagos: PagoParaFuera[], conLibro: ReadonlySet<string>): DevueltoPorFuera {
  const vivo = Math.round(pagos.filter((p) => p.status === "paid").reduce((s, p) => s + Math.max(0, n(p.amount_mxn) - n(p.refunded_mxn)), 0) * 100) / 100;
  const fuera = pagos.filter((p) => p.status === "refunded" && n(p.refunded_mxn) > 0 && !conLibro.has(p.id));
  const monto = Math.round(fuera.reduce((s, p) => s + n(p.refunded_mxn), 0) * 100) / 100;
  return { pagos: fuera, monto, vivo, cerrable: fuera.length > 0 && vivo <= 0.01 };
}

/** Va delante del motivo en el libro: de dónde salió el dinero queda escrito. */
export const MARCA_POR_FUERA = "Devuelto directamente en Stripe y registrado después en el panel.";
