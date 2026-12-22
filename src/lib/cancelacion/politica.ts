// LA POLÍTICA DE CANCELACIÓN FRENTE AL CLIENTE (D12–D14 y D23 de legal;
// design/legal/POLITICA-CANCELACION-CLIENTE-2026-11.md).
//
// Tres cosas viven aquí y en ningún otro lado:
//   1 · EL TEXTO que ve el cliente, transcrito tal cual del documento de legal.
//       Dos variantes (Estándar y Expedición); cambia sólo el primer bloque.
//       Los números son los de la Cláusula Quinta del convenio v3.3.
//   2 · LOS DÍAS HÁBILES: lunes a viernes sin los descansos obligatorios del
//       artículo 74 de la Ley Federal del Trabajo, en una lista por año.
//   3 · LA CALCULADORA: qué porcentaje propone el sistema al devolver, y por
//       qué regla. Propone; la persona de la casa confirma.
//
// Módulo puro a propósito: lo prueban los tests sin servidor y lo usan tanto
// las pantallas (texto) como el panel (calculadora).

const r2 = (x: number) => Math.round(x * 100) / 100;
const DIA = 86_400_000;

// ── 1 · El texto ────────────────────────────────────────────────────────────

export type Variante = "estandar" | "expedicion";

/** Las ventanas de cada variante: con `desdeDias` o más antes de la salida, se devuelve `pct`. De mayor a menor. */
export const VENTANAS: Record<Variante, { nombre: string; tramos: { desdeDias: number; pct: number }[] }> = {
  estandar: { nombre: "Estándar", tramos: [{ desdeDias: 30, pct: 100 }, { desdeDias: 15, pct: 50 }] },
  expedicion: { nombre: "Expedición", tramos: [{ desdeDias: 60, pct: 100 }, { desdeDias: 30, pct: 50 }] },
};

export function esVariante(x: unknown): x is Variante {
  return x === "estandar" || x === "expedicion";
}

export type BloquePolitica = { titulo: string; renglones: string[] };

/** La frase que va junto al botón de pagar. Con el texto a la vista, basta como aceptación (LFPC 76 Bis V). */
export const FRASE_ACEPTACION = "Al pagar aceptas la política de cancelación de esta experiencia.";
export const TITULO_POLITICA = "Cancelación y devoluciones";

/**
 * LA CLÁUSULA DE CUPO MÍNIMO (D26 de legal, §7): el mínimo de personas y la
 * fecha a más tardar en que se confirma o se cancela por falta de grupo. Es de
 * UNA salida, no de la experiencia. Sólo existe cuando la salida la tiene
 * activa (lib/cancelacion/cupo-minimo.ts); sin ella el texto no cambia.
 */
export type ClausulaMinimo = { minimo: number; /** YYYY-MM-DD */ limite: string };

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** «5 de diciembre de 2026» */
export const fechaConAnio = (ymd: string): string => `${Number(ymd.slice(8, 10))} de ${MESES[Number(ymd.slice(5, 7)) - 1]} de ${ymd.slice(0, 4)}`;
/** «5 de diciembre» */
export const fechaSinAnio = (ymd: string): string => `${Number(ymd.slice(8, 10))} de ${MESES[Number(ymd.slice(5, 7)) - 1]}`;

/** El bloque «Si no se junta el grupo mínimo», con N y la fecha de esa salida ya escritos. */
export function bloqueCupoMinimo(c: ClausulaMinimo): BloquePolitica {
  return {
    titulo: "Si no se junta el grupo mínimo",
    renglones: [
      `Esta salida necesita un mínimo de **${c.minimo} personas** con su lugar pagado. Te confirmamos si sale a más tardar el **${fechaConAnio(c.limite)}**.`,
      "Si para esa fecha no se juntó el mínimo, la salida se puede cancelar. Te avisamos a más tardar ese día y te devolvemos el **100 %** de lo que pagaste. En este caso no hay bonificación, porque es una condición que conoces desde antes de pagar.",
      "Si te avisamos después de esa fecha, o si cancelamos por falta de grupo una salida que ya te habíamos confirmado, se trata como una cancelación atribuible a quien opera: el 100 % más la bonificación del 20 %.",
      "Mientras no te confirmemos la salida, te recomendamos no comprar vuelos ni transporte que no se pueda cambiar o reembolsar.",
    ],
  };
}

