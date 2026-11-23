import { failureResponse, notConfiguredResponse } from "@/lib/api";
import { RECONCILE_LOOKBACK_HOURS, reconcile } from "@/lib/reconcile";
import { alertOnGoogleError } from "@/lib/server/alerting";
import { isAuthorizedCronRequest } from "@/lib/server/cron-auth";
import { bookingMode, resolveBookingDeps } from "@/lib/server/resolve";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/reconcile — scheduled once a day by vercel.json (Hobby plan).
 *
 * Calendar is the authority for time; this job only writes status to the Sheet.
 * The demo's in-memory store is deliberately skipped: it has no Calendar to
 * compare against, and a "cancelled" demo row would be a lie.
 */
export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  const nodeEnv = process.env.NODE_ENV;

  // Report a missing secret first: 503 tells an operator what to fix, whereas
  // 401 would only say the credentials were wrong.
  if (nodeEnv === "production" && !secret?.trim()) {
    return notConfiguredResponse("CRON_SECRET is not configured.");
  }
  if (!isAuthorizedCronRequest(request, secret, nodeEnv)) {
    return Response.json(
      { error: { code: "unauthorised", message: "Invalid cron credentials." } },
      { status: 401 },
    );
  }

  const mode = bookingMode();
  if (mode !== "google") {
    return Response.json({ skipped: true, reason: mode, demo: mode === "demo" });
  }

  try {
    const result = await reconcile({
      ...resolveBookingDeps(),
      now: () => new Date(),
      lookbackHours: RECONCILE_LOOKBACK_HOURS,
    });
    return Response.json({ ...result, demo: false });
  } catch (error) {
    alertOnGoogleError("cron.reconcile", error);
    return failureResponse({
      code: "upstream_error",
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
