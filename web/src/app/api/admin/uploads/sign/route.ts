/**
 * POST /api/admin/uploads/sign: returns signed parameters for a direct browser upload to Cloudinary.
 * Requires `events:write` (401 no session, 403 lacking permission, 503 Cloudinary not configured).
 * Returns ONLY cloudName, apiKey, timestamp, folder and signature; the API secret never leaves the server.
 */
import { HttpError, requirePermission } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { signUpload } from "@/lib/cloudinary";
import { cloudinaryEnv } from "@/lib/env";

export const POST = handle(async () => {
  await requirePermission("events:write");
  const { cloudName, apiKey, apiSecret } = cloudinaryEnv();
  if (!cloudName || !apiKey || !apiSecret) throw new HttpError(503, "Image hosting is not configured");
  return json(signUpload(new Date()));
});