/** Junto a cada fecha de la ficha con la cláusula activa (§7.8). Informativo: no entra en la huella. */
export const renglonMinimoDeFicha = (c: ClausulaMinimo): string => `Mínimo ${c.minimo} personas · se confirma a más tardar el ${fechaSinAnio(c.limite)}`;

/** Junto a la fecha de la ficha cuando la salida ya se confirmó (§7.8). */
export const SALIDA_CONFIRMADA = "Salida confirmada";

/**
 * El bloque INFORMATIVO de la sección «Cancelación y devoluciones» de la ficha,
 * cuando alguna fecha publicada tiene la cláusula activa (§7.8). No es el texto
 * que se acepta —ése es `bloqueCupoMinimo`, con el número y la fecha de la
 * salida elegida— y por eso no entra en la huella.
 */
export const BLOQUE_MINIMO_DE_FICHA: BloquePolitica = {
  titulo: "Si no se junta el grupo mínimo",
  renglones: [
    "Algunas fechas de esta experiencia necesitan un mínimo de personas para salir. Junto a cada fecha ves cuántas y el día en que te confirmamos.",
    "Si ese día no se juntó el grupo, la salida se puede cancelar y te devolvemos el **100 %**. Las condiciones completas las ves antes de pagar.",
  ],
};

/** Los bloques de la política para la FICHA: los de siempre, más el informativo si alguna fecha lo necesita. */
export function bloquesDeFicha(v: Variante, algunaFechaConMinimo: boolean): BloquePolitica[] {
  const base = bloquesPolitica(v);
  if (!algunaFechaConMinimo) return base;
  const i = base.findIndex((b) => b.titulo === "Si la salida se cancela");
  return [...base.slice(0, i + 1), BLOQUE_MINIMO_DE_FICHA, ...base.slice(i + 1)];
}

/** El renglón del comprobante por correo cuando la reserva trae la cláusula. */
export const renglonMinimoDelComprobante = (c: ClausulaMinimo): string =>
  `Esta salida necesita un mínimo de ${c.minimo} personas. Te confirmamos a más tardar el ${fechaConAnio(c.limite)}.`;

/**
 * El texto completo, en bloques. `**…**` marca negritas. Transcrito de legal:
 * no se edita aquí sin que legal cambie su documento (cada reserva guarda la
 * huella del texto que aceptó).
 *
 * Con `clausula`, el bloque de cupo mínimo va después de «Si la salida se
 * cancela». Sin ella el texto es idéntico al de antes de D26, así que la
 * huella de las reservas sin cláusula no cambia.
 */
export function bloquesPolitica(v: Variante, clausula?: ClausulaMinimo | null): BloquePolitica[] {
  const base = bloquesBase(v);
  if (!clausula) return base;
  const i = base.findIndex((b) => b.titulo === "Si la salida se cancela");
  return [...base.slice(0, i + 1), bloqueCupoMinimo(clausula), ...base.slice(i + 1)];
}

