import { businessConfig } from "@/config/booking";
import { failureResponse, messageOf, notConfiguredResponse, resultResponse } from "@/lib/api";
import { getAvailability } from "@/lib/booking";
import { createBookingDeps, isGoogleConfigured } from "@/lib/server/deps";
import { calendarDateInZone } from "@/lib/slots";

export const dynamic = "force-dynamic";

/**
 * GET /api/availability?service=intro-30&from=2026-11-21&days=21
 *
 * Availability is never cached: it is a live freebusy read, and a stale answer
 * is a double booking.
 */
export async function GET(request: Request): Promise<Response> {
  if (!isGoogleConfigured()) {
    return notConfiguredResponse(
      "Google erişimi yapılandırılmadı. .env.local içindeki GOOGLE_* değerlerini doldurun.",
    );
  }

  const params = new URL(request.url).searchParams;
  const requestedDays = Number(params.get("days") ?? "21");

  try {
    const result = await getAvailability(createBookingDeps(), {
      serviceId: params.get("service") ?? businessConfig.services[0]?.id ?? "",
      from: params.get("from") ?? calendarDateInZone(new Date(), businessConfig.timezone),
      days: Number.isFinite(requestedDays) ? requestedDays : 21,
    });
    return resultResponse(result);
  } catch (error) {
    return failureResponse({ code: "upstream_error", message: messageOf(error) });
  }
}
