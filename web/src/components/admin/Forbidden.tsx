/**
 * Message shown when a signed-in user lacks the permission for an admin page.
 * Presentation only; the API still enforces permissions on its own.
 */

/** Renders a 403-style notice. */
export function Forbidden() {
  return (
    <div role="alert" className="card mx-auto mt-16 max-w-md p-6 text-center">
      <h1 className="text-xl font-bold">Forbidden</h1>
      <p className="mt-2 text-sm text-muted">Your account does not have permission to view this page.</p>
    </div>
  );
}