function bloquesBase(v: Variante): BloquePolitica[] {
  const [a, b] = VENTANAS[v].tramos;
  return [
    {
      titulo: "Si cancelas tú",
      renglones: [
        `Con ${a.desdeDias} días o más antes de la salida: te devolvemos el **100 %**.`,
        `De ${b.desdeDias} a ${a.desdeDias - 1} días antes: el **50 %**.`,
        `Con menos de ${b.desdeDias} días: no hay devolución.`,
      ],
    },
    {
      titulo: "Tu derecho a arrepentirte",
      renglones: [
        "Dentro de las **24 horas** siguientes a tu reserva, si la salida está a 7 días o más, te devolvemos el **100 %**.",
        "Además, por ley: si reservaste con **más de 10 días hábiles** de anticipación a la salida, puedes cancelar sin dar motivo dentro de los **5 días hábiles** siguientes a tu reserva y te devolvemos el **100 %** (artículo 56 de la Ley Federal de Protección al Consumidor).",
      ],
    },
    {
      titulo: "Si la salida se cancela",
      renglones: [
        "Te devolvemos siempre el **100 %** de lo que pagaste.",
        "Si se cancela por una causa atribuible a quien opera la experiencia, recibes además una **bonificación del 20 %** de lo que pagaste (artículos 92 Bis y 92 Ter de la misma ley). La bonificación no aplica cuando la cancelación es por fuerza mayor: mal tiempo que impida operar con seguridad, cierre del área natural, del camino o del puerto por la autoridad, contingencia sanitaria o bloqueo que impida llegar, o emergencia médica del guía sin sustituto posible.",
      ],
    },
    {
      titulo: "Cómo se devuelve",
      renglones: [
        "Las devoluciones se hacen a la **misma forma de pago** que usaste.",
        "La bonificación se paga por transferencia a la cuenta que nos indiques, a más tardar en 5 días hábiles.",
        "Los plazos en días se cuentan en días naturales hasta el inicio de la salida. Los días hábiles son de lunes a viernes, sin los días de descanso obligatorio.",
        "Para cancelar, hazlo desde tu espacio o escríbenos. Cuenta la fecha y la hora en que recibimos tu aviso.",
      ],
    },
  ];
}

/** El texto canónico (sin negritas), el que se huella en cada reserva. */
export function textoPolitica(v: Variante, clausula?: ClausulaMinimo | null): string {
  return [TITULO_POLITICA, ...bloquesPolitica(v, clausula).flatMap((b) => ["", b.titulo, ...b.renglones.map((r) => `- ${r.replace(/\*\*/g, "")}`)])].join("\n");
}

/** El resumen de tres renglones para reservar y la página de pago. */
export function resumenPolitica(v: Variante, clausula?: ClausulaMinimo | null): string[] {
  const [a, b] = VENTANAS[v].tramos;
  return [
    `Si cancelas tú: 100 % con ${a.desdeDias} días o más de anticipación; 50 % de ${b.desdeDias} a ${a.desdeDias - 1} días; después, sin devolución.`,
    "Puedes arrepentirte: 24 horas si la salida está a 7 días o más, y 5 días hábiles si reservaste con más de 10 días hábiles de anticipación.",
    clausula
      ? `Si la salida se cancela, te devolvemos el 100 %. Esta salida necesita ${clausula.minimo} personas; te confirmamos a más tardar el ${fechaSinAnio(clausula.limite)}.`
      : "Si la salida se cancela, te devolvemos el 100 %.",
  ];
}

// ── 2 · Los días hábiles ────────────────────────────────────────────────────

/**
 * Días de descanso obligatorio, artículo 74 de la Ley Federal del Trabajo
 * (fracciones I–VI y VIII), por año. Fuente del artículo: PROFEDET, «¿Sabes
 * cuáles son los Días de Descanso Obligatorio para este 2026?», 2 ene 2026
 * (gob.mx/profedet). Las fechas salen de la regla del propio artículo: 1 ene ·
 * primer lunes de febrero · tercer lunes de marzo · 1 may · 16 sep · tercer
 * lunes de noviembre · 25 dic. La fracción VII (1 oct cada seis años, cambio
 * del Ejecutivo) no cae en estos años (2024, 2030). La fracción IX (jornada
 * electoral) cae en domingo, que de todos modos no es hábil.
 * Un año que no esté en la lista NO se calcula: se agrega con su fuente.
 */
export const DESCANSOS_OBLIGATORIOS: Record<number, string[]> = {
  2026: ["2026-01-01", "2026-02-02", "2026-03-16", "2026-05-01", "2026-09-16", "2026-11-16", "2026-12-25"],
  2027: ["2027-01-01", "2027-02-01", "2027-03-15", "2027-05-01", "2027-09-16", "2027-11-15", "2027-12-25"],
};

