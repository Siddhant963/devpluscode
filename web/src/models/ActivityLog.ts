import mongoose, { Schema } from "mongoose";
const s = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true },
  target: String,
  meta: Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false } });
export const ActivityLog = mongoose.models.ActivityLog || mongoose.model("ActivityLog", s);
