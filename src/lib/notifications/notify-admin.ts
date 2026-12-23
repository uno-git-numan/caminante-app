// Notificación a Luis cuando cae una reserva. Tres vías en cascada, todas
// best-effort (JAMÁS rompen el webhook/flujo que las dispara):
//   1. WhatsApp texto libre (bot, ventana de 24h abierta si Luis le ha escrito).
//   2. WhatsApp template `nueva_reserva` (UTILITY, es_MX) si la ventana cerró.
//   3. Correo vía Resend — SIEMPRE se manda (respaldo con el detalle completo).
//
// Reusa el cliente del bot (src/lib/whatsapp/client.ts): mismas creds de Meta
// (número de prueba, destinatarios permitidos incluyen al admin).
// Overrides por env: WHATSAPP_ADMIN_TO, WHATSAPP_ADMIN_TEMPLATE.

import { sendText, sendTemplate, whatsappConfigured } from "@/lib/whatsapp/client";

export const ADMIN_EMAIL = "uno@numanhub.com";
export const FROM = "Caminante <caminante@numanhub.com>";
const ADMIN_WHATSAPP_DEFAULT = "+525512020565";
const PANEL = "https://caminante.numanhub.com/caminante/admin/pagos";

export type NuevaReservaInfo = {
  cliente: string;
  experiencia: string;
  salida: string;
  personas: number;
  montoMxn: number; // 0 = sin pago (reserva confirmada por registro)
  metodo: string; // "Stripe (pago web)" | "Registro con deslinde (sin pago aún)" | …
  canal: string; // web | whatsapp | admin
};

function fmt(n: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(n);
}

async function mandarCorreo(info: NuevaReservaInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const monto = info.montoMxn > 0 ? fmt(info.montoMxn) : "sin pago aún";
  const subject = `Nueva reserva · ${info.experiencia} — ${info.cliente} (${info.personas}p, ${monto})`;
  const fila = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${k}</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${v}</td></tr>`;
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · Nueva reserva</div>
<table style="width:100%;border-collapse:collapse;">
${fila("Cliente", info.cliente)}
${fila("Experiencia", info.experiencia)}
${fila("Salida", info.salida)}
${fila("Personas", String(info.personas))}
${fila("Monto", monto)}
${fila("Pago", info.metodo)}
${fila("Canal", info.canal)}
</table>
<div style="padding:14px 20px 20px;"><a href="${PANEL}" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Ver en el panel</a></div>
</div></body>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "User-Agent": "caminante-notify/1.0", // Resend tras Cloudflare: sin UA → 403
      Accept: "application/json",
    },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject, html }),
  });
}

async function mandarWhatsApp(info: NuevaReservaInfo): Promise<void> {
  if (!whatsappConfigured()) return; // sin creds de Meta — el correo cubre
  const to = process.env.WHATSAPP_ADMIN_TO || ADMIN_WHATSAPP_DEFAULT;
  const monto = info.montoMxn > 0 ? fmt(info.montoMxn) : "sin pago aún";

  // 1º texto libre (solo entrega dentro de la ventana de 24h del admin con el bot)
  const texto =
    `🌿 *Nueva reserva* — ${info.experiencia}\n` +
    `${info.cliente} · ${info.salida}\n` +
    `${info.personas} persona(s) · ${monto} · ${info.metodo}\n\n` +
    PANEL;
  const libre = await sendText(to, texto);
  if (libre.ok) return;

  // 2º ventana cerrada (o texto rechazado) → template UTILITY `nueva_reserva`
  // (es_MX, 3 variables: cliente / experiencia·salida / detalle). Si aún no está
  // aprobado, falla en silencio: el correo respalda.
  const template = process.env.WHATSAPP_ADMIN_TEMPLATE || "nueva_reserva";
  await sendTemplate(to, template, "es_MX", [
    {
      type: "body",
      parameters: [
        info.cliente,
        `${info.experiencia} · ${info.salida}`,
        `${info.personas} persona(s) · ${monto} · ${info.metodo}`,
      ].map((text) => ({ type: "text", text: text || "—" })),
    },
  ]);
}

// Best-effort total: los errores se tragan con log — una notificación caída
// jamás debe tirar un webhook de pago.
export async function notifyNuevaReserva(info: NuevaReservaInfo): Promise<void> {
  const resultados = await Promise.allSettled([mandarCorreo(info), mandarWhatsApp(info)]);
  for (const r of resultados) {
    if (r.status === "rejected") {
      console.error("notifyNuevaReserva:", r.reason);
    }
  }
}

// ── Solicitud de fecha nueva (slot_requests) ─────────────────────────────────
// Misma cascada best-effort que las reservas: WhatsApp texto libre → template
// (reusa `nueva_reserva` con variables genéricas — sin esperar otra aprobación
// de Meta) → correo Resend SIEMPRE.

const PANEL_SOLICITUDES = "https://caminante.numanhub.com/caminante/admin/comunidad";

export type SolicitudFechaInfo = {
  cliente: string;
  whatsapp: string;
  experiencia: string;
  fecha: string; // "12 dic 2026" o "flexible: <nota>"
  personas: number;
  tipo: "privado" | "abierto";
  nota?: string;
};

async function correoSolicitud(info: SolicitudFechaInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const subject = `Solicitud de fecha · ${info.experiencia} — ${info.cliente} (${info.personas}p, grupo ${info.tipo})`;
  const fila = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${k}</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${v}</td></tr>`;
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · Solicitud de fecha</div>
<table style="width:100%;border-collapse:collapse;">
${fila("Cliente", info.cliente)}
${fila("WhatsApp", info.whatsapp || "—")}
${fila("Experiencia", info.experiencia)}
${fila("Fecha deseada", info.fecha)}
${fila("Personas", String(info.personas))}
${fila("Tipo de grupo", info.tipo)}
${info.nota ? fila("Nota", info.nota) : ""}
</table>
<div style="padding:14px 20px 20px;"><a href="${PANEL_SOLICITUDES}" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Ver solicitudes</a></div>
</div></body>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "User-Agent": "caminante-notify/1.0",
      Accept: "application/json",
    },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject, html }),
  });
}

