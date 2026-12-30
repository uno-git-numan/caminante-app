// LA LÍNEA DE TIEMPO DE SALIDAS — una salida es un viaje con fecha, y tiene un
// ANTES y un DESPUÉS que son dos trabajos distintos.
//
// Antes se persiguen las firmas del deslinde; después se lee la encuesta. Hasta
// hoy eso vivía repartido en la pantalla «Encuesta», agrupado de tres formas
// distintas (por salida, por experiencia, por experiencia otra vez), y no
// existía ningún lugar donde ver TODAS las salidas de TODAS las experiencias en
// una sola línea de tiempo: para saber qué venía esta semana había que entrar
// experiencia por experiencia.
//
// ⚠️ EL HALLAZGO QUE HACE VIABLE AGRUPAR POR SALIDA: `experience_feedback` trae
// `slot_id` PROPIO (0031) y está lleno en las 41 filas de producción —incluidas
// las 6 que entraron por el link abierto y NO tienen reserva (un acompañante que
// no compró su lugar). Si esto se agrupara por reserva, esas 6 respuestas reales
// desaparecerían de la pantalla. Se agrupa por `slot_id`, siempre.
//
// ⚠️ REGLA DE LA PANTALLA: **ningún promedio se devuelve sin su denominador.**
// 4.6 de 9 respuestas sobre 18 personas es una cosa muy distinta de 4.6 de 17
// sobre 18, y el número solo no las distingue. Por eso `stars` viaja siempre
// pegado a `respuestas` e `invitadas`, y quien dibuje no puede separarlos sin
// darse cuenta.

import { randomBytes } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resumenesDeEspacios } from "@/lib/grupo/resumen-server";
import { fechaLargaDeSalida, ligaDelEspacio } from "@/lib/grupo/espacio";
import { SITE } from "@/lib/payments/pago-token";
import { parseMxnAmount } from "@/lib/payments/reservation-links";
import type { ResumenDelEspacio } from "@/lib/grupo/resumen";
import { HOLDING_STATUSES } from "@/lib/experiences/availability";
import { codigosPorSalida, type CodigoDescuento } from "@/lib/descuentos/codigos";
import { experienceTitle, operadoraQueMiro } from "@/lib/admin/queries";
import { alcanceActual } from "@/lib/auth/alcance";
import { alcanceDevuelve } from "@/lib/auth/devoluciones";
import { alcanceVeSalud } from "@/lib/auth/salud";
import { baseDelCaso, type BaseDelCaso } from "@/lib/cancelacion/politica";
import { clausulaDeSalida, pisoDeConfirmacion, puedeCancelarPorCupo } from "@/lib/cancelacion/cupo-minimo";
import { ESTADOS_PAGADOS } from "@/lib/cancelacion/cupo-servidor";
import { cdmxDay, formatDiaMes } from "@/lib/admin/formato";
import type { Experience } from "@/lib/experiences/types";
import { claveDeSalida, faltaParaSalirDe } from "@/lib/operadores/para-salir";
import { devueltoPorFuera, type PagoParaFuera } from "@/lib/payments/por-fuera";
import { cambiosDeSalidas, type CambioDeSalida } from "@/lib/cancelacion/cambio-fecha-servidor";
import { peticionesDeSalidas, type PeticionDeSalida } from "@/lib/cancelacion/peticion-servidor";

const TZ = "America/Mexico_City";

export type PersonaPendiente = {
  reservationId: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
};

export type PersonaFirmada = { nombre: string; fecha: string };

/**
 * Alguien con dinero adentro que se le puede devolver.
 *
 * ⚠️ Solo se llena para LA CASA. Salidas también la ve un operador externo y
 * ahí no hay dinero por diseño (design/encuesta-v2/LIMITES.md); además la
 * devolución sale de la cuenta de NUMAN HUB, no de la suya.
 */
export type PersonaDevueltaPorFuera = {
  reservationId: string;
  nombre: string;
  /** Lo que Stripe devolvió, según la base. La acción lo comprueba contra Stripe. */
  monto: number;
};

export type PersonaReembolsable = {
  reservationId: string;
  nombre: string;
  email: string | null;
  /** Lo cobrado y todavía vivo. */
  monto: number;
  /** `stripe` se devuelve con un clic; lo demás se avisa y se hace por banco. */
  porStripe: boolean;
  /** Ya tiene un reembolso pedido o confirmado: el botón no se ofrece dos veces. */
  enCurso: boolean;
  /** Id de la fila de `reembolsos` viva — lo pide «Verificar con Stripe». */
  reembolsoId: string | null;
  /** ¿Su reserva trae la cláusula de cupo mínimo? Si no, al cancelar por cupo se le debe la bonificación. */
  conClausula: boolean;
  /**
   * La salida cambió de fecha y esta reserva no ha aceptado la nueva (D33): se
   * le devuelve el 100 % por la regla `cambio-fecha`, la pida cuando la pida.
   */
  porCambioDeFecha: boolean;
  /**
   * Con qué propone la calculadora (D23 §4): variante, fecha de la reserva y
   * primer día de la salida. null = falta la variante o la fecha de la salida,
   * y entonces la pantalla no propone nada (y lo dice).
   */
  caso: BaseDelCaso | null;
};

