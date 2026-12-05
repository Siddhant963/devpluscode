/**
 * `Mailer` port implemented with nodemailer over the optional SMTP settings (`smtpEnv()`, `MAIL_FROM`).
 *
 * Responsibilities: send one message with bounded timeouts; when `SMTP_HOST` is unset, log only the recipient
 * domain and report "skipped" so the site works without email configured.
 * Deliberately does NOT build message content, retry, or log addresses, bodies or credentials.
 */
import nodemailer from "nodemailer";
import { smtpEnv } from "./env";
import type { Mailer, MailMessage } from "@/services/ports";

const CONNECT_TIMEOUT_MS = 10_000;
const IO_TIMEOUT_MS = 15_000;
const DEFAULT_FROM = "Dev+ Code <no-reply@localhost>";

/** SMTP-backed `Mailer`. */
export class SmtpMailer implements Mailer {
  /**
   * Sends one email.
   * @returns "sent" after the SMTP server accepted it, or "skipped" when SMTP_HOST is not configured.
   * @throws Error on connection, auth, timeout or rejection failures.
   */
  async send(message: MailMessage): Promise<"sent" | "skipped"> {
    const { host, port, user, pass, from } = smtpEnv();
    if (!host) {
      // Domain only: enough to see it work in dev without writing personal data to logs.
      console.info(`Email not configured: would send to ${message.to.split("@").pop()}`);
      return "skipped";
    }
    const transport = nodemailer.createTransport({
      host,
      port: port ?? 587,
      // 465 is implicit TLS; other ports upgrade via STARTTLS.
      secure: port === 465,
      auth: user && pass ? { user, pass } : undefined,
      connectionTimeout: CONNECT_TIMEOUT_MS,
      greetingTimeout: CONNECT_TIMEOUT_MS,
      socketTimeout: IO_TIMEOUT_MS,
    });
    try {
      await transport.sendMail({
        from: from ?? DEFAULT_FROM,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
      return "sent";
    } finally {
      transport.close();
    }
  }
}
