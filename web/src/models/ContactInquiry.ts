import mongoose, { Schema } from "mongoose";
const s = new Schema({
  name: { type: String, required: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true },
  type: { type: String, enum: ["general", "collaboration", "college", "sponsorship", "volunteer"], default: "general" },
  message: { type: String, required: true, maxlength: 4000 },
  status: { type: String, enum: ["new", "read", "resolved"], default: "new" },
}, { timestamps: true });
export const ContactInquiry = mongoose.models.ContactInquiry || mongoose.model("ContactInquiry", s);