async function whatsappSolicitud(info: SolicitudFechaInfo): Promise<void> {
  if (!whatsappConfigured()) return;
  const to = process.env.WHATSAPP_ADMIN_TO || ADMIN_WHATSAPP_DEFAULT;
  const texto =
    `🗓️ *Solicitud de fecha* — ${info.experiencia}\n` +
    `${info.cliente} (${info.whatsapp || "sin WA"})\n` +
    `${info.fecha} · ${info.personas} persona(s) · grupo ${info.tipo}\n` +
    (info.nota ? `“${info.nota}”\n` : "") +
    `\n${PANEL_SOLICITUDES}`;
  const libre = await sendText(to, texto);
  if (libre.ok) return;
  const template = process.env.WHATSAPP_ADMIN_TEMPLATE || "nueva_reserva";
  await sendTemplate(to, template, "es_MX", [
    {
      type: "body",
      parameters: [
        info.cliente,
        `${info.experiencia} · ${info.fecha}`,
        `${info.personas} persona(s) · grupo ${info.tipo} · SOLICITUD de fecha`,
      ].map((text) => ({ type: "text", text: text || "—" })),
    },
  ]);
}

export async function notifySolicitudFecha(info: SolicitudFechaInfo): Promise<void> {
  const resultados = await Promise.allSettled([correoSolicitud(info), whatsappSolicitud(info)]);
  for (const r of resultados) {
    if (r.status === "rejected") console.error("notifySolicitudFecha:", r.reason);
  }
}

// ── Solicitud de acceso de OPERADOR (whitelist is_active=false) ──────────────
const PANEL_ACCESOS = "https://caminante.numanhub.com/caminante/admin/comunidad";

export type AccesoOperadorInfo = { email: string; nombre: string };

async function correoAcceso(info: AccesoOperadorInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · Solicitud de operador</div>
<table style="width:100%;border-collapse:collapse;">
<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">Nombre</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${info.nombre || "—"}</td></tr>
<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">Correo</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${info.email}</td></tr>
</table>
<div style="padding:14px 20px 20px;"><a href="${PANEL_ACCESOS}" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Revisar acceso</a></div>
</div></body>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: `Solicitud de OPERADOR · ${info.nombre || info.email}`, html }),
  });
}

