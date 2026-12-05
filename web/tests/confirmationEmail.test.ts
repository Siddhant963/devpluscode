/** Unit tests for services/confirmationEmail.ts (pure). */
import { describe, it, expect } from "vitest";
import { buildConfirmationEmail } from "../src/services/confirmationEmail";

const ev = { title: "AI Workshop", startsAt: new Date("2027-01-05T13:00:00Z"), mode: "offline", venue: "Hall 3, Pune" };
const reg = {
  regId: "DPC-ABC123", status: "confirmed", name: "Asha Rao", email: "asha@example.com", college: "IIT Pune",
  phone: "+919876543210", linkedin: "linkedin.com/in/asha", qualification: "BTech", tattooStyle: "Minimal",
};

describe("buildConfirmationEmail", () => {
  it("contains the title, IST date, venue/mode and every detail in text and html", () => {
    const m = buildConfirmationEmail(ev, reg);
    for (const body of [m.text, m.html]) {
      expect(body).toContain("AI Workshop");
      expect(body).toContain("5 Jan 2027");
      expect(body).toContain("6:30"); // 13:00 UTC is 18:30 IST
      expect(body).toContain("IST");
      expect(body).toContain("offline");
      expect(body).toContain("Hall 3, Pune");
      for (const v of Object.values(reg).filter((x) => x !== "confirmed")) expect(body).toContain(v);
    }
    expect(m.text).toContain("Confirmed");
  });
  it("shows Waitlisted for a waitlisted registrant", () => {
    const m = buildConfirmationEmail(ev, { ...reg, status: "waitlisted" });
    expect(m.text).toContain("Waitlisted");
    expect(m.html).toContain("Waitlisted");
    expect(m.subject).toContain("waitlisted");
  });
  it("escapes HTML in user text", () => {
    const m = buildConfirmationEmail({ ...ev, title: "<b>T</b>" }, { ...reg, name: "<script>alert(1)</script>" });
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("&lt;script&gt;");
    expect(m.html).not.toContain("<b>T</b>");
  });
  it("strips newlines from the subject", () => {
    const m = buildConfirmationEmail({ ...ev, title: "Hi\r\nBcc: x@evil.com" }, reg);
    expect(m.subject).not.toMatch(/[\r\n]/);
  });
  it("omits missing legacy fields and handles an event without a venue", () => {
    const m = buildConfirmationEmail({ ...ev, venue: undefined, mode: "online" }, { ...reg, college: undefined });
    expect(m.text).not.toContain("undefined");
    expect(m.text).not.toContain("College");
    expect(m.text).toContain("Where: online");
  });
  it("throws on an invalid event date", () => {
    expect(() => buildConfirmationEmail({ ...ev, startsAt: new Date("x") }, reg)).toThrow(RangeError);
  });
});

describe("buildConfirmationEmail template", () => {
  it("shows the logo, animated header and a link to the event page", () => {
    const m = buildConfirmationEmail({ ...ev, slug: "ai-workshop" }, reg);
    expect(m.html).toContain("https://www.devpluscode.com/brand/logo.jpg");
    expect(m.html).toContain("https://www.devpluscode.com/email/header.gif");
    expect(m.html).toContain('href="https://www.devpluscode.com/events/ai-workshop"');
    expect(m.html).toContain("REGISTRATION CONFIRMED");
  });
  it("links to the events list without a slug and cannot be broken out of by a hostile one", () => {
    expect(buildConfirmationEmail(ev, reg).html).toContain('href="https://www.devpluscode.com/events"');
    expect(buildConfirmationEmail({ ...ev, slug: '"><script>' }, reg).html).not.toContain("<script>");
  });
});