/**
 * La cláusula de cupo mínimo de una salida (D26 de legal): el mínimo, la fecha
 * a más tardar en que se confirma o se cancela por falta de grupo, y dónde va.
 */
export type GrupoMinimoDeSalida = {
  /** false = las columnas todavía no existen (antes de la 0093): la pantalla no ofrece nada. */
  disponible: boolean;
  minimo: number | null;
  /** YYYY-MM-DD */
  limite: string | null;
  confirmadaAt: string | null;
  /** Lugares de reservas con pago confirmado. */
  pagados: number;
  /** ¿La cláusula se le enseña hoy a quien reserva? */
  activa: boolean;
  /** Si no está activa, por qué. */
  porque: string | null;
  /** El piso: el último día en que puede caer la fecha, y la regla. null sin fecha de salida. */
  ultimoDia: string | null;
  regla: string | null;
  /** ¿Se puede cancelar HOY por cupo mínimo? (cláusula activa y pagados < mínimo) */
  cancelablePorCupo: boolean;
};

/** Alguien a quien se le mandó la encuesta y todavía no contesta. */
export type SinResponder = {
  /** Id de la fila de `experience_feedback` — lo pide `reenviarEncuesta`. */
  feedbackId: string;
  /** Su token personal: `/caminante/feedback/<token>`. */
  token: string | null;
  nombre: string;
  email: string | null;
  telefono: string | null;
};

export type Respuesta = {
  nombre: string;
  stars: number | null;
  nps: number | null;
  texto: string | null;
  publicable: boolean;
  /** Entró por el link de grupo y no tiene reserva. Se dice, no se esconde. */
  sinReserva: boolean;
};

export type LinkPendiente = {
  reservationId: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
  lugares: number;
  montoMxn: number;
  url: string;
  nota: string | null;
};

export type Salida = {
  id: string;
  slug: string;
  /** El id de la experiencia — lo pide «Mandarme una prueba a mí». */
  experienceId: string;
  experiencia: string;
  lugar: string;
  label: string;
  /** «operada por Kéntro» — solo cuando NO es la casa. */
  operador: string | null;
  pasada: boolean;
  /** «En 3 días» · «Mañana» · «Hoy» · «Hace 31 días» */
  cuando: string;
  /** Falta una semana o menos: la interfaz lo marca. */
  cerca: boolean;

  // ── ocupación ──
  personas: number;
  cupo: number | null;

  // ── lo editable, para el panel «Editar salida» ──
  // En «YYYY-MM-DD», que es lo que come un <input type="date">.
  inicioInput: string;
  finInput: string;
  precio: number | null;
  /** El precio por persona que RIGE: el de la salida, o el de la experiencia. Null = sin precio. */
  precioLista: number | null;

  // ── deslinde ──
  firmados: number;
  titulares: number;
  pendientes: PersonaPendiente[];
  firmadosLista: PersonaFirmada[];
  /** Vacío para un operador: los reembolsos son de la casa. */
  reembolsables: PersonaReembolsable[];
  /**
   * Reservas a las que se les devolvió todo directo en Stripe y siguen con su
   * lugar: falta registrar la devolución aquí (cierra el lugar y deja el motivo).
   */
  devueltasPorFuera: PersonaDevueltaPorFuera[];
  /**
   * Las reservas pagadas de la salida: a cada una le toca elegir si la fecha
   * cambia. «Reprogramar» marca aquí quién ya respondió por fuera (D33 §10).
   * Vacío para quien no devuelve.
   */
  pagadasParaCambio: { reservationId: string; nombre: string; devueltaPorFuera: boolean; /** Organiza el grupo privado: el aviso de una petición suya lo nombra (D33 §12.7). */ esAnfitrion: boolean }[];
  /** La cláusula de cupo mínimo de esta salida (D26). La ven la casa y la operadora. */
  grupoMinimo: GrupoMinimoDeSalida;
  /**
   * El cambio de fecha VIGENTE de esta salida (D33) y lo que respondió cada
   * reserva. null = nunca se reprogramó (o no es la casa quien mira).
   */
  cambio: CambioDeSalida | null;
  /**
   * La petición de cambio de fecha ABIERTA que hizo quien reservó (D33 §12):
   * la fecha todavía no se mueve. Sólo para quien puede devolver.
   */
  peticion: PeticionDeSalida | null;
  /** La base ya tiene la 0099: «Reprogramar» ofrece la causa «a petición de quien reservó». */
  peticionDisponible: boolean;
  /**
   * Los documentos que le faltan a la operadora para que ESTA salida se realice
   * (convenio v3.5, Anexo B: pólizas, credencial del guía, permisos). Vacío =
   * nada falta. `null` = no aplica (salida pasada, de la casa o sin actividad).
   */
  paraSalir: string[] | null;

  // ── encuesta ──
  encuestaArmada: boolean;
  invitadas: number;
  respuestas: number;
  stars: number | null;
  nps: number | null;
  promotores: number;
  pasivos: number;
  detractores: number;
  peor: { label: string; stars: number } | null;
  publicables: number;
  repiten: number;
  queFalto: { texto: string; autor: string } | null;
  respondieron: Respuesta[];
  sinResponder: SinResponder[];
  /** `open` = a la venta · `closed` = ya no se vende (la fecha sigue viva). */
  estado: string;
  tokenGrupo: string | null;
  /** `visibility = private`: sólo se vende por su liga. */
  privada: boolean;
  /** El espacio del grupo (D3) de toda salida viva con liga. */
  grupo: ResumenDelEspacio | null;
  /** Links de pago mandados y sin pagar (precio especial o cobro por WhatsApp): no apartan lugar. */
  linksPendientes: LinkPendiente[];
  /** Los códigos de descuento de ESTA salida (0074): se tecleen en /reservar. */
  codigos: CodigoDescuento[];
  /** «sábado 21 y domingo 22 de noviembre»: para el mensaje que Luis copia y pega. */
  fechaLarga: string;
  /** Por dónde entra la gente a comprar ESTA salida: su espacio del grupo si tiene liga, si no la página de reservar. */
  ligaVenta: string;
};

