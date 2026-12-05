/** Unit tests for lib/mailer.ts with nodemailer mocked: no SMTP connection is ever opened. */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { sendMail, close, createTransport } = vi.hoisted(() => {
  const sendMail = vi.fn().mockResolvedValue({});
  const close = vi.fn();
  return { sendMail, close, createTransport: vi.fn(() => ({ sendMail, close })) };
});
vi.mock("nodemailer", () => ({ default: { createTransport } }));

import { SmtpMailer } from "../src/lib/mailer";

const message = { to: "a@example.com", subject: "s", text: "t", html: "<p>t</p>" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

describe("SmtpMailer", () => {
  it("returns skipped and opens no connection without SMTP_HOST, logging only the domain", async () => {
    vi.stubEnv("SMTP_HOST", "");
    expect(await new SmtpMailer().send(message)).toBe("skipped");
    expect(createTransport).not.toHaveBeenCalled();
    expect(console.info).toHaveBeenCalledWith(expect.stringContaining("would send to example.com"));
    expect(console.info).not.toHaveBeenCalledWith(expect.stringContaining("a@example.com"));
  });
  it("sends with timeouts and MAIL_FROM when SMTP_HOST is set", async () => {
    vi.stubEnv("SMTP_HOST", "smtp.test");
    vi.stubEnv("SMTP_PORT", "465");
    vi.stubEnv("MAIL_FROM", "Dev <d@test>");
    expect(await new SmtpMailer().send(message)).toBe("sent");
    const opts = (createTransport.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(opts).toMatchObject({ host: "smtp.test", port: 465, secure: true, connectionTimeout: 10_000, socketTimeout: 15_000 });
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ from: "Dev <d@test>", to: "a@example.com" }));
    expect(close).toHaveBeenCalled();
  });
  it("rejects and still closes the transport when sending fails", async () => {
    vi.stubEnv("SMTP_HOST", "smtp.test");
    sendMail.mockRejectedValueOnce(new Error("boom"));
    await expect(new SmtpMailer().send(message)).rejects.toThrow("boom");
    expect(close).toHaveBeenCalled();
  });
});