/** La fecha (YYYY-MM-DD) de un instante, en hora de CDMX (UTC−6, sin horario de verano). */
export const ymdCdmx = (d: Date | string): string => new Date(new Date(d).getTime() - 6 * 3600_000).toISOString().slice(0, 10);

const utc = (ymd: string) => new Date(`${ymd}T00:00:00Z`);

/** ¿Es día hábil? Lunes a viernes y no descanso obligatorio. Truena si el año no está en la lista. */
export function esDiaHabil(ymd: string): boolean {
  const anio = Number(ymd.slice(0, 4));
  const descansos = DESCANSOS_OBLIGATORIOS[anio];
  if (!descansos) throw new Error(`Falta la lista de días de descanso obligatorio de ${anio} (politica.ts).`);
  const dow = utc(ymd).getUTCDay();
  return dow !== 0 && dow !== 6 && !descansos.includes(ymd);
}

const masUnDia = (ymd: string) => new Date(utc(ymd).getTime() + DIA).toISOString().slice(0, 10);

/** Días hábiles DESPUÉS de `desde` y hasta `hasta` inclusive (las dos, fechas de CDMX). */
export function diasHabilesEntre(desde: string, hasta: string): number {
  let n = 0;
  for (let d = masUnDia(desde); d <= hasta; d = masUnDia(d)) if (esDiaHabil(d)) n += 1;
  return n;
}

/** La fecha del n-ésimo día hábil siguiente a `desde`. */
export function sumarDiasHabiles(desde: string, n: number): string {
  let d = desde;
  for (let k = 0; k < n; ) {
    d = masUnDia(d);
    if (esDiaHabil(d)) k += 1;
  }
  return d;
}

/** Días naturales de una fecha a otra (fechas de CDMX). */
export const diasNaturales = (desde: string, hasta: string): number => Math.round((utc(hasta).getTime() - utc(desde).getTime()) / DIA);

// ── 3 · La calculadora ──────────────────────────────────────────────────────

export type ReglaReembolso = "operacion" | "cambio-fecha" | "arrepentimiento-legal" | "arrepentimiento-24h" | "ventana";

export type PropuestaReembolso = { pct: number; regla: ReglaReembolso; porque: string; importe: number };

export type CasoReembolso = {
  /**
   * null = ni la reserva ni la experiencia tienen política elegida. Entonces
   * sólo aplica el PISO LEGAL (cancela la operación; arrepentimiento del art.
   * 56), que no depende de ninguna variante (D24.1); fuera de él no se propone.
   */
  variante: Variante | null;
  /** Cuándo se creó el cobro (la aceptación, «la orden de compra»): desde aquí se mide la ANTICIPACIÓN. */
  reservadaAt: string;
  /**
   * Desde cuándo corren los 5 días hábiles del art. 56 («la firma del
   * contrato»): lo último entre la aceptación y el primer pago, que importa
   * cuando el pago llega después (transferencia). Sin él, `reservadaAt` (D24.2).
   */
  plazoDesde?: string;
  /** El primer día de la salida, YYYY-MM-DD. */
  salidaInicio: string;
  /** Cuándo se recibió el aviso de cancelación. */
  avisoAt: string;
  /** Lo que pagó, complementos incluidos. */
  pagado: number;
  /**
   * `operacion` = cancela quien opera o la casa; `cliente` = cancela el cliente;
   * `cambio-fecha` = la salida cambió de fecha y esta reserva no aceptó la
   * nueva (D33): mismo importe que `operacion`, regla propia. La salida no se
   * canceló y los demás van; de la regla se leen los conteos de canceladas.
   */
  cancela: "cliente" | "operacion" | "cambio-fecha";
};

