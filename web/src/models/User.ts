import mongoose, { Schema } from "mongoose";
import { ROLES } from "@/lib/rbac";
const s = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, default: "member", index: true },
  status: { type: String, enum: ["active", "suspended"], default: "active" },
  emailVerified: { type: Boolean, default: false },
  college: { type: String, trim: true, maxlength: 150 },
  skills: [{ type: String, trim: true }],
  deletedAt: Date,
}, { timestamps: true });
export const User = mongoose.models.User || mongoose.model("User", s);
