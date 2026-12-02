import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { Event } from "../src/models/Event";
import { User } from "../src/models/User";
import { Registration } from "../src/models/Registration";
import { registerForEvent, cancelRegistration, checkIn } from "../src/services/registration";

let mongod: MongoMemoryServer;
const mk = (n: string) => User.create({ name: n, email: `${n}@t.io`, passwordHash: "x" });
const future = new Date(Date.now() + 86_400_000);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Registration.syncIndexes();
}, 120_000);
afterAll(async () => { await mongoose.disconnect(); await mongod.stop(); });

describe("registration engine (real MongoDB)", () => {
  it("blocks duplicate registrations", async () => {
    await Event.create({ title: "Dup", slug: "dup", description: "d".repeat(20), category: "workshop", startsAt: future, status: "published" });
    const u = await mk("dup");
    await registerForEvent("dup", u);
    await expect(registerForEvent("dup", u)).rejects.toThrow("already registered");
  });

  it("never overbooks under concurrency and waitlists the rest", async () => {
    const ev = await Event.create({ title: "Cap", slug: "cap", description: "d".repeat(20), category: "hackathon", startsAt: future, status: "published", capacity: 3 });
    const users = await Promise.all(Array.from({ length: 10 }, (_, i) => mk(`c${i}`)));
    const regs = await Promise.all(users.map((u) => registerForEvent("cap", u)));
    expect(regs.filter((r) => r.status === "confirmed")).toHaveLength(3);
    expect(regs.filter((r) => r.status === "waitlisted")).toHaveLength(7);
    expect((await Event.findById(ev._id))!.confirmedCount).toBe(3);
  });

  it("promotes the waitlist on cancellation", async () => {
    const regs = await Registration.find({ status: "confirmed" }).populate("event");
    const target = regs.find((r) => (r.event as unknown as { slug: string }).slug === "cap")!;
    await cancelRegistration(target.regId, target.user);
    const ev = await Event.findOne({ slug: "cap" });
    expect(ev!.confirmedCount).toBe(3);
    expect(await Registration.countDocuments({ event: ev!._id, status: "confirmed" })).toBe(3);
  });

  it("checks in once, only for confirmed registrations", async () => {
    const ev = await Event.findOne({ slug: "dup" });
    const reg = await Registration.findOne({ event: ev!._id });
    await checkIn(String(ev!._id), reg!.regId);
    await expect(checkIn(String(ev!._id), reg!.regId)).rejects.toThrow("Already checked in");
  });

  it("rejects registration for drafts and closed events", async () => {
    await Event.create({ title: "Draft", slug: "draft", description: "d".repeat(20), category: "ai", startsAt: future, status: "draft" });
    await Event.create({ title: "Past", slug: "past", description: "d".repeat(20), category: "ai", startsAt: new Date(Date.now() - 1e8), status: "published" });
    const u = await mk("late");
    await expect(registerForEvent("draft", u)).rejects.toThrow("not found");
    await expect(registerForEvent("past", u)).rejects.toThrow("closed");
  });
});