/** El último instante (ISO) en que el cliente puede arrepentirse con el 100 %, o null si no tiene ese derecho. */
export function limiteArrepentimiento(reservadaAt: string, salidaInicio: string, plazoDesde?: string): string | null {
  const reserva = ymdCdmx(reservadaAt);
  const limites: number[] = [];
  // Legal (LFPC 56): reservó con más de 10 días hábiles de anticipación → 5 días
  // hábiles, que corren desde lo último entre la aceptación y el primer pago.
  if (diasHabilesEntre(reserva, salidaInicio) > 10) {
    limites.push(new Date(`${sumarDiasHabiles(ymdCdmx(plazoDesde ?? reservadaAt), 5)}T23:59:59.999-06:00`).getTime());
  }
  // 24 horas, si la salida está a 7 días o más de la reserva.
  if (diasNaturales(reserva, salidaInicio) >= 7) limites.push(new Date(reservadaAt).getTime() + DIA);
  return limites.length ? new Date(Math.max(...limites)).toISOString() : null;
}

/**
 * Lo que el sistema PROPONE devolver. Orden de las reglas (gana la más
 * favorable al cliente): cancela la operación → cambió la fecha y no la
 * aceptó → arrepentimiento legal →
 * arrepentimiento de 24 horas → ventanas de la variante.
 *
 * Devuelve null sólo cuando no hay variante y tampoco aplica el piso legal: ahí
 * no hay regla que proponer y lo decide la casa con motivo escrito.
 */
export function proponerReembolso(c: CasoReembolso): PropuestaReembolso | null {
  const con = (pct: number, regla: ReglaReembolso, porque: string): PropuestaReembolso => ({ pct, regla, porque, importe: r2((c.pagado * pct) / 100) });
  if (c.cancela === "operacion") return con(100, "operacion", "La salida se cancela: se devuelve siempre el 100 %.");
  // D33: sin ventanas, sin retención y sin cargo, la pida cuando la pida.
  if (c.cancela === "cambio-fecha") return con(100, "cambio-fecha", "La fecha cambió y la persona no aceptó la nueva: se devuelve el 100 %.");

  const reserva = ymdCdmx(c.reservadaAt);
  const aviso = ymdCdmx(c.avisoAt);
  const tAviso = new Date(c.avisoAt).getTime();

  if (diasHabilesEntre(reserva, c.salidaInicio) > 10 && diasHabilesEntre(ymdCdmx(c.plazoDesde ?? c.reservadaAt), aviso) <= 5) {
    return con(100, "arrepentimiento-legal", "Reservó con más de 10 días hábiles de anticipación y avisó dentro de los 5 días hábiles siguientes (LFPC art. 56).");
  }
  // De aquí en adelante todo es contractual: sin variante no hay qué proponer.
  if (!c.variante) return null;
  if (diasNaturales(reserva, c.salidaInicio) >= 7 && tAviso - new Date(c.reservadaAt).getTime() <= DIA) {
    return con(100, "arrepentimiento-24h", "Avisó dentro de las 24 horas siguientes a su reserva y la salida estaba a 7 días o más.");
  }
  const faltan = diasNaturales(aviso, c.salidaInicio);
  const tramo = VENTANAS[c.variante].tramos.find((t) => faltan >= t.desdeDias);
  const nombre = VENTANAS[c.variante].nombre;
  // El aviso llegó con la salida ya pasada (se devuelve también después de la
  // fecha): «avisó -24 días antes» no se entiende. La regla es la misma.
  if (faltan < 0) return con(0, "ventana", `Política ${nombre}: avisó cuando la fecha de la salida ya había pasado; no hay devolución.`);
  if (!tramo) return con(0, "ventana", `Política ${nombre}: avisó ${faltan} días antes de la salida; con menos de ${VENTANAS[c.variante].tramos[1].desdeDias} días no hay devolución.`);
  return con(tramo.pct, "ventana", `Política ${nombre}: avisó ${faltan} días antes de la salida (${tramo.desdeDias} días o más: ${tramo.pct} %).`);
}

/** La bonificación del 20 % cuando la operación cancela por causa imputable (LFPC 92 Bis y 92 Ter). */
export const bonificacionDe = (pagado: number): number => r2(pagado * 0.2);

