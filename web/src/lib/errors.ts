/**
 * HttpError: an error carrying an HTTP status for the API layer.
 * Scope: Kept dependency-free so domain code can throw it.
 */
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