async function whatsappAcceso(info: AccesoOperadorInfo): Promise<void> {
  if (!whatsappConfigured()) return;
  const to = process.env.WHATSAPP_ADMIN_TO || ADMIN_WHATSAPP_DEFAULT;
  const texto = `🏔️ *Solicitud de operador* — Caminante\n${info.nombre || "(sin nombre)"} · ${info.email}\nRevisa y aprueba:\n${PANEL_ACCESOS}`;
  const libre = await sendText(to, texto);
  if (libre.ok) return;
  const template = process.env.WHATSAPP_ADMIN_TEMPLATE || "nueva_reserva";
  await sendTemplate(to, template, "es_MX", [
    { type: "body", parameters: [info.nombre || info.email, "Solicitud de operador", "Revisa en el panel · Accesos"].map((text) => ({ type: "text", text: text || "—" })) },
  ]);
}

export async function notifyAccesoOperador(info: AccesoOperadorInfo): Promise<void> {
  const r = await Promise.allSettled([correoAcceso(info), whatsappAcceso(info)]);
  for (const x of r) if (x.status === "rejected") console.error("notifyAccesoOperador:", x.reason);
}

// ── Cupo honesto (P7 automática) ─────────────────────────────────────────────
// El cron detecta salidas públicas con cupo restante ≤ umbral y avisa a Luis/
// Roberta para que descarguen y publiquen la story P7 «Quedan N lugares» del
// kit de comunicación. La story se genera sola en el kit desde la disponibilidad
// EN VIVO — aquí solo mandamos el aviso + el link directo. Misma cascada
// best-effort (WhatsApp libre → template → correo SIEMPRE) que las demás.

const PANEL_KIT = "https://caminante.numanhub.com/caminante/admin/kit";

export type CupoHonestoInfo = {
  experiencia: string;
  slug: string;
  salidas: { label: string; quedan: number }[]; // salidas que dispararon el aviso
};

function kitUrl(slug: string): string {
  return `${PANEL_KIT}/${slug}?f=story`;
}

async function correoCupo(info: CupoHonestoInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const filas = info.salidas
    .map(
      (s) =>
        `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${s.label}</td><td style="padding:6px 12px;font-size:14px;font-weight:700;color:#c23c1c;">Quedan ${s.quedan}</td></tr>`,
    )
    .join("");
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · P7 Cupo honesto</div>
<div style="padding:16px 20px 4px;font-size:14px;color:#20211c;">Se está agotando <b>${info.experiencia}</b>. Publica la story «Quedan N lugares» (P7) hoy:</div>
<table style="width:100%;border-collapse:collapse;">${filas}</table>
<div style="padding:14px 20px 20px;"><a href="${kitUrl(info.slug)}" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Abrir el kit → descargar P7</a></div>
</div></body>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: `⚠️ Cupo bajo · ${info.experiencia} — publica P7`, html }),
  });
}

async function whatsappCupo(info: CupoHonestoInfo): Promise<void> {
  if (!whatsappConfigured()) return;
  const to = process.env.WHATSAPP_ADMIN_TO || ADMIN_WHATSAPP_DEFAULT;
  const detalle = info.salidas.map((s) => `${s.label}: quedan ${s.quedan}`).join("\n");
  const texto =
    `⚠️ *Cupo honesto (P7)* — ${info.experiencia}\n` +
    `${detalle}\n\n` +
    `Descarga y publica la story:\n${kitUrl(info.slug)}`;
  const libre = await sendText(to, texto);
  if (libre.ok) return;
  const template = process.env.WHATSAPP_ADMIN_TEMPLATE || "nueva_reserva";
  await sendTemplate(to, template, "es_MX", [
    {
      type: "body",
      parameters: [info.experiencia, "P7 Cupo honesto", detalle.replace(/\n/g, " · ")].map((text) => ({ type: "text", text: text || "—" })),
    },
  ]);
}

