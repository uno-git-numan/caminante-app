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
// Aquí sólo se decide; borrar, bloquear y suprimir viven en el servidor
// (`retencion-servidor.ts`), y lo que la base admite, en la migración 0100.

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

// ── Los acompañantes ─────────────────────────────────────────────────────────
//
// Legal (22 dic, precisión a): el perfil del acompañante se borra «tres días
// después del fin de la última salida vigente en la que esa persona va». Quién
// va lo dice la firma del titular (la lista congelada, menos las bajas).
//
// ⚠️ Mientras el titular NO ha firmado no se sabe quién va: el acompañante que
// capturó en su perfil para esa salida se conserva. Si se borrara cada noche,
// quien preparó a su familia antes de firmar los encontraría vacíos al firmar.

/** Una reserva del titular, vista desde UN acompañante. */
export type ReservaDelTitular = ReservaParaSalud & {
  /** ¿El titular ya firmó el registro de esta reserva? */
  firmada: boolean;
  /** ¿Este acompañante va en la lista firmada, sin baja? Sólo cuenta si está firmada. */
  va: boolean;
};

export function acompananteSeBorra(reservas: readonly ReservaDelTitular[], hoy: string): boolean {
  return !reservas.some((r) => enUso(r, hoy) && (!r.firmada || r.va));
}

// ── Lo que dice la lista cuando la copia ya está bloqueada ───────────────────
//
// Textos de legal (D34, precisiones del 22 dic). «Capturó» es que hay registro
// firmado de esa persona; NO dice si declaró algo, que es justo lo que ya no
// se enseña.

/** `capturoEl` ya viene en palabras («23 de noviembre de 2026»). Null = no hay registro suyo. */
export function notaDeSalud(capturoEl: string | null): string {
  return capturoEl
    ? `Capturó su perfil de salud el ${capturoEl}. El contenido ya no se muestra.`
    : "No capturó perfil de salud.";
}

// ── El correo de cierre a quien pudo abrir la lista ──────────────────────────

/** El primer día en que el panel ya no enseña la salud de una salida que terminó en `fin`. */
export function dejaDeMostrarseEl(fin: string): string {
  return sumarDias(fin, DIAS_DE_GRACIA);
}

export function asuntoDeCierre(experiencia: string): string {
  return `${experiencia}: la salida terminó`;
}

/** `desde` ya viene en palabras. Texto de legal, letra por letra. */
export function cuerpoDeCierre(desde: string): string {
  return `La salida terminó. Borra o destruye hoy la lista con los datos de salud de los participantes: sólo podías usarla durante la salida. Si la compartiste con guías o proveedores, pídeles hoy lo mismo. Desde el ${desde} el panel deja de mostrarla.`;
}

/**
 * ¿Toca mandar hoy el correo de cierre de esta salida?
 * Cuando ya terminó (el día siguiente a su fin, no el mismo: el cron corre de
 * mañana y la salida acaba de tarde) y la lista todavía se muestra. `avisadoDe`
 * es el día de fin por el que ya se mandó: una salida reprogramada después del
 * aviso vuelve a avisar cuando termina en su fecha nueva.
 */
export function tocaAvisoDeCierre(fin: string | null, avisadoDe: string | null, hoy: string): boolean {
  if (!fin || avisadoDe === fin) return false;
  return fin < hoy && hoy < dejaDeMostrarseEl(fin);
}

// ── El plan de una corrida ───────────────────────────────────────────────────
//
// Con los datos ya leídos, qué se borra y qué se suprime HOY. Puro: el
// servidor lee, esto decide, el servidor escribe. Sólo viajan ids.

export type DatosDeRetencion = {
  /** Todas las reservas, de cualquier estado. `fin` = día en CDMX en que termina su salida. */
  reservas: readonly { id: string; contactId: string; fin: string | null; cancelada: boolean }[];
  /** Contactos cuyo perfil vivo trae contenido de salud. */
  perfiles: readonly string[];
  /** Acompañantes cuyo perfil vivo trae contenido de salud. */
  acompanantes: readonly { id: string; titular: string }[];
  /** Registros firmados. `van` = los acompañantes de su lista congelada, sin los dados de baja. */
  firmas: readonly { id: string; reservaId: string; suprimida: boolean; van: readonly string[] }[];
};

export type PlanDeRetencion = {
  /** Contactos a los que se les borra el perfil vivo. */
  perfiles: string[];
  /** Acompañantes a los que se les borra el perfil vivo. */
  acompanantes: string[];
  /** Registros firmados cuya salud se suprime (ya pasaron los dos años). */
  copias: string[];
  /** Copias firmadas que hoy están bloqueadas (incluye las que se suprimen hoy). */
  bloqueadas: number;
  /** Copias firmadas que siguen en uso: su salida no ha terminado, o terminó hace menos de tres días. */
  enUso: number;
  /** Copias sin fecha de salida: quedan bloqueadas y no tienen desde cuándo contar los dos años. */
  copiasSinFecha: number;
};

export function planDeRetencion(d: DatosDeRetencion, hoy: string): PlanDeRetencion {
  const porContacto = new Map<string, DatosDeRetencion["reservas"][number][]>();
  const porId = new Map<string, DatosDeRetencion["reservas"][number]>();
  for (const r of d.reservas) {
    porId.set(r.id, r);
    const l = porContacto.get(r.contactId);
    if (l) l.push(r);
    else porContacto.set(r.contactId, [r]);
  }
  const firmasDe = new Map<string, DatosDeRetencion["firmas"][number][]>();
  for (const f of d.firmas) {
    const l = firmasDe.get(f.reservaId);
    if (l) l.push(f);
    else firmasDe.set(f.reservaId, [f]);
  }

  const perfiles = d.perfiles.filter((c) => perfilSeBorra(porContacto.get(c) ?? [], hoy));
  const acompanantes = d.acompanantes
    .filter((a) =>
      acompananteSeBorra(
        (porContacto.get(a.titular) ?? []).map((r) => {
          const fs = firmasDe.get(r.id) ?? [];
          return { fin: r.fin, cancelada: r.cancelada, firmada: fs.length > 0, va: fs.some((f) => f.van.includes(a.id)) };
        }),
        hoy,
      ),
    )
    .map((a) => a.id);

  const copias: string[] = [];
  let bloqueadas = 0;
  let enUsoN = 0;
  let copiasSinFecha = 0;
  for (const f of d.firmas) {
    const r = porId.get(f.reservaId);
    const reserva: ReservaParaSalud = { fin: r?.fin ?? null, cancelada: r?.cancelada ?? false };
    if (enUso(reserva, hoy)) enUsoN++;
    else bloqueadas++;
    if (f.suprimida) continue;
    const el = seSuprimeEl(reserva.fin);
    if (!el) copiasSinFecha++;
    else if (el <= hoy) copias.push(f.id);
  }
  return { perfiles, acompanantes, copias, bloqueadas, enUso: enUsoN, copiasSinFecha };
}
