import { HttpError } from "@/lib/errors";
import { assertOpen, checkAnswers, newRegId } from "./rules";
import { Event } from "@/models/Event";
import { Registration } from "@/models/Registration";

export async function registerForEvent(
  slug: string,
  user: { _id: unknown; email: string; name: string },
  answers: Record<string, string> = {},
) {
  const ev = await Event.findOne({ slug });
  if (!ev) throw new HttpError(404, "Event not found");
  assertOpen(ev);
  checkAnswers(ev, answers);

  const existing = await Registration.findOne({ event: ev._id, user: user._id });
  if (existing && existing.status !== "cancelled") throw new HttpError(409, "You are already registered for this event");

  // Atomically claim a seat; the conditional update prevents overbooking under concurrency.
  let status: "confirmed" | "waitlisted" = "confirmed";
  if (ev.capacity) {
    const claimed = await Event.findOneAndUpdate(
      { _id: ev._id, $expr: { $lt: ["$confirmedCount", "$capacity"] } },
      { $inc: { confirmedCount: 1 } },
    );
    if (!claimed) {
      if (!ev.waitlistEnabled) throw new HttpError(409, "This event is full");
      status = "waitlisted";
    }
  } else {
    await Event.updateOne({ _id: ev._id }, { $inc: { confirmedCount: 1 } });
  }

  try {
    if (existing) { // re-registering after cancellation reuses the unique (event,user) row
      existing.status = status; existing.answers = answers as never;
      await existing.save();
      return existing;
    }
    return await Registration.create({
      event: ev._id, user: user._id, email: user.email, name: user.name,
      regId: newRegId(), status, answers,
    });
  } catch (e) {
    if (status === "confirmed") await Event.updateOne({ _id: ev._id }, { $inc: { confirmedCount: -1 } });
    if ((e as { code?: number }).code === 11000) throw new HttpError(409, "You are already registered for this event");
    throw e;
  }
}

export async function cancelRegistration(regId: string, userId: unknown) {
  const reg = await Registration.findOne({ regId, user: userId });
  if (!reg || reg.status === "cancelled") throw new HttpError(404, "Registration not found");
  const wasConfirmed = reg.status === "confirmed";
  reg.status = "cancelled"; await reg.save();
  if (wasConfirmed) {
    await Event.updateOne({ _id: reg.event }, { $inc: { confirmedCount: -1 } });
    // promote the oldest waitlisted participant into the freed seat
    const next = await Registration.findOneAndUpdate(
      { event: reg.event, status: "waitlisted" }, { status: "confirmed" }, { sort: { createdAt: 1 } },
    );
    if (next) await Event.updateOne({ _id: reg.event }, { $inc: { confirmedCount: 1 } });
  }
  return reg;
}

export async function checkIn(eventId: string, regId: string) {
  const reg = await Registration.findOne({ regId, event: eventId });
  if (!reg) throw new HttpError(404, "Registration not found for this event");
  if (reg.status === "attended") throw new HttpError(409, "Already checked in");
  if (reg.status !== "confirmed") throw new HttpError(409, `Cannot check in a ${reg.status} registration`);
  reg.status = "attended"; reg.attendedAt = new Date(); await reg.save();
  return reg;
}
