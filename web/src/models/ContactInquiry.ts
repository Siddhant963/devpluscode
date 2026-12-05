/**
 * Mongoose model for contact form submissions.
 * Scope: Storage only.
 */
import mongoose, { Schema } from "mongoose";
const s = new Schema({
  // maxlength fields cap stored size so the public form can't be used to fill the DB.
  name: { type: String, required: true, maxlength: 100 },
  // Lower-cased so lookups and duplicate detection are case-insensitive.
  email: { type: String, required: true, lowercase: true },
  type: { type: String, enum: ["general", "collaboration", "college", "sponsorship", "volunteer"], default: "general" },
  message: { type: String, required: true, maxlength: 4000 },
  // Triage state for admins; every new inquiry starts as "new".
  status: { type: String, enum: ["new", "read", "resolved"], default: "new" },
}, { timestamps: true });
export const ContactInquiry = mongoose.models.ContactInquiry || mongoose.model("ContactInquiry", s);