/** Hasta cuándo se paga la bonificación: 5 días hábiles desde la cancelación (fecha de CDMX). */
export const venceBonificacion = (canceladaAt: Date | string): string => sumarDiasHabiles(ymdCdmx(canceladaAt), 5);

// ── 4 · De la reserva al caso ───────────────────────────────────────────────

/** Lo que el panel necesita de una reserva para proponer su reembolso (sin el aviso ni el monto). */
export type BaseDelCaso = {
  /** null = sin política elegida en la reserva ni en la experiencia: sólo aplica el piso legal. */
  variante: Variante | null;
  /**
   * false = la reserva es anterior a la política publicada (0089) o se capturó
   * a mano: el cliente NO la aceptó en línea. La propuesta se calcula con la
   * variante de la experiencia, y la pantalla lo dice.
   */
  aceptada: boolean;
  reservadaAt: string;
  /** Desde cuándo corren los 5 días hábiles: lo último entre aceptación y primer pago (D24.2). */
  plazoDesde: string;
  /** Primer día de la salida, YYYY-MM-DD (CDMX). */
  salidaInicio: string;
};

/**
 * Arma la base del caso con lo que hay. Devuelve null si falta la fecha de la
 * salida o la de la reserva: sin ellas no se puede calcular nada, y el panel
 * lo dice en vez de proponer con un dato supuesto. Sin variante SÍ hay base:
 * el piso legal (art. 56) no depende de ella.
 *
 * `reservadaAt`: la fecha en que aceptó la política (= se creó el cobro); si la
 * reserva no la guardó, la del primer pago; y si tampoco, la de la reserva.
 */
export function baseDelCaso(i: {
  politicaVariante: unknown;
  politicaAceptadaAt: string | null;
  varianteExperiencia: unknown;
  primerPagoAt: string | null;
  reservaCreadaAt: string | null;
  salidaEmpieza: string | null;
}): BaseDelCaso | null {
  const aceptada = esVariante(i.politicaVariante);
  const variante = aceptada ? (i.politicaVariante as Variante) : esVariante(i.varianteExperiencia) ? i.varianteExperiencia : null;
  const reservadaAt = (aceptada ? i.politicaAceptadaAt : null) ?? i.primerPagoAt ?? i.reservaCreadaAt;
  if (!reservadaAt || !i.salidaEmpieza) return null;
  const plazoDesde = i.primerPagoAt && new Date(i.primerPagoAt).getTime() > new Date(reservadaAt).getTime() ? i.primerPagoAt : reservadaAt;
  return { variante, aceptada, reservadaAt, plazoDesde, salidaInicio: ymdCdmx(i.salidaEmpieza) };
}

/** Las causas de fuerza mayor de D14 (eximen la bonificación). El texto es el de la política. */
export const FUERZA_MAYOR = {
  clima: "Mal tiempo que impide operar con seguridad",
  "cierre-autoridad": "Cierre del área natural, del camino o del puerto por la autoridad",
  "contingencia-bloqueo": "Contingencia sanitaria o bloqueo que impide llegar",
  "emergencia-guia": "Emergencia médica del guía sin sustituto posible",
} as const;
export type ClaseFuerzaMayor = keyof typeof FUERZA_MAYOR;
export const esFuerzaMayor = (x: unknown): x is ClaseFuerzaMayor => typeof x === "string" && x in FUERZA_MAYOR;

/** Por qué se cae una salida: por causa de quien opera (hay bonificación) o por fuerza mayor (no la hay). */
export type CausaCancelacion =
  | { tipo: "imputable" }
  /** No se juntó el grupo mínimo, avisado en plazo (D26). Sólo con la cláusula activa en la salida. */
  | { tipo: "cupo-minimo" }
  /** `documento`: la ruta del archivo que la acredita (D24.4); en `emergencia-guia` no va. */
  | { tipo: "fuerza-mayor"; clase: ClaseFuerzaMayor; documento?: string | null };
