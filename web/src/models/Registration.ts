/**
 * Registration model: one sign-up for an event (public or logged-in). Owns the
 * unique indexes that prevent duplicates. Does NOT validate input (see
 * lib/schemas.ts) or send email.
 */
import mongoose, { Schema } from "mongoose";
const s = new Schema({
  event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
  // Optional: public sign-ups have no account. Legacy logged-in rows keep theirs.
  user: { type: Schema.Types.ObjectId, ref: "User" },
  // Stored lowercased so the unique {event,email} index is effectively case-insensitive.
  email: { type: String, required: true, lowercase: true, trim: true },
  name: { type: String, required: true },
  // Not `required` here on purpose: legacy rows lack them and must still be saveable (e.g. check-in).
  // The public registration schema (lib/schemas.ts) makes them mandatory for new rows.
  college: String,
  phone: String,
  linkedin: String,
  qualification: String,
  tattooStyle: String,
  emailStatus: { type: String, enum: ["sent", "failed", "skipped"] },
  regId: { type: String, required: true, unique: true },
  status: { type: String, enum: ["pending", "confirmed", "waitlisted", "cancelled", "attended"], default: "confirmed" },
  answers: { type: Map, of: String },
  attendedAt: Date,
}, { timestamps: true });
// One registration per email per event, enforced by the database and not only app code.
s.index({ event: 1, email: 1 }, { unique: true });
// Legacy one-per-user rule. Partial, because public rows have no user and a plain unique index would treat
// the missing values as equal and reject every second sign-up for an event.
s.index({ event: 1, user: 1 }, { unique: true, partialFilterExpression: { user: { $type: "objectId" } } });
s.index({ event: 1, status: 1 });
export const Registration = mongoose.models.Registration || mongoose.model("Registration", s);
