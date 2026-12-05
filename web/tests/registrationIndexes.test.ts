/**
 * Integration tests against an in-memory MongoDB for the Registration unique
 * indexes ({event,email} and the partial {event,user}) and the Event
 * type->category hook. Never touches a real database.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { Event } from "../src/models/Event";
import { Registration } from "../src/models/Registration";
import { startTestDb, stopTestDb } from "./helpers/db";

const base = { name: "A", college: "C", phone: "9876543210", linkedin: "in/a", qualification: "q", tattooStyle: "s" };
let n = 0;
const reg = (event: unknown, email: string) => Registration.create({ ...base, event, email, regId: `R${++n}` });
const mkEvent = (slug: string) =>
  Event.create({ title: slug, slug, description: "d".repeat(20), type: "workshop", startsAt: new Date(Date.now() + 86_400_000), status: "published" });

beforeAll(startTestDb, 120_000);
afterAll(stopTestDb);

describe("Registration indexes (real MongoDB)", () => {
  it("saves two public registrations with different emails on one event", async () => {
    const ev = await mkEvent("two-public");
    await reg(ev._id, "a@x.io");
    await expect(reg(ev._id, "b@x.io")).resolves.toBeTruthy();
    expect(await Registration.countDocuments({ event: ev._id })).toBe(2);
  });

  it("rejects the same email in a different case on the same event", async () => {
    const ev = await mkEvent("case");
    await reg(ev._id, "dup@x.io");
    await expect(reg(ev._id, "DUP@X.io")).rejects.toMatchObject({ code: 11000 });
  });

  it("allows the same email on another event", async () => {
    const [e1, e2] = [await mkEvent("one"), await mkEvent("two")];
    await reg(e1._id, "same@x.io");
    await expect(reg(e2._id, "same@x.io")).resolves.toBeTruthy();
  });

  it("stores public email in lowercase and leaves the account optional", async () => {
    const ev = await mkEvent("normalised-email");
    const saved = await reg(ev._id, "  Mixed.Case@Example.IO  ");

    expect(saved.email).toBe("mixed.case@example.io");
    expect(saved.user).toBeUndefined();
  });
});

describe("Event model", () => {
  it("derives category from type when none is given, and defaults published", async () => {
    const ev = await Event.create({ title: "T", slug: "derive", description: "d".repeat(20), type: "workshop", startsAt: new Date() });
    expect(ev.category).toBe("workshop");
    expect(ev.published).toBe(true);
  });
});