export type LineaDeSalidas = {
  /**
   * A qué experiencias se les puede agregar una fecha.
   *
   * Solo las PUBLICADAS: una salida cuelga de un producto que ya está a la
   * venta. Ponerle fecha a un borrador crearía algo que el público no puede ver
   * y que nadie entiende por qué no aparece.
   */
  experiencias: { id: string; slug: string; nombre: string }[];
  proximas: Salida[];
  pasadas: Salida[];
  /** Próximas publicadas que nadie ha comprado. Se colapsan: no son un pendiente. */
  /** Próximas publicadas sin ninguna reserva. Salidas COMPLETAS, con los
   *  mismos mandos que las demás (cerrar, editar, cancelar): antes eran un
   *  renglón con un link a la ficha, y la ficha mandaba de vuelta aquí — una
   *  fecha que nadie había comprado no se podía cerrar ni editar en escritorio. */
  vacias: Salida[];
  // ── el encabezado ──
  porViajar: number;
  personasPorViajar: number;
  proximaEnDias: number | null;
  firmasPendientes: number;
  titularesProximos: number;
  repartoFirmas: { experiencia: string; faltan: number }[];
  sinEncuesta: { experiencia: string; label: string }[];
  respuestasPorLeer: { respuestas: number; invitadas: number; publicables: number; repiten: number };
  /** ¿Es la casa? Identidad, no vista (invariante #26). */
  esCasa: boolean;
  /**
   * ¿Puede devolver y reprogramar? La casa, o el equipo de una operadora de la
   * casa con la facultad `devoluciones`. Decide si salen los cobros vivos, los
   * reembolsos y el cambio de fecha.
   */
  devuelve: boolean;
  /** Quien mira puede abrir el roster, que trae salud (`lib/auth/salud.ts`). */
  veRoster: boolean;
};

/** Días calendario entre hoy y una fecha, en CDMX. Negativo = ya pasó. */
function diasHasta(iso: string | null): number | null {
  if (!iso) return null;
  const hoy = new Date(`${cdmxDay(new Date())}T00:00:00`);
  const d = new Date(`${cdmxDay(iso)}T00:00:00`);
  return Math.round((d.getTime() - hoy.getTime()) / 86400000);
}

function frase(dias: number | null): string {
  if (dias === null) return "Sin fecha";
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias > 1) return `En ${dias} días`;
  if (dias === -1) return "Ayer";
  return `Hace ${Math.abs(dias)} días`;
}

function fechaLarga(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    timeZone: TZ,
  });
}

type Snap = Record<string, unknown>;