// ── Factura global timbrada (D21) ────────────────────────────────────────────
// Cada global que emite la plataforma se le avisa a la casa por correo, para
// que se lo pase a la contadora. Importa sobre todo la COMPLEMENTARIA: sale
// cuando un pago se capturó después de timbrada la global de su mes, y ella
// tiene que saber que ese mes ahora tiene dos. Sólo correo: no es urgente.

const PANEL_FACTURACION = "https://caminante.numanhub.com/caminante/admin/facturacion";

export type FacturaGlobalInfo = {
  emisor: string;
  periodo: string; // YYYY-MM
  pagos: number;
  totalMxn: number;
  uuid: string;
  complementaria: boolean;
  avisos: string[];
};

export async function notifyFacturaGlobal(info: FacturaGlobalInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const total = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(info.totalMxn);
  const fila = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${k}</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${v}</td></tr>`;
  const titulo = info.complementaria ? "Factura global COMPLEMENTARIA" : "Factura global";
  const nota = info.complementaria
    ? "Es una global complementaria: se capturaron pagos de ese mes después de timbrada su global. Avísale a la contadora que ese mes tiene más de una."
    : "Avísale a la contadora que ya salió la global del mes.";
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · ${titulo}</div>
<div style="padding:16px 20px 4px;font-size:14px;color:#20211c;">${nota}</div>
<table style="width:100%;border-collapse:collapse;">
${fila("Emisor", info.emisor)}
${fila("Mes que factura", info.periodo)}
${fila("Pagos", String(info.pagos))}
${fila("Total", total)}
${fila("Folio fiscal", info.uuid)}
${info.avisos.map((a) => fila("Ojo", a)).join("")}
</table>
<div style="padding:14px 20px 20px;"><a href="${PANEL_FACTURACION}" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Ver facturación</a></div>
</div></body>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: `${titulo} · ${info.emisor} · ${info.periodo} (${info.pagos} pagos, ${total})`, html }),
  });
}

// ── Bonificaciones por pagar (D23 §5) ────────────────────────────────────────
// Una salida se canceló por causa de quien opera: a cada persona pagada se le
// debe el 20 % además de su devolución. El sistema calcula y avisa; la
// transferencia la hace Luis. Sin nombres de clientes en el correo: van en el panel.

export type BonificacionesInfo = {
  experiencia: string;
  salida: string;
  personas: number;
  totalMxn: number;
  venceEl: string; // YYYY-MM-DD
};

export async function notifyBonificaciones(info: BonificacionesInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const total = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(info.totalMxn);
  const vence = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${info.venceEl}T12:00:00Z`));
  const fila = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${k}</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${v}</td></tr>`;
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · Bonificaciones por pagar</div>
<div style="padding:16px 20px 4px;font-size:14px;color:#20211c;">Se canceló una salida por causa de quien opera. Además de la devolución, a cada persona se le debe una bonificación del 20 % de lo que pagó, por transferencia. La cuenta se le pide a cada quien en el correo de la cancelación; al transferir, captura en Pagos la fecha, el importe, los últimos 4 dígitos y la clave de rastreo.</div>
<table style="width:100%;border-collapse:collapse;">
${fila("Experiencia", info.experiencia)}
${fila("Salida", info.salida || "—")}
${fila("Personas", String(info.personas))}
${fila("Total a transferir", total)}
${fila("A más tardar", vence)}
</table>
<div style="padding:14px 20px 20px;"><a href="${PANEL}" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Ver en Pagos</a></div>
</div></body>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: `Bonificaciones por pagar · ${info.experiencia} (${info.personas}, ${total}, antes del ${vence})`, html }),
  });
}

// ── La fecha de confirmación está por vencer sin el mínimo (D26 §7.5) ────────
// Con la cláusula de cupo mínimo, cancelar por falta de grupo no cuesta la
// bonificación SÓLO si se avisa a más tardar el día de la fecha de
// confirmación. Este aviso sale un día antes (o el mismo día) para que la casa
// decida a tiempo: confirmar de todos modos, o cancelar en plazo.

export type ConfirmacionPorVencerInfo = {
  experiencia: string;
  salida: string;
  minimo: number;
  pagados: number;
  limite: string; // YYYY-MM-DD
  esHoy: boolean;
};

export async function notifyConfirmacionPorVencer(info: ConfirmacionPorVencerInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const fecha = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${info.limite}T12:00:00Z`));
  const cuando = info.esHoy ? "HOY" : "mañana";
  const fila = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${k}</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${v}</td></tr>`;
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · Grupo mínimo: vence ${cuando}</div>
<div style="padding:16px 20px 4px;font-size:14px;color:#20211c;">Esta salida todavía no junta su grupo mínimo y la fecha de confirmación vence ${cuando}. Decide en Salidas: <b>confirmarla</b> de todos modos, o <b>cancelarla por cupo mínimo</b>. <b>Si termina ese día sin que decidas, la salida queda confirmada sola</b> y se le avisa al grupo; cancelarla después cuesta, además de la devolución, la bonificación del 20 % a cada persona.</div>
<table style="width:100%;border-collapse:collapse;">
${fila("Experiencia", info.experiencia)}
${fila("Salida", info.salida || "—")}
${fila("Lugares pagados", `${info.pagados} de ${info.minimo}`)}
${fila("Fecha de confirmación", fecha)}
</table>
<div style="padding:14px 20px 20px;"><a href="https://caminante.numanhub.com/caminante/admin/salidas" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Ver en Salidas</a></div>
</div></body>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: `Grupo mínimo vence ${cuando} · ${info.experiencia} (${info.pagados} de ${info.minimo})`, html }),
  });
}

// ── A una salida le faltan documentos para realizarse (convenio v3.5, Anexo B) ─
// Desde el 23 nov de 2026 las pólizas, la credencial del guía y los permisos ya
// no detienen la publicación: detienen la SALIDA. Este aviso es el otro lado de
// ese candado: sale a 14, 7, 3 y 1 día de cada salida de una operadora a la que
// le falte algo. Sólo correo. Si la salida se cancela por esto, es causa de
// quien opera (100 % más la bonificación del 20 %).

export type FaltaParaSalirInfo = {
  operadora: string;
  experiencia: string;
  salida: string;
  dias: number;
  faltan: string[];
};

export async function notifyFaltaParaSalir(info: FaltaParaSalirInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const cuando = info.dias <= 0 ? "HOY" : info.dias === 1 ? "mañana" : `en ${info.dias} días`;
  const fila = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${k}</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${v}</td></tr>`;
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · Faltan documentos para salir</div>
<div style="padding:16px 20px 4px;font-size:14px;color:#20211c;">Esta salida es ${cuando} y a la operadora le faltan documentos que el convenio pide <b>antes de que inicie</b>. Sin ellos la salida no se realiza. A ella ya se le avisó por correo.</div>
<table style="width:100%;border-collapse:collapse;">
${fila("Operadora", info.operadora)}
${fila("Experiencia", info.experiencia)}
${fila("Salida", info.salida || "—")}
${info.faltan.map((f) => fila("Falta", f)).join("")}
</table>
<div style="padding:14px 20px 20px;"><a href="https://caminante.numanhub.com/caminante/admin/salidas" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Ver en Salidas</a></div>
</div></body>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: `Faltan documentos para salir ${cuando} · ${info.operadora} · ${info.experiencia}`, html }),
  });
}

