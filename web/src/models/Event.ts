/**
 * Event model: events and workshops shown on the site. `category` is derived
 * from `type` on save. Does NOT contain business rules or input validation
 * (see lib/schemas.ts).
 */
import mongoose, { Schema } from "mongoose";
import { EVENT_TYPES, categoryForType, type EventType } from "../lib/eventType";
export const EVENT_CATEGORIES = ["technology", "meetup", "ai", "workshop", "hackathon", "competition", "career", "networking"] as const;
const s = new Schema({
  // What the admin picks; `category` is derived from it (lib/eventType.ts, ADR-9).
  type: { type: String, enum: EVENT_TYPES, default: "event", required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true },
  category: { type: String, enum: EVENT_CATEGORIES, required: true, index: true },
  coverImage: String,
  posterUrl: String,
  posterPublicId: String, // Cloudinary public id, needed to delete the image later
  published: { type: Boolean, default: true },
  startsAt: { type: Date, required: true, index: true },
  endsAt: Date,
  mode: { type: String, enum: ["online", "offline", "hybrid"], default: "offline" },
  venue: String,
  registrationDeadline: Date,
  capacity: { type: Number, min: 1 }, // undefined means unlimited
  confirmedCount: { type: Number, default: 0 },
  waitlistEnabled: { type: Boolean, default: true },
  agenda: [{ time: String, title: String }],
  faqs: [{ q: String, a: String }],
  eligibility: String,
  rules: String,
  customFields: [{ key: String, label: String, required: Boolean }],
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
}, { timestamps: true });
// Serves the "upcoming published" query (services/events.ts listUpcoming) without a collection scan.
s.index({ status: 1, startsAt: 1 });
// Fill category from type when missing, and re-derive when an existing doc changes type. Docs created with an
// explicit category (legacy callers) keep it.
s.pre("validate", function () {
  if (!this.category || (!this.isNew && this.isModified("type"))) this.category = categoryForType(this.type as EventType);
});
export const Event = mongoose.models.Event || mongoose.model("Event", s);
