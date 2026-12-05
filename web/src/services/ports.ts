/**
 * Ports (small interfaces) for the outside world, so use cases never import nodemailer or fetch directly
 * (CLAUDE.md section 2, dependency inversion).
 *
 * Responsibilities: declare `Mailer` and `ImageStore`. Implementations live in `lib/` and tests pass fakes.
 * Deliberately contains no logic and no implementation.
 */

/** A plain-text + HTML email to a single recipient. */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Sends email. Resolves "sent" on success, or "skipped" when mail is not configured (nothing was attempted).
 * Implementations must reject (throw) on real failures so callers can record `emailStatus`.
 */
export interface Mailer {
  send(message: MailMessage): Promise<"sent" | "skipped">;
}

/** Hosted image storage (Cloudinary in production). */
export interface ImageStore {
  /** Deletes the image with the given public id. Rejects on failure; callers decide whether that is fatal. */
  destroy(publicId: string): Promise<void>;
}