// ── Cambio de fecha de una salida (D33 de legal) ─────────────────────────────
// La casa se entera de dos cosas: alguien pidió su devolución desde su liga (el
// sistema no devuelve solo: la confirma una persona en Salidas), y quedan
// reservas sin responder cuando el plazo o la salida nueva se acercan. Sin
// nombres de clientes en el correo: van en el panel.

export type CambioDeFechaInfo = {
  experiencia: string;
  fechaNueva: string;
  /**
   * `devolucion` = alguien eligió su devolución · `pendientes` = faltan
   * respuestas · `sin-confirmar` = la lista diaria de devoluciones elegidas que
   * la casa no ha confirmado (legal: a más tardar el día hábil siguiente).
   */
  tipo: "devolucion" | "pendientes" | "sin-confirmar";
  van: number;
  devoluciones: number;
  sinRespuesta: number;
  /** Devoluciones elegidas y sin confirmar, y cuántas ya pasaron de su día hábil. */
  sinConfirmar: number;
  vencidas: number;
  /** Ya en palabras: «30 de diciembre de 2026». */
  responderHasta: string;
  /** Días que faltan para la salida nueva. */
  dias: number;
  /** ¿A quien pide su devolución se le debe además el 20 %? */
  conBonificacion: boolean;
};

export async function notifyCambioDeFecha(info: CambioDeFechaInfo): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const fila = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${k}</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${v}</td></tr>`;
  const n = info.sinConfirmar;
  const titulo =
    info.tipo === "devolucion"
      ? "Cambio de fecha: pidieron su devolución"
      : info.tipo === "sin-confirmar"
        ? "Cambio de fecha: devoluciones sin confirmar"
        : "Cambio de fecha: faltan respuestas";
  const cuerpo =
    info.tipo === "devolucion"
      ? `Una persona eligió su devolución. Le corresponde el <b>100 %</b> de lo que pagó${info.conBonificacion ? " <b>más la bonificación del 20 %</b>, que ya quedó por pagar en Pagos" : ""}. El sistema no devuelve solo: confírmala en Salidas → «Reembolsar o cancelar» <b>a más tardar el siguiente día hábil</b>; es lo que se le dijo.`
      : info.tipo === "sin-confirmar"
        ? `${n === 1 ? "Hay <b>1 devolución elegida</b> que nadie ha confirmado" : `Hay <b>${n} devoluciones elegidas</b> que nadie ha confirmado`}${info.vencidas ? `, y <b>${info.vencidas === 1 ? "1 ya pasó" : `${info.vencidas} ya pasaron`} del día hábil siguiente</b> a la elección` : ""}. A cada persona se le dijo que su devolución sale a más tardar el siguiente día hábil. Confírmalas en Salidas → «Reembolsar o cancelar», que ya propone el 100 %${info.conBonificacion ? " (la bonificación del 20 % está por pagar en Pagos)" : ""}.`
        : `Hay reservas que no han dicho si van en la fecha nueva. El silencio no es aceptación: no cuentan como lugar confirmado y conservan su derecho al 100 %. Búscalas; <b>antes de que empiece la salida, toda reserva sin aceptación se devuelve completa</b>${info.conBonificacion ? " (con el 20 %)" : ""}. Si contestan por WhatsApp, regístralo en Salidas con la captura.`;
  const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · ${titulo}</div>
<div style="padding:16px 20px 4px;font-size:14px;color:#20211c;">${cuerpo}</div>
<table style="width:100%;border-collapse:collapse;">
${fila("Experiencia", info.experiencia)}
${fila("Fecha nueva", `${info.fechaNueva} (${info.dias < 0 ? "ya pasó" : info.dias === 0 ? "hoy" : info.dias === 1 ? "mañana" : `en ${info.dias} días`})`)}
${fila("Van", String(info.van))}
${fila("Pidieron devolución", String(info.devoluciones))}
${fila("Sin confirmar", info.vencidas ? `${info.sinConfirmar} (${info.vencidas} fuera de plazo)` : String(info.sinConfirmar))}
${fila("Sin respuesta", String(info.sinRespuesta))}
${fila("Plazo para responder", info.responderHasta)}
</table>
<div style="padding:14px 20px 20px;"><a href="https://caminante.numanhub.com/caminante/admin/salidas" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Ver en Salidas</a></div>
</div></body>`;
  const asunto =
    info.tipo === "devolucion"
      ? `Pidieron su devolución por el cambio de fecha · ${info.experiencia}`
      : info.tipo === "sin-confirmar"
        ? `${n === 1 ? "1 devolución" : `${n} devoluciones`} sin confirmar por el cambio de fecha · ${info.experiencia}`
        : `Faltan ${info.sinRespuesta} ${info.sinRespuesta === 1 ? "respuesta" : "respuestas"} sobre la fecha nueva · ${info.experiencia}`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: asunto, html }),
  });
}

export async function notifyCupoHonesto(info: CupoHonestoInfo): Promise<void> {
  const r = await Promise.allSettled([correoCupo(info), whatsappCupo(info)]);
  for (const x of r) if (x.status === "rejected") console.error("notifyCupoHonesto:", x.reason);
}
