// AVISO A LA CASA CUANDO EL EQUIPO MUEVE DINERO O UNA FECHA.
//
// Desde el 22 dic 2026 quien es equipo de una operadora de la casa, con la
// facultad `devoluciones`, puede devolver dinero y reprogramar una salida
// cobrada (`lib/auth/devoluciones.ts`). El dinero sale de la cuenta de la casa:
// cada acto le llega por correo el mismo momento, con quién lo hizo.
//
// Sólo sale cuando NO lo hizo la casa. Best-effort: un aviso caído no tumba la
// devolución, que ya quedó escrita en `reembolsos` con su `quien`.

import { ADMIN_EMAIL, FROM } from "@/lib/notifications/notify-admin";

const PANEL = "https://caminante.numanhub.com/caminante/admin/salidas";

export type ActoDelEquipo = {
  /** Nombre de quien lo hizo, como está en el equipo. */
  quien: string;
  acto: "devolucion" | "cancelacion" | "reprogramacion";
  experiencia: string;
  salida: string;
  /** Una frase: a cuántas personas, de qué fecha a cuál, el motivo. */
  detalle: string;
  /** Lo que se pidió devolver, si el acto mueve dinero. */
  montoMxn?: number | null;
};

const TITULO: Record<ActoDelEquipo["acto"], string> = {
  devolucion: "Devolución hecha por el equipo",
  cancelacion: "Salida cancelada por el equipo",
  reprogramacion: "Salida reprogramada por el equipo",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pesos = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 }).format(n);

export function asuntoDelActo(a: ActoDelEquipo): string {
  const monto = a.montoMxn != null && a.montoMxn > 0 ? ` · ${pesos(a.montoMxn)}` : "";
  return `${TITULO[a.acto]} · ${a.experiencia} (${a.salida})${monto} — ${a.quien}`;
}

export async function notifyActoDelEquipo(a: ActoDelEquipo): Promise<void> {
  try {
    const key = process.env.RESEND_API_KEY;
    if (!key) return;
    const fila = (k: string, v: string) =>
      `<tr><td style="padding:6px 12px;color:#637154;font-size:13px;">${k}</td><td style="padding:6px 12px;font-size:14px;font-weight:600;color:#20211c;">${esc(v)}</td></tr>`;
    const html = `<body style="margin:0;background:#fbfbf7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid rgba(32,33,28,.13);border-radius:16px;overflow:hidden;">
<div style="background:#20392b;color:#fff;padding:16px 20px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;">Caminante · ${TITULO[a.acto]}</div>
<table style="width:100%;border-collapse:collapse;">
${fila("Quién", a.quien)}
${fila("Experiencia", a.experiencia)}
${fila("Salida", a.salida)}
${a.montoMxn != null && a.montoMxn > 0 ? fila("Importe", pesos(a.montoMxn)) : ""}
${fila("Detalle", a.detalle)}
</table>
<div style="padding:14px 20px 20px;"><a href="${PANEL}" style="display:inline-block;background:#ff5d36;color:#fff;text-decoration:none;border-radius:999px;padding:10px 22px;font-size:14px;font-weight:600;">Ver en Salidas</a></div>
</div></body>`;
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "caminante-notify/1.0", Accept: "application/json" },
      body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: asuntoDelActo(a), html }),
    });
  } catch (e) {
    console.error("notifyActoDelEquipo:", e);
  }
}
