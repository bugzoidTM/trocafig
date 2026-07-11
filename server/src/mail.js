// E-mail transacional via SMTP (nodemailer), espelhando o notify do CasoCerto:
// sem SMTP_* configurado vira no-op logado — nenhum fluxo do app pode quebrar
// por causa de e-mail.
import nodemailer from "nodemailer";

const FROM = process.env.SMTP_FROM || "TrocaFig <nao-responda@nutef.com>";

// Destinatário dos relatórios do agente CEO e dos feedbacks encaminhados.
export const CEO_REPORT_TO = process.env.CEO_REPORT_TO || null;

let transporter = null;

function getTransporter() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true", // true = 465
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
}

export function mailEnabled() {
  return !!process.env.SMTP_HOST;
}

export async function sendMail(to, subject, html, text) {
  const t = getTransporter();
  if (!t || !to) {
    console.log(
      `[mail] SMTP não configurado — e-mail suprimido: to=${to} subject="${subject}"`
    );
    return false;
  }
  await t.sendMail({ from: FROM, to, subject, html, text });
  return true;
}

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
