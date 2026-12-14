const nodemailer = require("nodemailer");
const env = require("../config/env");

// Placeholder values from .env.example count as "not configured".
const PLACEHOLDERS = ["your_email@example.com", "your_app_password"];

const isSmtpConfigured = () =>
  Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) &&
  !PLACEHOLDERS.includes(env.SMTP_USER) &&
  !PLACEHOLDERS.includes(env.SMTP_PASS);

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return transporter;
};

const defaultFrom = () =>
  env.SMTP_FROM || `"Oasis Pizza" <${env.SMTP_USER || "no-reply@localhost"}>`;

/**
 * Send an email.
 * Used later for email verification, password reset and low-stock alerts.
 *
 * Never throws. Resolves to one of:
 *   { success: true, preview: false, messageId }
 *   { success: true, preview: true }            (SMTP not configured, dev only)
 *   { success: false, error }                   (send failed / not configured in prod)
 */
const sendEmail = async ({ to, subject, text, html, from } = {}) => {
  if (!to || !subject || (!text && !html)) {
    return { success: false, error: "sendEmail needs to, subject and text or html" };
  }

  if (!isSmtpConfigured()) {
    if (env.isProduction) {
      console.error("[mailer] SMTP is not configured; email not sent to", to);
      return { success: false, error: "SMTP is not configured" };
    }
    console.log(
      [
        "[mailer] SMTP not configured - dev preview (email NOT sent):",
        `  From:    ${from || defaultFrom()}`,
        `  To:      ${to}`,
        `  Subject: ${subject}`,
        `  Body:    ${text || html}`,
      ].join("\n")
    );
    return { success: true, preview: true };
  }

  try {
    const info = await getTransporter().sendMail({
      from: from || defaultFrom(),
      to,
      subject,
      text,
      html,
    });
    return { success: true, preview: false, messageId: info.messageId };
  } catch (err) {
    console.error("[mailer] Failed to send email to", to, "-", err.message);
    return { success: false, error: err.message };
  }
};

/** Optional startup check; logs status and never throws. */
const verifyMailer = async () => {
  if (!isSmtpConfigured()) {
    console.log("[mailer] SMTP not configured - emails will be logged as dev previews");
    return false;
  }
  try {
    await getTransporter().verify();
    console.log(`[mailer] SMTP ready (${env.SMTP_HOST}:${env.SMTP_PORT})`);
    return true;
  } catch (err) {
    console.warn("[mailer] SMTP verification failed:", err.message);
    return false;
  }
};

module.exports = { sendEmail, verifyMailer, isSmtpConfigured };
