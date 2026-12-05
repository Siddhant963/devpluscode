/**
 * Environment configuration.
 *
 * - `env()` validates the REQUIRED settings (database, auth secret, public URL) once and caches them.
 * - `smtpEnv()` / `cloudinaryEnv()` expose OPTIONAL integrations (email, image hosting).
 *
 * Deliberately does NOT throw for the optional groups: without them the site must still run
 * (emails are logged instead of sent, uploads are unavailable). Callers decide what "absent" means.
 */
import { z } from "zod";
const schema = z.object({
  MONGODB_URI: z.string().min(1),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 chars"),
  APP_URL: z.string().url().default("http://localhost:3000"),
});
let cached: z.infer<typeof schema> | null = null;

/** Returns the validated required settings. Throws a ZodError if one is missing or invalid. */
export function env() {
  if (!cached) cached = schema.parse(process.env);
  return cached;
}

/**
 * Reads one optional variable. Blank values count as unset because `.env.example` ships
 * empty placeholders (`SMTP_HOST=`) that people copy verbatim.
 */
function optional(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}

/** Optional SMTP settings; every field is undefined when unset. `port` is undefined if not a valid number. */
export function smtpEnv() {
  const port = Number(optional("SMTP_PORT"));
  return {
    host: optional("SMTP_HOST"),
    port: Number.isInteger(port) && port > 0 ? port : undefined,
    user: optional("SMTP_USER"),
    pass: optional("SMTP_PASS"),
    from: optional("MAIL_FROM"),
  };
}

/** Optional Cloudinary credentials; every field is undefined when unset. Read on each call (not cached) so tests can change them. */
export function cloudinaryEnv() {
  return {
    cloudName: optional("CLOUDINARY_CLOUD_NAME"),
    apiKey: optional("CLOUDINARY_API_KEY"),
    apiSecret: optional("CLOUDINARY_API_SECRET"),
  };
}
