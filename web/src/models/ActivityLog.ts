/**
 * Mongoose model for the admin audit trail (who did what to which target).
 * Scope: Append-only by convention; no update paths.
 */
import mongoose, { Schema } from "mongoose";
const s = new Schema({
  // Who acted; required so every log line is attributable.
  actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  // Short verb-style code, e.g. "event.delete".
  action: { type: String, required: true },
  // Free-form id/label of the affected record.
  target: String,
  // Extra context; Mixed because it varies per action.
  meta: Schema.Types.Mixed,
}, // Only createdAt: log entries are never updated.
{ timestamps: { createdAt: true, updatedAt: false } });
export const ActivityLog = mongoose.models.ActivityLog || mongoose.model("ActivityLog", s);
