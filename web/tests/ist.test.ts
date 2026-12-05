/**
 * Unit tests for src/lib/ist.ts.
 * Covers: IST -> UTC -> IST round trip, fixed formatting, independence from process TZ, invalid input errors.
 */
import { describe, it, expect, afterEach } from "vitest";
import { istInputToUtc, utcToIstInput, formatIst } from "../src/lib/ist";

const originalTz = process.env.TZ;
afterEach(() => { if (originalTz === undefined) delete process.env.TZ; else process.env.TZ = originalTz; });

describe("istInputToUtc / utcToIstInput", () => {
  it("converts IST to the correct UTC instant", () => {
    expect(istInputToUtc("2027-01-05T18:30").toISOString()).toBe("2027-01-05T13:00:00.000Z");
  });
  it("round-trips IST -> UTC -> IST", () => {
    for (const s of ["2027-01-05T18:30", "2026-12-31T23:59", "2028-02-29T00:00", "2027-03-01T03:15"]) {
      expect(utcToIstInput(istInputToUtc(s))).toBe(s);
    }
  });
  it("crosses the date boundary when converting", () => {
    expect(istInputToUtc("2027-01-01T02:00").toISOString()).toBe("2026-12-31T20:30:00.000Z");
  });
  it("accepts seconds", () => {
    expect(istInputToUtc("2027-01-05T18:30:15").toISOString()).toBe("2027-01-05T13:00:15.000Z");
  });
  it.each(["", "garbage", "2027-01-05", "2027-01-05 18:30", "2027-13-01T10:00", "2027-02-30T10:00", "2027-01-05T24:00", "2027-01-05T10:60"])(
    "throws a clear RangeError for %j", (bad) => {
      expect(() => istInputToUtc(bad)).toThrow(RangeError);
    });
  it("throws for an invalid Date", () => {
    expect(() => utcToIstInput(new Date(NaN))).toThrow(RangeError);
    expect(() => formatIst(new Date(NaN))).toThrow(RangeError);
  });
});

describe("formatIst", () => {
  const instant = new Date("2027-01-05T13:00:00.000Z");
  it("formats in IST", () => {
    expect(formatIst(instant, { dateStyle: undefined, timeStyle: undefined, hour: "2-digit", minute: "2-digit", hour12: false })).toBe("18:30");
  });
  it("is identical regardless of process TZ", () => {
    const results = ["UTC", "America/Los_Angeles", "Asia/Tokyo"].map((tz) => {
      process.env.TZ = tz;
      return [formatIst(instant), utcToIstInput(instant), istInputToUtc("2027-01-05T18:30").toISOString()];
    });
    expect(new Set(results.map((r) => r.join("|"))).size).toBe(1);
  });
});