export async function fetchSalidas(): Promise<LineaDeSalidas> {
  const sb = createSupabaseAdminClient();
  const operatorId = await operadoraQueMiro();

  const [{ data: expsRaw }, { data: slotsRaw }, { data: resvsRaw }, { data: regsRaw }, { data: fbsRaw }] =
    await Promise.all([
      sb.from("experiences").select("id, slug, status, data, operator_id, actividad"),
      sb
        .from("experience_slots")
        .select(
          "id, experience_id, label, starts_at, ends_at, capacity_total, price_mxn, status, visibility, access_token, feedback_token, anfitrion_contact_id",
        ),
      sb.from("reservations").select("id, experience_id, slot_id, contact_id, num_people, status, total_amount_mxn, amount_due_mxn, payment_link_url, notes, created_at, politica_variante, politica_aceptada_at"),
      sb.from("registrations").select("reservation_id, signed_at"),
      sb
        .from("experience_feedback")
        .select(
          "id, token, slot_id, contact_id, reservation_id, status, overall_stars, nps, section_ratings, loved_text, improve_text, testimonial_consent, publish_status, rebook_interest",
        ),
    ]);

  // Dinero: SOLO si quien mira es la casa. Un operador no debe recibir estas
  // filas ni siquiera en el payload del servidor.
  //
  // ⚠️ «ES LA CASA» ES UNA PREGUNTA DE IDENTIDAD, NO DE VISTA. Del 24 sep al
  // 17 nov 2026 esto fue `!operatorId`, y `operatorId` es lo que se MIRA: desde
  // que hay sombrero la casa siempre trae uno puesto (Caminante por omisión),
  // así que «Reembolsar o cancelar» desapareció de Salidas para la propia casa
  // y nadie lo notó hasta que se fue a verificar la calculadora. El sombrero
  // acota lo que ves, nunca lo que puedes (lib/auth/sombrero.ts): las listas se
  // siguen recortando por `operatorId`; el dinero se decide por el alcance.
  const esCasa = (await alcanceActual())?.tipo === "casa";
  // Y QUIÉN DEVUELVE (22 dic 2026): la casa, o el equipo de una operadora de la
  // casa con la facultad `devoluciones` (`lib/auth/devoluciones.ts`). Es lo que
  // abre los cobros vivos, «Reembolsar o cancelar» y «Reprogramar». Las listas
  // ya vienen recortadas a la operadora del sombrero: ve el dinero de lo suyo.
  const devuelve = esCasa || (await alcanceDevuelve(await alcanceActual()));
  const veRoster = alcanceVeSalud(await alcanceActual());
  // La cláusula de cupo mínimo (0093). Consulta aparte y tolerante: si las
  // columnas no existen todavía, Salidas se dibuja igual y sin el bloque.
  const { data: clausRaw, error: errClaus } = await sb
    .from("experience_slots")
    .select("id, minimo, confirmacion_limite, confirmada_at");
  const clausPorSlot = new Map(
    ((clausRaw ?? []) as { id: string; minimo: number | null; confirmacion_limite: string | null; confirmada_at: string | null }[]).map((c) => [c.id, c]),
  );
  const { data: copiasRaw } = errClaus
    ? { data: null }
    : await sb.from("reservations").select("id").not("clausula_minimo", "is", null);
  const conCopia = new Set(((copiasRaw ?? []) as { id: string }[]).map((r) => r.id));

  const [{ data: paysRaw }, { data: reemsRaw }] = devuelve
    ? await Promise.all([
        sb.from("payments").select("id, reservation_id, amount_mxn, refunded_mxn, status, method, paid_at"),
        sb.from("reembolsos").select("id, payment_id, reservation_id, estado"),
      ])
    : [{ data: null }, { data: null }];

  type ExpRow = { id: string; slug: string; status: string; data: Partial<Experience> | null; operator_id: string | null; actividad: string | null };
  // Las salidas FUTURAS de una operadora: a cada una se le pregunta después qué
  // documentos le faltan para realizarse (para-salir.ts).
  const paraPreguntar = new Map<string, { operatorId: string; actividad: string | null; fecha: string | null }>();
  let exps = (expsRaw ?? []) as ExpRow[];

  // ⚠️ LA PODA VA AQUÍ: justo después de traer las filas y ANTES de la primera
  // agregación. Así los cálculos de abajo no saben que existe un filtro, y un
  // número nuevo nace filtrado sin que nadie se acuerde de filtrarlo.
  if (operatorId) exps = exps.filter((e) => e.operator_id === operatorId);
  const expIds = new Set(exps.map((e) => e.id));
  const expById = new Map(exps.map((e) => [e.id, e]));

  const slots = ((slotsRaw ?? []) as {
    id: string;
    experience_id: string;
    label: string | null;
    ends_at: string | null;
    price_mxn: number | null;
    starts_at: string | null;
    capacity_total: number | null;
    status: string;
    visibility: string | null;
    access_token: string | null;
    feedback_token: string | null;
    anfitrion_contact_id: string | null;
  }[]).filter((s) => expIds.has(s.experience_id));
  const slotIds = new Set(slots.map((s) => s.id));
  // Los cambios de fecha (0095). Sólo la casa; vacío antes de la migración.
  const cambios = devuelve ? await cambiosDeSalidas(sb, [...slotIds]).catch(() => new Map<string, CambioDeSalida>()) : new Map<string, CambioDeSalida>();
  // `null` = la migración 0099 no está aplicada: la causa no se ofrece.
  const peticiones = devuelve ? await peticionesDeSalidas(sb, [...slotIds]).catch(() => null) : null;

  type ResvRow = {
    id: string;
    slot_id: string | null;
    contact_id: string;
    num_people: number | null;
    status: string;
    total_amount_mxn: number | null;
    amount_due_mxn: number | null;
    payment_link_url: string | null;
    notes: string | null;
    created_at: string | null;
    politica_variante: string | null;
    politica_aceptada_at: string | null;
  };
  const resvs = ((resvsRaw ?? []) as ResvRow[]).filter((r) => r.slot_id && slotIds.has(r.slot_id) && HOLDING_STATUSES.includes(r.status));
  // Los links mandados y sin pagar: `requested` con link. No apartan lugar, pero
  // la cápsula los enseña para copiarlos otra vez o cancelarlos.
  const pendientesLink = ((resvsRaw ?? []) as ResvRow[]).filter((r) => r.slot_id && slotIds.has(r.slot_id) && r.status === "requested" && r.payment_link_url);

  const fbs = ((fbsRaw ?? []) as ({ slot_id: string | null; contact_id: string } & Snap)[]).filter(
    (f) => f.slot_id && slotIds.has(f.slot_id),
  );

  // Contactos: solo los que aparecen en lo ya podado.
  // Lo cobrado y vivo por reserva, y qué reserva ya tiene un reembolso en curso.
  const cobradoPorResv = new Map<string, { monto: number; porStripe: boolean; primerPagoAt: string | null }>();
  for (const p of (paysRaw ?? []) as {
    reservation_id: string | null; amount_mxn: number | null; status: string; method: string | null; paid_at: string | null;
  }[]) {
    if (!p.reservation_id || p.status !== "paid") continue;
    const prev = cobradoPorResv.get(p.reservation_id);
    const antes = prev?.primerPagoAt ?? null;
    cobradoPorResv.set(p.reservation_id, {
      primerPagoAt: p.paid_at && (!antes || p.paid_at < antes) ? p.paid_at : antes,
      monto: (prev?.monto ?? 0) + Number(p.amount_mxn || 0),
      // Basta con que UN cobro no sea de Stripe para que no sea un clic: se
      // dice, en vez de devolver la mitad y callar la otra.
      porStripe: (prev?.porStripe ?? true) && p.method === "stripe",
    });
  }
  // Lo devuelto directo en Stripe: pagos devueltos por completo que no tienen
  // renglón en el libro. La reserva sigue viva y nadie escribió por qué.
  const pagosPorResv = new Map<string, PagoParaFuera[]>();
  for (const p of (paysRaw ?? []) as (PagoParaFuera & { reservation_id: string | null })[]) {
    if (!p.reservation_id || !p.id) continue;
    pagosPorResv.set(p.reservation_id, [...(pagosPorResv.get(p.reservation_id) ?? []), p]);
  }
  const pagosConLibro = new Set(
    ((reemsRaw ?? []) as { payment_id: string | null; estado: string }[])
      .filter((r) => r.payment_id && (r.estado === "solicitado" || r.estado === "confirmado"))
      .map((r) => r.payment_id as string),
  );

  // Reserva → id del reembolso VIVO. Se guarda el id, no solo un booleano: sin
  // él, un reembolso atorado no se puede destrabar desde la pantalla.
  const reembolsoVivo = new Map<string, string>();
  for (const r of (reemsRaw ?? []) as { id: string; reservation_id: string | null; estado: string }[]) {
    if (!r.reservation_id) continue;
    if (r.estado === "solicitado" || r.estado === "confirmado") reembolsoVivo.set(r.reservation_id, r.id);
  }

  const contactIds = [...new Set([...resvs.map((r) => r.contact_id), ...pendientesLink.map((r) => r.contact_id), ...fbs.map((f) => f.contact_id)])];
  const { data: contactsRaw } = contactIds.length
    ? await sb.from("contacts").select("id, full_name, email, phone").in("id", contactIds)
    : { data: [] as unknown[] };
  const cById = new Map(
    ((contactsRaw ?? []) as { id: string; full_name: string | null; email: string | null; phone: string | null }[]).map(
      (c) => [c.id, c],
    ),
  );

  const firmadoPorResv = new Map(
    ((regsRaw ?? []) as { reservation_id: string; signed_at: string }[]).map((g) => [g.reservation_id, g.signed_at]),
  );

  // Operadores, solo para la casa: a un operador «operada por» le diría siempre
  // su propio nombre, que no es un dato — es una constante.
  const opById = new Map<string, string>();
  if (!operatorId) {
    const { data: ops } = await sb.from("operators").select("id, name");
    for (const o of (ops ?? []) as { id: string; name: string }[]) opById.set(o.id, o.name);
  }

  const salidas: Salida[] = [];
  const vacias: LineaDeSalidas["vacias"] = [];

  // Toda salida ABIERTA tiene su liga (Luis, 29 oct 2026: «la Sardine run
  // igual tiene que tener link privado, igual los volcanes»). A la que no la
  // tenga se le acuña aquí mismo, una vez; el espacio del grupo cuelga de ella.
  for (const s of slots) {
    if (s.status !== "open" || s.access_token) continue;
    const token = randomBytes(16).toString("base64url");
    const { error } = await sb.from("experience_slots").update({ access_token: token }).eq("id", s.id).is("access_token", null);
    if (!error) s.access_token = token;
  }

  // Los espacios de las salidas vivas con liga, para el bloque «Su espacio».
  const codigosDeSalida = await codigosPorSalida(sb, [...slotIds]);
  const espacios = await resumenesDeEspacios(
    slots.filter((s) => s.status !== "cancelled" && s.access_token).map((s) => s.access_token as string),
  );

  for (const s of slots) {
    const exp = expById.get(s.experience_id);
    if (!exp) continue;
    const data = exp.data ?? null;
    const dias = diasHasta(s.starts_at);
    const pasada = dias !== null && dias < 0;

    // Las canceladas no son parte del trabajo de nadie; las cerradas sí (una
    // salida cerrada que ya viajó tiene encuesta que leer).
    if (s.status === "cancelled") continue;
    // Las privadas también son salidas (desde el 27 oct 2026 tienen su espacio
    // del grupo y su cápsula lleva el bloque «Su espacio»). «Solicitudes», desde
    // donde se operaban, ya no existe.
    const privada = (s.visibility ?? "public") === "private";

    const mias = resvs.filter((r) => r.slot_id === s.id);
    const mios = fbs.filter((f) => f.slot_id === s.id);
    const personas = mias.reduce((n, r) => n + (r.num_people || 1), 0);

    // El deslinde se firma UNA vez por reserva y cubre al grupo: el denominador
    // son los titulares, no las personas.
    const titulares = mias.length;
    const firmados = mias.filter((r) => firmadoPorResv.has(r.id)).length;

    // Una salida PASADA que nadie compró no tiene nada que decir: no hay firmas
    // que perseguir ni encuesta que leer. No se esconde por incómoda — es que
    // literalmente no ocurrió. Gastarle una cápsula sería ruido en la única
    // pantalla que existe para ver de un vistazo qué necesita atención.
    if (pasada && titulares === 0 && mios.length === 0) continue;

    // Próxima que nadie ha comprado: se arma igual que las demás y se va a
    // `vacias`, que la pantalla colapsa. Tiene mandos, no sólo un link.
    // Una privada nunca es «vacía»: aunque nadie haya pagado, su cápsula lleva
    // el espacio del grupo, que es donde se ve quién va entrando.
    // Una fecha ABIERTA a la venta tampoco (Luis, 29 oct 2026): se ve igual
    // que las que ya tienen pagos — con la misma cápsula y los mismos mandos
    // (link de pago especial incluido). Colapsadas quedan sólo las que no se
    // venden y nadie compró.
    const vacia = !pasada && titulares === 0 && !privada && s.status !== "open";

    const pendientes: PersonaPendiente[] = mias
      .filter((r) => !firmadoPorResv.has(r.id))
      .map((r) => {
        const c = cById.get(r.contact_id);
        return {
          reservationId: r.id,
          nombre: c?.full_name || c?.email || "—",
          email: c?.email ?? null,
          telefono: c?.phone ?? null,
        };
      });
    const reembolsables: PersonaReembolsable[] = devuelve
      ? mias
          .map((r) => {
            const cobro = cobradoPorResv.get(r.id);
            if (!cobro || cobro.monto <= 0) return null;
            const c = cById.get(r.contact_id);
            return {
              reservationId: r.id,
              nombre: c?.full_name || c?.email || "—",
              email: c?.email ?? null,
              monto: cobro.monto,
              porStripe: cobro.porStripe,
              enCurso: reembolsoVivo.has(r.id),
              reembolsoId: reembolsoVivo.get(r.id) ?? null,
              conClausula: conCopia.has(r.id),
              porCambioDeFecha: cambios.get(s.id)?.respuestas.some((x) => x.reservationId === r.id && x.estado !== "acepta") ?? false,
              caso: baseDelCaso({
                politicaVariante: r.politica_variante,
                politicaAceptadaAt: r.politica_aceptada_at,
                varianteExperiencia: data?.politicaCancelacion,
                primerPagoAt: cobro.primerPagoAt,
                reservaCreadaAt: r.created_at,
                salidaEmpieza: s.starts_at,
              }),
            };
          })
          .filter((x): x is PersonaReembolsable => x !== null)
      : [];
    const devueltasPorFuera: PersonaDevueltaPorFuera[] = devuelve
      ? mias
          .map((r) => {
            const d = devueltoPorFuera(pagosPorResv.get(r.id) ?? [], pagosConLibro);
            if (!d.cerrable) return null;
            const c = cById.get(r.contact_id);
            return { reservationId: r.id, nombre: c?.full_name || c?.email || "—", monto: d.monto };
          })
          .filter((x): x is PersonaDevueltaPorFuera => x !== null)
      : [];

    const firmadosLista: PersonaFirmada[] = mias
      .filter((r) => firmadoPorResv.has(r.id))
      .map((r) => ({
        nombre: cById.get(r.contact_id)?.full_name || "—",
        fecha: formatDiaMes(firmadoPorResv.get(r.id) ?? null),
      }));

    const enviadas = mios.filter((f) => f.status === "submitted");
    const estrellas = enviadas.map((f) => Number(f.overall_stars)).filter((n) => Number.isFinite(n));
    const npss = enviadas.map((f) => Number(f.nps)).filter((n) => Number.isFinite(n));
    const promotores = npss.filter((n) => n >= 9).length;
    const pasivos = npss.filter((n) => n >= 7 && n <= 8).length;
    const detractores = npss.filter((n) => n <= 6).length;

    // La categoría PEOR calificada. El promedio esconde justo lo que hay que
    // arreglar; esto lo saca a la superficie.
    const porCat = new Map<string, number[]>();
    for (const f of enviadas) {
      const sr = (f.section_ratings ?? {}) as Record<string, { stars?: number; label?: string }>;
      for (const [k, v] of Object.entries(sr)) {
        const n = Number(v?.stars);
        if (!Number.isFinite(n)) continue;
        porCat.set(k, [...(porCat.get(k) ?? []), n]);
      }
    }
    const cats = [...porCat.entries()].map(([k, ns]) => ({
      key: k,
      stars: ns.reduce((a, b) => a + b, 0) / ns.length,
    }));
    const etiquetaCat = new Map(
      (data?.feedback?.sections ?? []).map((x) => [x.key, x.label]),
    );
    const peorCat = cats.length ? cats.reduce((a, b) => (b.stars < a.stars ? b : a)) : null;

    const conMejora = enviadas.find((f) => ((f.improve_text as string) ?? "").trim());

    // Quién falta de contestar. Es la mitad que faltaba: la pantalla enseñaba
    // quién respondió, pero perseguir al que NO respondió es el trabajo — igual
    // que con las firmas del deslinde.
    const sinResponder: SinResponder[] = mios
      .filter((f) => f.status !== "submitted")
      .map((f) => {
        const c = cById.get(f.contact_id);
        return {
          feedbackId: String(f.id),
          token: (f.token as string) ?? null,
          nombre: c?.full_name || c?.email || "—",
          email: c?.email ?? null,
          telefono: c?.phone ?? null,
        };
      });

    const respondieron: Respuesta[] = enviadas.map((f) => ({
      nombre: cById.get(f.contact_id)?.full_name || "—",
      stars: Number.isFinite(Number(f.overall_stars)) ? Number(f.overall_stars) : null,
      nps: Number.isFinite(Number(f.nps)) ? Number(f.nps) : null,
      texto: ((f.loved_text as string) ?? "").trim() || null,
      publicable: !!f.testimonial_consent && f.publish_status === "approved",
      sinReserva: !f.reservation_id,
    }));

    if (!pasada && exp.operator_id) {
      paraPreguntar.set(s.id, { operatorId: exp.operator_id, actividad: exp.actividad, fecha: s.starts_at ? cdmxDay(s.starts_at) : null });
    }
    (vacia ? vacias : salidas).push({
      id: s.id,
      paraSalir: null,
      slug: exp.slug,
      experienceId: exp.id,
      experiencia: experienceTitle(data, exp.slug),
      lugar: (data?.cardPloc || data?.estado || "").toString(),
      label: s.label || fechaLarga(s.starts_at),
      operador: !operatorId && exp.operator_id ? opById.get(exp.operator_id) ?? null : null,
      pasada,
      cuando: frase(dias),
      cerca: dias !== null && dias >= 0 && dias <= 7,
      personas,
      cupo: s.capacity_total,
      inicioInput: s.starts_at ? cdmxDay(s.starts_at) : "",
      finInput: s.ends_at ? cdmxDay(s.ends_at) : "",
      precio: s.price_mxn ?? null,
      precioLista: s.price_mxn ?? parseMxnAmount(data?.price?.amount),
      firmados,
      titulares,
      pendientes,
      firmadosLista,
      reembolsables,
      devueltasPorFuera,
      pagadasParaCambio: devuelve
        ? mias
            .filter((r) => (ESTADOS_PAGADOS as readonly string[]).includes(r.status))
            .map((r) => {
              const c = cById.get(r.contact_id);
              return {
                reservationId: r.id,
                nombre: c?.full_name || c?.email || "—",
                devueltaPorFuera: devueltasPorFuera.some((d) => d.reservationId === r.id),
                esAnfitrion: !!s.anfitrion_contact_id && r.contact_id === s.anfitrion_contact_id,
              };
            })
        : [],
      cambio: cambios.get(s.id) ?? null,
      peticion: peticiones?.get(s.id) ?? null,
      peticionDisponible: peticiones != null,
      grupoMinimo: (() => {
        const c = clausPorSlot.get(s.id);
        const pagados = mias
          .filter((r) => (ESTADOS_PAGADOS as readonly string[]).includes(r.status))
          .reduce((n, r) => n + (r.num_people || 1), 0);
        const para = {
          minimo: c?.minimo ?? null,
          confirmacionLimite: c?.confirmacion_limite ?? null,
          startsAt: s.starts_at,
          endsAt: s.ends_at,
          confirmadaAt: c?.confirmada_at ?? null,
          status: s.status,
        };
        const estado = clausulaDeSalida(para);
        const piso = s.starts_at ? pisoDeConfirmacion(s.starts_at, s.ends_at) : null;
        return {
          disponible: !errClaus,
          minimo: para.minimo,
          limite: para.confirmacionLimite ? String(para.confirmacionLimite).slice(0, 10) : null,
          confirmadaAt: para.confirmadaAt,
          pagados,
          activa: estado.activa,
          porque: estado.activa ? null : estado.porque,
          ultimoDia: piso?.ultimoDia ?? null,
          regla: piso?.regla ?? null,
          cancelablePorCupo: puedeCancelarPorCupo(para, pagados).ok,
        };
      })(),
      encuestaArmada: !!data?.feedback?.active && (data?.feedback?.sections ?? []).length > 0,
      invitadas: mios.length,
      respuestas: enviadas.length,
      stars: estrellas.length ? estrellas.reduce((a, b) => a + b, 0) / estrellas.length : null,
      nps: npss.length ? Math.round(((promotores - detractores) / npss.length) * 100) : null,
      promotores,
      pasivos,
      detractores,
      peor: peorCat ? { label: etiquetaCat.get(peorCat.key) || peorCat.key, stars: peorCat.stars } : null,
      publicables: enviadas.filter((f) => f.testimonial_consent && f.publish_status === "approved").length,
      repiten: enviadas.filter((f) => f.rebook_interest).length,
      queFalto: conMejora
        ? {
            texto: ((conMejora.improve_text as string) ?? "").trim(),
            autor: cById.get(conMejora.contact_id)?.full_name || "—",
          }
        : null,
      respondieron,
      sinResponder,
      estado: s.status,
      tokenGrupo: s.feedback_token,
      privada,
      grupo: s.access_token ? espacios.get(s.id) ?? null : null,
      codigos: codigosDeSalida.get(s.id) ?? [],
      fechaLarga: s.starts_at ? fechaLargaDeSalida(cdmxDay(s.starts_at), cdmxDay(s.ends_at ?? s.starts_at)) : s.label || "",
      ligaVenta: s.access_token ? ligaDelEspacio(s.access_token) : `${SITE}/caminante/reservar/${exp.slug}`,
      linksPendientes: pendientesLink
        .filter((r) => r.slot_id === s.id)
        .map((r) => {
          const c = cById.get(r.contact_id);
          return {
            reservationId: r.id,
            nombre: c?.full_name || c?.email || "—",
            email: c?.email ?? null,
            telefono: c?.phone ?? null,
            lugares: r.num_people || 1,
            montoMxn: Number(r.amount_due_mxn ?? r.total_amount_mxn ?? 0),
            url: r.payment_link_url as string,
            nota: r.notes,
          };
        }),
    });
  }

  // El orden sale de la FECHA, no de la etiqueta: «Oct 3-4» y «Domingo 27 sep»
  // no se pueden comparar como texto.
  const fechaDe = new Map(slots.map((s) => [s.id, s.starts_at ?? ""]));
  const proximas = salidas.filter((s) => !s.pasada);
  const pasadas = salidas.filter((s) => s.pasada);
  proximas.sort((a, b) => (fechaDe.get(a.id) ?? "").localeCompare(fechaDe.get(b.id) ?? ""));
  pasadas.sort((a, b) => (fechaDe.get(b.id) ?? "").localeCompare(fechaDe.get(a.id) ?? ""));
  vacias.sort((a, b) => (fechaDe.get(a.id) ?? "").localeCompare(fechaDe.get(b.id) ?? ""));

  // El candado movido a la salida: qué le falta a cada una para realizarse.
  if (paraPreguntar.size) {
    const falta = await faltaParaSalirDe([...paraPreguntar.values()]);
    for (const lista of [salidas, vacias]) {
      for (const sal of lista) {
        const p = paraPreguntar.get(sal.id);
        if (p) sal.paraSalir = falta.get(claveDeSalida(p)) ?? null;
      }
    }
  }

  const diasProxima = proximas.length ? diasHasta(fechaDe.get(proximas[0].id) ?? null) : null;
  const reparto = proximas
    .filter((s) => s.titulares - s.firmados > 0)
    .map((s) => ({ experiencia: s.experiencia, faltan: s.titulares - s.firmados }));

  return {
    experiencias: exps
      .filter((e) => e.status === "published")
      .map((e) => ({ id: e.id, slug: e.slug, nombre: experienceTitle(e.data ?? null, e.slug) }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre)),
    proximas,
    pasadas,
    vacias,
    porViajar: proximas.length,
    personasPorViajar: proximas.reduce((n, s) => n + s.personas, 0),
    proximaEnDias: diasProxima,
    firmasPendientes: proximas.reduce((n, s) => n + (s.titulares - s.firmados), 0),
    titularesProximos: proximas.reduce((n, s) => n + s.titulares, 0),
    repartoFirmas: reparto,
    sinEncuesta: proximas.filter((s) => !s.encuestaArmada).map((s) => ({ experiencia: s.experiencia, label: s.label })),
    respuestasPorLeer: {
      respuestas: pasadas.reduce((n, s) => n + s.respuestas, 0),
      invitadas: pasadas.reduce((n, s) => n + s.invitadas, 0),
      publicables: pasadas.reduce((n, s) => n + s.publicables, 0),
      repiten: pasadas.reduce((n, s) => n + s.repiten, 0),
    },
    esCasa,
    devuelve,
    veRoster,
  };
}

