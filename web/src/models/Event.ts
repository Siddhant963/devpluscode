import mongoose, { Schema } from "mongoose";
export const EVENT_CATEGORIES = ["technology", "meetup", "ai", "workshop", "hackathon", "competition", "career", "networking"] as const;
const s = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true },
  category: { type: String, enum: EVENT_CATEGORIES, required: true, index: true },
  coverImage: String,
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
export const Event = mongoose.models.Event || mongoose.model("Event", s);
