import { GoogleApiError } from "@/lib/google/types";

/**
 * A dead refresh token cannot be fixed by a retry: a human must re-auth.
 * Vercel forwards `console.error` into the log drain, so one structured line
 * is enough for an operator alert. The customer still sees a normal failure.
 */
export function alertOnGoogleError(context: string, error: unknown): void {
  if (!(error instanceof GoogleApiError) || !error.isAuthFailure) return;

  console.error(
    JSON.stringify({
      level: "error",
      alert: "google_auth_failure",
      context,
      status: error.status,
      message: error.message,
    }),
  );
}
