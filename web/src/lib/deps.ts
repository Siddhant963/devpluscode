/**
 * Builds the real port implementations for route handlers (architecture section 3).
 *
 * Responsibilities: the single place where concrete adapters are chosen. Tests pass fakes to services directly.
 * Deliberately holds no logic.
 */
import { SmtpMailer } from "./mailer";
import { CloudinaryImageStore } from "./cloudinary";
import type { ImageStore, Mailer } from "@/services/ports";

/** The production `Mailer` (SMTP, or "skipped" when SMTP_HOST is unset). */
export function getMailer(): Mailer {
  return new SmtpMailer();
}

/** The production `ImageStore` (Cloudinary). */
export function getImageStore(): ImageStore {
  return new CloudinaryImageStore();
}
