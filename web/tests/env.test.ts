/**
 * Unit tests for the optional env getters in src/lib/env.ts.
 * Covers: unset -> undefined (no throw), blank -> undefined, values passed through, bad port ignored.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { smtpEnv, cloudinaryEnv } from "../src/lib/env";

const KEYS = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_FROM", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
let saved: Record<string, string | undefined>;

beforeEach(() => { saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]])); KEYS.forEach((k) => delete process.env[k]); });
afterEach(() => { KEYS.forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]))); });

describe("optional env getters", () => {
  it("smtpEnv returns undefined fields when nothing is set", () => {
    expect(smtpEnv()).toEqual({ host: undefined, port: undefined, user: undefined, pass: undefined, from: undefined });
  });
  it("cloudinaryEnv returns undefined fields when nothing is set", () => {
    expect(cloudinaryEnv()).toEqual({ cloudName: undefined, apiKey: undefined, apiSecret: undefined });
  });
  it("treats blank values (copied from .env.example) as unset", () => {
    process.env.SMTP_HOST = "  "; process.env.CLOUDINARY_API_KEY = "";
    expect(smtpEnv().host).toBeUndefined();
    expect(cloudinaryEnv().apiKey).toBeUndefined();
  });
  it("returns configured values and parses the port", () => {
    process.env.SMTP_HOST = "smtp.example.com"; process.env.SMTP_PORT = "587"; process.env.MAIL_FROM = "Dev+ <a@b.c>";
    process.env.CLOUDINARY_CLOUD_NAME = "demo";
    expect(smtpEnv()).toMatchObject({ host: "smtp.example.com", port: 587, from: "Dev+ <a@b.c>" });
    expect(cloudinaryEnv().cloudName).toBe("demo");
  });
  it("ignores a non-numeric port instead of throwing", () => {
    process.env.SMTP_PORT = "abc";
    expect(smtpEnv().port).toBeUndefined();
  });
});
