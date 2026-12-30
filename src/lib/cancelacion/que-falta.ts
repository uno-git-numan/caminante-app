// QUÉ LE FALTA A UN BOTÓN APAGADO. Puro.
//
// El 23 dic 2026 Luis abrió «Reprogramar» y «Reembolsar o cancelar» en la
// salida del Izta, llenó lo que vio y los botones siguieron apagados sin decir
// por qué: en uno faltaban la fecha nueva y la causa; en el otro, el monto
// (la propuesta era $0) y el motivo. Acabó devolviendo a mano desde Stripe.
//
// Un botón apagado sin razón escrita es un callejón. La MISMA lista decide si
// el botón se enciende y qué se le dice a quien lo mira: así no pueden
// decir cosas distintas.

export type ParaReprogramar = {
  inicio: string;
  /** La fecha nueva no es posterior a hoy. */
  inicioPasado: boolean;
  /** El fin es anterior al inicio. */
  finAntes: boolean;
  etiqueta: string;
  causa: "" | "imputable" | "fuerza-mayor" | "cupo-minimo" | "peticion-cliente";
  /** Qué fuerza mayor fue («» si no se ha elegido). */
  clase: string;
  /** Esa fuerza mayor se acredita con un archivo y no se ha subido. */
  faltaDocumento: boolean;
  motivo: string;
  /** «Ya se le avisó al grupo por fuera de la plataforma». */
  porFuera: boolean;
  avisoEl: string;
  hoy: string;
  /** El canal exige prueba (WhatsApp o correo). */
  pruebaObligada: boolean;
  hayPrueba: boolean;
  /**
   * Lo que el servidor diría de las marcas de «quién ya respondió por fuera»
   * (`porQueNoSeMarcan`, D33 §10). Va tal cual: ya es una frase completa.
   */
  respuestasPorFuera?: string | null;
};

export function faltaParaReprogramar(p: ParaReprogramar): string[] {
  const f: string[] = [];
  if (!p.inicio) f.push("la fecha nueva");
  else if (p.inicioPasado) f.push("una fecha nueva posterior a hoy");
  if (p.finAntes) f.push("un fin que no sea anterior al inicio");
  if (p.inicio && !p.etiqueta.trim()) f.push("la etiqueta de la fecha nueva");
  if (p.causa === "") f.push("por qué cambió (elige una de las opciones)");
  else if (p.causa === "fuerza-mayor") {
    if (p.clase === "") f.push("qué fuerza mayor fue");
    else if (p.faltaDocumento) f.push("el documento que acredita la fuerza mayor");
  }
  if (!p.motivo.trim()) f.push("el motivo en una frase, para el cliente");
  if (p.porFuera) {
    if (!p.avisoEl) f.push("el día real del aviso");
    else if (p.avisoEl > p.hoy) f.push("un día del aviso que no sea futuro");
    if (p.pruebaObligada && !p.hayPrueba) f.push("la prueba del aviso");
  }
  return f;
}

/** Lo que falta para reprogramar, en una frase; las marcas por fuera van aparte porque ya son frase. */
export function fraseParaReprogramar(p: ParaReprogramar): string {
  return [fraseDeFalta(faltaParaReprogramar(p)), p.respuestasPorFuera ?? ""].filter(Boolean).join(" ");
}

export type ParaReembolsar = {
  /** La fecha y hora del aviso se entienden. */
  hayAviso: boolean;
  /** El aviso es anterior a la reserva de esta persona. */
  avisoAntesDeReservar: boolean;
  /** Lo que se va a devolver. */
  monto: number;
  /** Lo que queda vivo de su cobro. */
  pagado: number;
  /** Lo que decide la casa tiene que quedar escrito y el motivo está vacío. */
  faltaMotivo: boolean;
};

export function faltaParaReembolsar(p: ParaReembolsar): string[] {
  const f: string[] = [];
  if (!p.hayAviso) f.push("la fecha y la hora del aviso");
  else if (p.avisoAntesDeReservar) f.push("una fecha del aviso posterior a su reserva");
  if (!Number.isFinite(p.monto) || p.monto <= 0) f.push("cuánto devolver (mayor que cero)");
  else if (p.monto > p.pagado + 0.01) f.push("un monto que no pase de lo que pagó");
  if (p.faltaMotivo) f.push("el motivo, arriba");
  return f;
}

/** «Falta: a · b.» o nada. */
export const fraseDeFalta = (f: string[]): string => (f.length ? `Falta: ${f.join(" · ")}.` : "");
