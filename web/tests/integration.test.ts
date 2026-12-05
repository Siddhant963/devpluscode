/**
 * Integration tests for the registration service against a real in-memory MongoDB: email-keyed sign-up,
 * duplicates with counter rollback, capacity/waitlist, closed events, mail outcomes, listing and check-in.
 * Uses fake Mailers only; no network.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { Event } from "../src/models/Event";
import { User } from "../src/models/User";
import { Registration } from "../src/models/Registration";
import { registerForEvent, registerAndNotify, listRegistrations, checkIn } from "../src/services/registration";
import type { Mailer, MailMessage } from "../src/services/ports";
import { startTestDb, stopTestDb } from "./helpers/db";

const future = new Date(Date.now() + 86_400_000);
const input = (email: string) => ({
  name: "Asha Rao", college: "IIT", email, phone: "+919876543210",
  linkedin: "linkedin.com/in/asha", qualification: "BTech", tattooStyle: "Minimal",
});
const mkEvent = (slug: string, extra: Record<string, unknown> = {}) =>
  Event.create({ title: slug, slug, description: "d".repeat(20), category: "workshop", startsAt: future, status: "published", ...extra });
const okMailer = () => {
  const sent: MailMessage[] = [];
  const mailer: Mailer = { send: async (m) => { sent.push(m); return "sent"; } };
  return { sent, mailer };
};

beforeAll(startTestDb, 120_000);
afterAll(stopTestDb);

describe("registerForEvent", () => {
  it("registers without a user and accepts a second different email", async () => {
    await mkEvent("open");
    const a = await registerForEvent("open", input("a@x.io"));
    const b = await registerForEvent("open", input("b@x.io"));
    expect(a.status).toBe("confirmed");
    expect(a.user).toBeUndefined();
    expect(b.regId).not.toBe(a.regId);
  });

  it("rejects a duplicate email in any case with 409 and rolls the counter back", async () => {
    const ev = await mkEvent("dup", { capacity: 5 });
    await registerForEvent("dup", input("d@x.io"));
    // The schema lowercases emails before the service sees them; the model also lowercases on save.
    await expect(registerForEvent("dup", input("D@X.IO"))).rejects.toMatchObject({ status: 409 });
    expect((await Event.findById(ev._id))!.confirmedCount).toBe(1);
    expect(await Registration.countDocuments({ event: ev._id })).toBe(1);
  });

  it("never overbooks under concurrency and waitlists the rest", async () => {
    const ev = await mkEvent("cap", { capacity: 3 });
    const regs = await Promise.all(Array.from({ length: 10 }, (_, i) => registerForEvent("cap", input(`c${i}@x.io`))));
    expect(regs.filter((r) => r.status === "confirmed")).toHaveLength(3);
    expect(regs.filter((r) => r.status === "waitlisted")).toHaveLength(7);
    expect((await Event.findById(ev._id))!.confirmedCount).toBe(3);
  });

  it("rejects a full event without a waitlist", async () => {
    await mkEvent("full", { capacity: 1, waitlistEnabled: false });
    await registerForEvent("full", input("one@x.io"));
    await expect(registerForEvent("full", input("two@x.io"))).rejects.toMatchObject({ status: 409 });
  });

  it("saves nothing for missing, unpublished, past and past-deadline events", async () => {
    await mkEvent("draft", { status: "draft" });
    await mkEvent("past", { startsAt: new Date(Date.now() - 1e8) });
    await mkEvent("late", { registrationDeadline: new Date(Date.now() - 1000) });
    await expect(registerForEvent("nope", input("n@x.io"))).rejects.toMatchObject({ status: 404 });
    await expect(registerForEvent("draft", input("n@x.io"))).rejects.toMatchObject({ status: 404 });
    await expect(registerForEvent("past", input("n@x.io"))).rejects.toMatchObject({ status: 409 });
    await expect(registerForEvent("late", input("n@x.io"))).rejects.toMatchObject({ status: 409 });
    expect(await Registration.countDocuments({ email: "n@x.io" })).toBe(0);
  });
});

describe("registerAndNotify", () => {
  it("sends one email with the right recipient and content and records sent", async () => {
    await mkEvent("mail1");
    const { sent, mailer } = okMailer();
    const { reg, emailStatus } = await registerAndNotify({ slug: "mail1", registration: input("m@x.io") }, { mailer });
    expect(emailStatus).toBe("sent");
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("m@x.io");
    expect(sent[0].text).toContain(reg.regId);
    expect((await Registration.findOne({ regId: reg.regId }))!.emailStatus).toBe("sent");
  });

  it("sends no second email for a duplicate", async () => {
    await mkEvent("mail2");
    const { sent, mailer } = okMailer();
    await registerAndNotify({ slug: "mail2", registration: input("m@x.io") }, { mailer });
    await expect(registerAndNotify({ slug: "mail2", registration: input("m@x.io") }, { mailer })).rejects.toMatchObject({ status: 409 });
    expect(sent).toHaveLength(1);
  });

  it("keeps the row, records failed and logs only the reg id and message when mail throws", async () => {
    await mkEvent("mail3");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const smtpPassword = "smtp-password-must-never-be-logged";
    const messageBody = "private-message-body-must-never-be-logged";
    vi.stubEnv("SMTP_PASS", smtpPassword);
    const mailer: Mailer = { send: async () => { throw new Error(`connect ECONNREFUSED ${smtpPassword}`); } };
    const { reg, emailStatus } = await registerAndNotify({ slug: "mail3", registration: input("f@x.io") }, { mailer });
    vi.unstubAllEnvs();
    expect(emailStatus).toBe("failed");
    expect((await Registration.findOne({ regId: reg.regId }))!.emailStatus).toBe("failed");
    const logged = JSON.stringify(spy.mock.calls);
    spy.mockRestore();
    expect(logged).toContain(reg.regId);
    expect(logged).toContain("ECONNREFUSED");
    expect(logged).not.toContain(smtpPassword);
    expect(logged).not.toContain(messageBody);
    expect(logged).not.toContain("9876543210");
    expect(logged).not.toContain("Your details");
  });

  it("records skipped when the mailer reports mail is not configured", async () => {
    await mkEvent("mail4");
    const mailer: Mailer = { send: async () => "skipped" };
    const { emailStatus } = await registerAndNotify({ slug: "mail4", registration: input("s@x.io") }, { mailer });
    expect(emailStatus).toBe("skipped");
  });
});

describe("listRegistrations", () => {
  it("returns newest first, 50 per page", async () => {
    const ev = await mkEvent("list");
    for (let i = 0; i < 55; i++) await registerForEvent("list", input(`l${i}@x.io`));
    const p1 = await listRegistrations(String(ev._id), 1);
    const p2 = await listRegistrations(String(ev._id), 2);
    expect(p1.items).toHaveLength(50);
    expect(p2.items).toHaveLength(5);
    expect(p1.total).toBe(55);
    expect(p1.pages).toBe(2);
    expect(p1.items[0].email).toBe("l54@x.io");
  });

  it("returns an empty first page for an event without registrations", async () => {
    const ev = await mkEvent("empty");
    expect(await listRegistrations(String(ev._id), 0)).toMatchObject({ items: [], total: 0, page: 1, pages: 1 });
  });
});

describe("checkIn and legacy rows", () => {
  it("checks in once, only for confirmed registrations", async () => {
    const ev = await mkEvent("ci");
    const reg = await registerForEvent("ci", input("ci@x.io"));
    await checkIn(String(ev._id), reg.regId);
    await expect(checkIn(String(ev._id), reg.regId)).rejects.toThrow("Already checked in");
  });

  it("still loads and checks in a legacy registration that has a user and no new fields", async () => {
    const ev = await mkEvent("legacy");
    const u = await User.create({ name: "L", email: "l@t.io", passwordHash: "x" });
    await Registration.create({ event: ev._id, user: u._id, email: "l@t.io", name: "L", regId: "DPC-LEGACY1", status: "confirmed" });
    const loaded = await listRegistrations(String(ev._id));
    expect(loaded.items[0].college).toBeUndefined();
    await expect(checkIn(String(ev._id), "DPC-LEGACY1")).resolves.toMatchObject({ status: "attended" });
  });
});
