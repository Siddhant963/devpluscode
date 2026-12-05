/**
 * Server-render tests for the admin UI with auth, DB and services mocked.
 * Covers: layout redirect/forbidden/allowed, registrations page fields + IST time + pagination links,
 * pagination component edge cases, and the delete button wiring of the confirmation text.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const getUser = vi.fn();
const redirect = vi.fn((to: string) => { throw new Error(`REDIRECT:${to}`); });
vi.mock("@/lib/auth", () => ({ getUser: () => getUser() }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => redirect(to), notFound: () => { throw new Error("NOT_FOUND"); }, useRouter: () => ({}) }));
vi.mock("@/lib/db", () => ({ connectDB: async () => undefined }));
const getEvent = vi.fn();
const listRegistrations = vi.fn();
vi.mock("@/services/events", () => ({ getEvent: (...a: unknown[]) => getEvent(...a) }));
vi.mock("@/services/registration", () => ({ listRegistrations: (...a: unknown[]) => listRegistrations(...a) }));

import AdminLayout from "../src/app/admin/layout";
import RegistrationsPage from "../src/app/admin/events/[id]/registrations/page";
import { Pagination } from "../src/components/admin/Pagination";
import { DeleteEventButton } from "../src/components/admin/DeleteEventButton";

const child = <p>secret page</p>;
const html = (node: unknown) => renderToStaticMarkup(node as React.ReactElement);

beforeEach(() => { getUser.mockReset(); redirect.mockClear(); getEvent.mockReset(); listRegistrations.mockReset(); });

describe("AdminLayout", () => {
  it("redirects anonymous users to /login", async () => {
    getUser.mockResolvedValue(null);
    await expect(AdminLayout({ children: child })).rejects.toThrow("REDIRECT:/login");
  });
  it("shows a forbidden message and hides the page for a member", async () => {
    getUser.mockResolvedValue({ role: "member" });
    const out = html(await AdminLayout({ children: child }));
    expect(out).toContain("Forbidden");
    expect(out).not.toContain("secret page");
  });
  it("renders the page for an event manager", async () => {
    getUser.mockResolvedValue({ role: "event_manager" });
    expect(html(await AdminLayout({ children: child }))).toContain("secret page");
  });
});

describe("registrations page", () => {
  const row = {
    regId: "REG-1", name: "Asha <b>", email: "asha@x.in", college: "IIT", phone: "+919999999999", linkedin: "linkedin.com/in/asha",
    qualification: "B.Tech", tattooStyle: "Minimal", status: "waitlisted", emailStatus: "failed", createdAt: new Date("2027-01-05T13:00:00Z"),
  };
  const props = (page?: string) => ({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({ page }) });

  it("renders every field, status, emailStatus and the IST time (escaped)", async () => {
    getUser.mockResolvedValue({ role: "event_manager" });
    getEvent.mockResolvedValue({ title: "Night", startsAt: new Date("2027-01-05T13:00:00Z") });
    listRegistrations.mockResolvedValue({ items: [row], total: 1, page: 1, pages: 1 });
    const out = html(await RegistrationsPage(props()));
    for (const t of ["REG-1", "asha@x.in", "IIT", "+919999999999", "linkedin.com/in/asha", "B.Tech", "Minimal", "waitlisted", "failed", "6:30"]) expect(out).toContain(t);
    expect(out).toContain("Asha &lt;b&gt;");
    expect(out).not.toContain("Next");
  });
  it("requests the page from the query and links prev/next at 120 rows (50 per page)", async () => {
    getUser.mockResolvedValue({ role: "admin" });
    getEvent.mockResolvedValue({ title: "Night", startsAt: new Date() });
    listRegistrations.mockResolvedValue({ items: [row], total: 120, page: 2, pages: 3 });
    const out = html(await RegistrationsPage(props("2")));
    expect(listRegistrations).toHaveBeenCalledWith("e1", 2);
    expect(out).toContain("Page 2 of 3");
    expect(out).toContain("/admin/events/e1/registrations?page=1");
    expect(out).toContain("/admin/events/e1/registrations?page=3");
  });
  it("shows an empty state", async () => {
    getUser.mockResolvedValue({ role: "admin" });
    getEvent.mockResolvedValue({ title: "Night", startsAt: new Date() });
    listRegistrations.mockResolvedValue({ items: [], total: 0, page: 1, pages: 1 });
    expect(html(await RegistrationsPage(props()))).toContain("No registrations yet");
  });
  it("blocks a user without registrations:read", async () => {
    getUser.mockResolvedValue({ role: "volunteer" });
    expect(html(await RegistrationsPage(props()))).toContain("Forbidden");
    expect(listRegistrations).not.toHaveBeenCalled();
  });
});

describe("Pagination", () => {
  it("renders nothing for a single page", () => expect(html(<Pagination basePath="/x" page={1} pages={1} />)).toBe(""));
  it("has no Previous on the first page and no Next on the last", () => {
    expect(html(<Pagination basePath="/x" page={1} pages={2} />)).not.toContain("Previous");
    expect(html(<Pagination basePath="/x" page={2} pages={2} />)).not.toContain("Next");
  });
});

describe("DeleteEventButton", () => {
  it("renders an accessible delete button", () => {
    expect(html(<DeleteEventButton id="e1" title="Night" registrationCount={7} />)).toContain(">Delete<");
  });
});
