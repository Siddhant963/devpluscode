import mongoose, { Schema } from "mongoose";
const s = new Schema({
  event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  email: { type: String, required: true, lowercase: true },
  name: { type: String, required: true },
  regId: { type: String, required: true, unique: true },
  status: { type: String, enum: ["pending", "confirmed", "waitlisted", "cancelled", "attended"], default: "confirmed" },
  answers: { type: Map, of: String },
  attendedAt: Date,
}, { timestamps: true });
// One registration per user per event, enforced by the database and not only app code.
s.index({ event: 1, user: 1 }, { unique: true });
s.index({ event: 1, status: 1 });
export const Registration = mongoose.models.Registration || mongoose.model("Registration", s);
