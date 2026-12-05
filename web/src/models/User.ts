/**
 * Mongoose model for accounts (password hash never selected by default, role enum from rbac).
 * Scope: Hashing happens in the auth routes, not here.
 */
import mongoose, { Schema } from "mongoose";
import { ROLES } from "@/lib/rbac";
const s = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  // unique + lowercase: one account per address, regardless of letter case.
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  // select:false keeps the hash out of every normal query; auth routes must opt in with .select("+passwordHash").
  passwordHash: { type: String, required: true, select: false },
  // Validated against the RBAC role list; defaults to the least-privileged role. Indexed for admin member lists.
  role: { type: String, enum: ROLES, default: "member", index: true },
  // "suspended" users are rejected by getUser() on their next request.
  status: { type: String, enum: ["active", "suspended"], default: "active" },
  emailVerified: { type: Boolean, default: false },
  college: { type: String, trim: true, maxlength: 150 },
  skills: [{ type: String, trim: true }],
  // Soft delete marker; records are kept for audit instead of being removed.
  deletedAt: Date,
}, { timestamps: true });
export const User = mongoose.models.User || mongoose.model("User", s);
