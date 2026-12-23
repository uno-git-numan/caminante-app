// CUÁNTO VIVEN LOS DATOS DE SALUD — puro (D34 de legal, 22 dic 2026).
//
// La regla, tal como la fijó legal:
//   · «contenido de salud» son SEIS campos. El contacto de emergencia y el
//     bloque de la aseguradora no lo son y no se tocan (D17).
//   · El perfil vivo se borra tres días naturales después de que termina la
//     salida; antes, si la reserva se cancela; no mientras la persona tenga
//     otra reserva vigente a futuro. Una salida reprogramada cuenta por su
//     fecha nueva (el slot ya la trae).
//   · La copia del registro firmado no se vacía: se BLOQUEA desde ese mismo
//     momento, y a los dos años del final de la salida se suprime.
//
// Aquí sólo se decide; borrar, bloquear y suprimir viven en el servidor.

/** Los seis, con el nombre de la columna (y de la llave dentro de la copia firmada). */
export const CAMPOS_DE_SALUD = ["blood_type", "conditions", "medications", "allergies", "dietary_restrictions", "fitness_notes"] as const;
export type CampoDeSalud = (typeof CAMPOS_DE_SALUD)[number];

/** Días naturales después del final de la salida en que el perfil sigue vivo. */
export const DIAS_DE_GRACIA = 3;
/** Años que la copia firmada se conserva bloqueada (CCF 1934: dos años para reclamar el daño). */
export const ANIOS_DE_BLOQUEO = 2;

/** Los motivos por los que la casa puede abrir una copia bloqueada. Lista cerrada. */
export const MOTIVOS_DE_APERTURA = ["reclamacion", "autoridad", "titular"] as const;
export type MotivoDeApertura = (typeof MOTIVOS_DE_APERTURA)[number];
export const MOTIVO: Record<MotivoDeApertura, string> = {
  reclamacion: "Reclamación o incidente de esa persona",
  autoridad: "Requerimiento de autoridad",
  titular: "Solicitud de la propia persona",
};

const DIA = /^\d{4}-\d{2}-\d{2}$/;

/** Suma días naturales a un día `AAAA-MM-DD` (sin horas: no hay zona que lo mueva). */
export function sumarDias(dia: string, n: number): string {
  if (!DIA.test(dia)) throw new Error(`Día inválido: ${dia}`);
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Suma años a un día. El 29 de febrero cae en 1 de marzo si el año destino no es bisiesto. */
export function sumarAnios(dia: string, n: number): string {
  if (!DIA.test(dia)) throw new Error(`Día inválido: ${dia}`);
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a + n, m - 1, d)).toISOString().slice(0, 10);
}

/**
 * Una reserva de la persona, reducida a lo que la regla necesita.
 * `fin` es el día (en CDMX) en que termina su salida: `ends_at ?? starts_at`.
 * `null` = la reserva no tiene salida con fecha.
 */
export type ReservaParaSalud = { fin: string | null; cancelada: boolean };

/** El último día en que la salud de ESTA reserva todavía se usa. Null si ya no retiene nada. */
export function hastaCuando(r: ReservaParaSalud): string | null {
  if (r.cancelada || !r.fin) return null;
  return sumarDias(r.fin, DIAS_DE_GRACIA - 1);
}

/** ¿La salud de esta reserva sigue en uso hoy? (La salida no ha terminado, o terminó hace menos de tres días.) */
export function enUso(r: ReservaParaSalud, hoy: string): boolean {
  const h = hastaCuando(r);
  return h !== null && hoy <= h;
}

/**
 * ¿Se borra hoy el perfil vivo de la persona?
 * Sí, salvo que alguna de sus reservas siga en uso. Quien no tiene ninguna
 * reserva en uso (ni a futuro) no tiene para qué conservarlo.
 */
export function perfilSeBorra(reservas: readonly ReservaParaSalud[], hoy: string): boolean {
  return !reservas.some((r) => enUso(r, hoy));
}

/** ¿La copia firmada de esta reserva está bloqueada hoy? Mismo momento en que deja de usarse. */
export const copiaBloqueada = (r: ReservaParaSalud, hoy: string): boolean => !enUso(r, hoy);

/** El día en que la copia firmada se suprime: dos años después del final de la salida. Null sin fecha. */
export function seSuprimeEl(fin: string | null): string | null {
  return fin ? sumarAnios(fin, ANIOS_DE_BLOQUEO) : null;
}

/** ¿Algún campo de salud trae contenido? (Vacío y espacios no cuentan.) */
export function traeSalud(fila: Partial<Record<CampoDeSalud, unknown>> | null | undefined): boolean {
  if (!fila) return false;
  return CAMPOS_DE_SALUD.some((c) => typeof fila[c] === "string" && (fila[c] as string).trim() !== "");
}

/** La misma fila sin el contenido de salud: lo demás (emergencia, aseguradora) queda igual. */
export function sinSalud<T extends Record<string, unknown>>(fila: T): T {
  const out: Record<string, unknown> = { ...fila };
  for (const c of CAMPOS_DE_SALUD) if (c in out) out[c] = null;
  return out as T;
}
