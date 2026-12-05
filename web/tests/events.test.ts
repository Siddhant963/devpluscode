/**
 * Integration tests for services/events.ts against an in-memory MongoDB with a fake ImageStore:
 * create/update/delete, poster ownership, delete ordering and failure tolerance, and the public queries.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from "vitest";
import { Event } from "../src/models/Event";
import { Registration } from "../src/models/Registration";
import { createEvent, updateEvent, deleteEvent, getEvent, listAdmin, listUpcoming, listCompleted } from "../src/services/events";
import type { ImageStore } from "../src/services/ports";
import { startTestDb, stopTestDb } from "./helpers/db";

const poster = (id: string) => ({
  posterUrl: `https://res.cloudinary.com/democloud/image/upload/v1/devpluscode/events/${id}.jpg`,
  posterPublicId: `devpluscode/events/${id}`,
});
const base = (title: string, extra: Record<string, unknown> = {}) => ({
  title, description: "d".repeat(20), startsAtIst: "2030-01-05T18:30", venue: "Hall", ...poster(title.replace(/\W/g, "")), ...extra,
});
const fakeStore = (fail = false) => {
  const destroyed: string[] = [];
  const store: ImageStore = { destroy: async (id) => { if (fail) throw new Error("boom"); destroyed.push(id); } };
  return { store, destroyed };
};
const seed = (slug: string, extra: Record<string, unknown> = {}) =>
  Event.create({ title: slug, slug, description: "d".repeat(20), category: "technology", startsAt: new Date(Date.now() + 86_400_000), status: "published", ...extra });

beforeAll(startTestDb, 120_000);
afterAll(stopTestDb);
beforeEach(async () => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "democloud");
  await Promise.all([Event.deleteMany({}), Registration.deleteMany({})]);
});
afterEach(() => vi.unstubAllEnvs());

describe("createEvent", () => {
  it("defaults to published, derives a unique slug and stores the poster", async () => {
    const a = await createEvent(base("Intro Night"));
    const b = await createEvent(base("Intro Night"));
    expect(a.status).toBe("published");
    expect(a.slug).toBe("intro-night");
    expect(b.slug).toBe("intro-night-2");
    expect(a.coverImage).toBe(a.posterUrl);
  });
  it("rejects a poster on a foreign host, cloud or folder", async () => {
    for (const posterUrl of [
      "https://evil.example/devpluscode/events/x.jpg",
      "https://res.cloudinary.com/othercloud/image/upload/devpluscode/events/x.jpg",
      "https://res.cloudinary.com/democloud/image/upload/other/x.jpg",
    ]) {
      await expect(createEvent(base("Bad", { posterUrl, posterPublicId: "devpluscode/events/x" }))).rejects.toMatchObject({ status: 400 });
    }
  });
  it("rejects a public id that does not match the URL", async () => {
    await expect(createEvent(base("Mismatch", { posterPublicId: "devpluscode/events/other" }))).rejects.toMatchObject({ status: 400 });
  });
  it("rejects a poster URL without its public id", async () => {
    await expect(createEvent(base("NoId", { posterPublicId: undefined }))).rejects.toMatchObject({ status: 400 });
  });
  it("rejects publishing without a poster but allows a draft without one", async () => {
    const noPoster = { posterUrl: undefined, posterPublicId: undefined };
    await expect(createEvent(base("Nope", noPoster))).rejects.toThrow();
    expect((await createEvent(base("Draft", { ...noPoster, published: false }))).status).toBe("draft");
  });
});

describe("updateEvent", () => {
  it("updates fields, keeps the slug and unpublishes", async () => {
    const ev = await createEvent(base("Original"));
    const { store } = fakeStore();
    const up = await updateEvent(String(ev._id), { title: "Renamed", published: false }, store);
    expect(up.title).toBe("Renamed");
    expect(up.slug).toBe("original");
    expect(up.status).toBe("draft");
  });
  it("destroys the old poster after a replacement, and nothing when the poster is unchanged", async () => {
    const ev = await createEvent(base("Poster"));
    const { store, destroyed } = fakeStore();
    await updateEvent(String(ev._id), { description: "e".repeat(20) }, store);
    expect(destroyed).toEqual([]);
    await updateEvent(String(ev._id), poster("fresh"), store);
    expect(destroyed).toEqual(["devpluscode/events/Poster"]);
  });
  it("keeps the old poster when another event still uses it", async () => {
    const a = await createEvent(base("Shared"));
    await createEvent(base("Other", poster("Shared")));
    const { store, destroyed } = fakeStore();
    await updateEvent(String(a._id), poster("fresh"), store);
    expect(destroyed).toEqual([]);
  });
  it("still succeeds when destroying the old poster fails", async () => {
    const ev = await createEvent(base("Fail"));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const up = await updateEvent(String(ev._id), poster("fresh"), fakeStore(true).store);
    expect(up.posterPublicId).toBe("devpluscode/events/fresh");
    expect(err).toHaveBeenCalled();
    err.mockRestore();
  });
  it("404s for unknown or malformed ids and rejects a foreign poster", async () => {
    const { store } = fakeStore();
    await expect(updateEvent("nope", {}, store)).rejects.toMatchObject({ status: 404 });
    const ev = await createEvent(base("Own"));
    await expect(updateEvent(String(ev._id), { posterUrl: "https://evil.example/a.jpg", posterPublicId: "a" }, store))
      .rejects.toMatchObject({ status: 400 });
  });
});

describe("deleteEvent / getEvent / listAdmin", () => {
  const reg = (event: unknown, n: number) =>
    Registration.create({ event, email: `u${n}@x.io`, name: "U", regId: `R${n}-${Math.random()}` });
  it("removes registrations, the event and the poster, and reports the count", async () => {
    const ev = await createEvent(base("Gone"));
    await Promise.all([reg(ev._id, 1), reg(ev._id, 2)]);
    expect((await getEvent(String(ev._id))).registrationCount).toBe(2);
    const { store, destroyed } = fakeStore();
    expect(await deleteEvent(String(ev._id), store)).toEqual({ deletedRegistrations: 2 });
    expect(await Event.countDocuments()).toBe(0);
    expect(await Registration.countDocuments()).toBe(0);
    expect(destroyed).toEqual(["devpluscode/events/Gone"]);
  });
  it("logs and ignores an ImageStore failure", async () => {
    const ev = await createEvent(base("Resilient"));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(deleteEvent(String(ev._id), fakeStore(true).store)).resolves.toEqual({ deletedRegistrations: 0 });
    expect(await Event.countDocuments()).toBe(0);
    expect(err).toHaveBeenCalledWith("poster delete failed", expect.objectContaining({ publicId: "devpluscode/events/Resilient" }));
    err.mockRestore();
  });
  it("404s for a missing event", async () => {
    await expect(deleteEvent("507f1f77bcf86cd799439011", fakeStore().store)).rejects.toMatchObject({ status: 404 });
    await expect(getEvent("bad")).rejects.toMatchObject({ status: 404 });
  });
  it("lists events of any status with counts, paginated", async () => {
    const draft = await createEvent(base("Drafty", { published: false }));
    await reg(draft._id, 9);
    await seed("p1");
    const res = await listAdmin(1);
    expect(res.total).toBe(2);
    expect(res.items.find((i) => i.slug === "drafty")?.registrationCount).toBe(1);
    expect((await listAdmin(99)).items).toEqual([]);
  });
});

describe("public queries", () => {
  it("listUpcoming excludes past and unpublished items and orders soonest first", async () => {
    const day = 86_400_000;
    await seed("later", { startsAt: new Date(Date.now() + 5 * day) });
    await seed("soon", { startsAt: new Date(Date.now() + day) });
    await seed("past", { startsAt: new Date(Date.now() - day) });
    await seed("hidden", { status: "draft" });
    expect((await listUpcoming()).map((e) => e.slug)).toEqual(["soon", "later"]);
  });
  it("listUpcoming caps at 50", async () => {
    await Event.insertMany(Array.from({ length: 55 }, (_, i) => ({
      title: `e${i}`, slug: `e${i}`, description: "d".repeat(20), category: "technology", status: "published",
      startsAt: new Date(Date.now() + (i + 1) * 3_600_000),
    })));
    const items = await listUpcoming();
    expect(items).toHaveLength(50);
    expect(items[0].slug).toBe("e0");
  });
  it("listCompleted returns only past published items, most recent first", async () => {
    const day = 86_400_000;
    await seed("old", { startsAt: new Date(Date.now() - 5 * day) });
    await seed("recent", { startsAt: new Date(Date.now() - day) });
    await seed("old-draft", { startsAt: new Date(Date.now() - day), status: "draft" });
    await seed("future");
    const res = await listCompleted();
    expect(res.items.map((e) => e.slug)).toEqual(["recent", "old"]);
    expect(res.total).toBe(2);
  });
});
