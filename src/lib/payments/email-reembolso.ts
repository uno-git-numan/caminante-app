// El correo que avisa un reembolso.
//
// REUSA el armazón de `lib/operadores/emails.ts` a propósito — mismo criterio
// que ahí: ese cascarón ya sobrevivió Gmail y Apple Mail de verdad (remitente
// «Luis · Caminante» que lo saca de Promociones, tablas aplanadas para que no
// se corte en iPhone). Un segundo sistema de correo volvería a aprender las
// mismas lecciones caras.
//
// ⚠️ Sale SOLO cuando Stripe ya confirmó. Un correo que dice «te devolvimos tu
// dinero» antes de que el dinero se mueva es una promesa que no controlamos.

import { sendViaResend } from "@/lib/email/resend";

const CREMA = "#fbfbf7";
const LAGOON = "#3e4836";
const ARENA = "#d4cec6";
const OLIVO = "#776f67";

// El armazón se exporta: el aviso de cambio de fecha (D33) lo reusa en vez de
// abrir un tercer cascarón de correo.
export const firstName = (full: string | null): string => {
  if (!full) return "hola";
  const n = full.trim().split(/\s+/)[0] || "hola";
  return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
};

export const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const pesos = (n: number): string => "$" + Math.round(n).toLocaleString("es-MX");

export function shell(inner: string): string {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:${CREMA};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREMA};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid ${ARENA};border-radius:18px;overflow:hidden;">
<tr><td style="padding:32px 36px 8px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="font-size:12px;letter-spacing:3px;color:${OLIVO};text-transform:uppercase;">Caminante</div></td></tr>
${inner}
<tr><td style="padding:14px 36px 30px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
<div style="border-top:1px solid ${ARENA};padding-top:18px;font-size:13px;line-height:1.6;color:${OLIVO};">¿Dudas? Responde este correo y te contestamos.</div></td></tr>
</table>
<div style="max-width:540px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:11px;color:${OLIVO};padding:18px 8px;">Caminante by NUMAN &middot; uno@numanhub.com</div>
</td></tr></table></body></html>`;
}

export const p = (t: string) =>
  `<tr><td style="padding:0 36px 8px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;"><p style="margin:0 0 10px;font-size:16px;line-height:1.6;color:${LAGOON};">${t}</p></td></tr>`;
export const h1 = (t: string) =>
  `<tr><td style="padding:16px 36px 0;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;"><h1 style="margin:0 0 14px;font-size:26px;line-height:1.25;color:${LAGOON};font-weight:600;">${t}</h1></td></tr>`;

/**
 * @param cancelada true = se cayó la salida entera. El motivo cambia el tono:
 *   quien se dio de baja ya sabe por qué; a quien le cancelaron el viaje hay
 *   que decírselo, no dejarlo deducirlo de un movimiento en su tarjeta.
 */
export async function emailReembolso(i: {
  to: string;
  nombre: string | null;
  experiencia: string;
  salida: string;
  monto: number;
  cancelada: boolean;
  /**
   * La bonificación del 20 % (D23 §5): sólo cuando la salida se canceló por
   * causa de quien opera. Se paga por transferencia, así que este correo es
   * donde se le pide la cuenta; la cuenta no se guarda en el sistema.
   */
  bonificacion?: { monto: number; venceEl: string } | null;
  /**
   * La salida CAMBIÓ de fecha y esta reserva no aceptó la nueva (D33). No se
   * canceló la salida ni se bajó la persona: se dice lo que pasó, con la fecha
   * que había reservado. Aquí la bonificación depende de la causa del cambio.
   */
  cambioDeFecha?: { fechaAnterior: string } | null;
}): Promise<boolean> {
  const n = firstName(i.nombre);
  const cambio = i.cambioDeFecha ?? null;
  const bono = (i.cancelada || cambio) && i.bonificacion && i.bonificacion.monto > 0 ? i.bonificacion : null;
  const venceBono = bono
    ? new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", day: "numeric", month: "long" }).format(new Date(`${bono.venceEl}T12:00:00Z`))
    : "";
  const viaje = `${esc(i.experiencia)}${i.salida ? ` · ${esc(i.salida)}` : ""}`;
  const titulo = i.cancelada ? `${n}, cancelamos esta salida.` : `${n}, tu reembolso va en camino.`;
  const primeraPlana = cambio
    ? `La salida de ${i.experiencia} que reservaste para el ${cambio.fechaAnterior} cambió de fecha y no vas en la nueva. Cancelamos tu lugar y te devolvimos el 100 % de lo que pagaste.`
    : i.cancelada
      ? `Tuvimos que cancelar ${i.experiencia}${i.salida ? ` · ${i.salida}` : ""}.`
      : `Cancelamos tu lugar en ${i.experiencia}${i.salida ? ` · ${i.salida}` : ""} y te devolvimos lo que pagaste.`;
  const primera = cambio
    ? `La salida de <b>${esc(i.experiencia)}</b> que reservaste para el ${esc(cambio.fechaAnterior)} cambió de fecha y no vas en la nueva. Cancelamos tu lugar y te devolvimos el <b>100 %</b> de lo que pagaste.`
    : i.cancelada
      ? `Tuvimos que cancelar <b>${viaje}</b>. Sentimos mucho el cambio de planes — no es una decisión que tomemos a la ligera.`
      : `Cancelamos tu lugar en <b>${viaje}</b> y te devolvimos lo que pagaste.`;
  const porQueElBono = cambio ? "el cambio de fecha" : "la cancelación";

  const html = shell(
    h1(titulo) +
      p(primera) +
      p(`Te reembolsamos <b>${pesos(i.monto)} MXN</b> por la misma tarjeta con la que pagaste. Tu banco suele tardar entre 5 y 10 días hábiles en reflejarlo; nosotros ya lo soltamos.`) +
      (bono
        ? p(`Además, como ${porQueElBono} fue por una causa atribuible a quien opera la experiencia, te corresponde una <b>bonificación del 20 %</b> de lo que pagaste: <b>${pesos(bono.monto)} MXN</b>. Te la pagamos por transferencia a más tardar el <b>${venceBono}</b>. Respóndenos este correo con la cuenta (CLABE) y el nombre del titular a la que quieres recibirla.`)
        : "") +
      p(
        i.cancelada
          ? "Si quieres, te avisamos en cuanto abramos una fecha nueva. Nos encantaría caminar contigo."
          : "Si esto fue un error o quieres volver a apartar tu lugar, respóndenos y lo resolvemos.",
      ),
  );
  const text = `${titulo}\n\n${primeraPlana}\n\nReembolso: ${pesos(i.monto)} MXN, por la misma tarjeta. Tu banco suele tardar entre 5 y 10 días hábiles.${bono ? `\n\nAdemás te corresponde una bonificación del 20 % de lo que pagaste: ${pesos(bono.monto)} MXN, por transferencia, a más tardar el ${venceBono}. Respóndenos este correo con la cuenta (CLABE) y el nombre del titular a la que quieres recibirla.` : ""}\n\nCaminante by NUMAN · uno@numanhub.com`;

  return sendViaResend(i.to, i.cancelada ? "Cancelamos tu salida y te reembolsamos" : "Tu reembolso de Caminante", html, {
    ua: "caminante-reembolsos/1.0",
    text,
  });
}
