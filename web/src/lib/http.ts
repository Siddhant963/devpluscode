/**
 * Route handler wrapper and JSON helper: maps HttpError/ZodError to responses, hides internals on 500.
 * Scope: Contains no business logic.
 */
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { HttpError } from "./errors";

/**
 * Wraps a route handler so thrown errors become JSON responses: HttpError -> its status, ZodError -> 400 with
 * per-field issues, anything else -> logged and returned as a generic 500 (internals are never leaked).
 * @param fn the async handler; @returns a handler with the same arguments that never throws.
 */
export function handle<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A) => {
    try { return await fn(...a); }
    catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ error: "Invalid input", issues: e.issues.map(i => ({ path: i.path.join("."), message: i.message })) }, { status: 400 });
      console.error(e);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}
/** Builds a JSON Response with the given body and status (default 200). */
export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

/**
 * Guards mutating routes: a body that is not declared as JSON is refused. Browsers cannot send
 * `application/json` cross-site without a CORS preflight, which is the CSRF defence behind the SameSite=Lax cookie.
 * @throws HttpError 415 when the Content-Type is not `application/json`.
 */
export function requireJson(req: Request): void {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "Content-Type must be application/json");
  }
}
