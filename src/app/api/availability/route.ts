import { businessConfig } from "@/config/booking";
import { failureResponse, messageOf, notConfiguredResponse } from "@/lib/api";
import { getAvailability } from "@/lib/booking";
import { bookingMode, resolveBookingDeps } from "@/lib/server/resolve";
import { calendarDateInZone } from "@/lib/slots";

export const dynamic = "force-dynamic";

/**
 * GET /api/availability?service=intro-30&from=2026-11-21&days=21
 *
 * Availability is never cached: it is a live freebusy read, and a stale answer
 * is a double booking.
 *
 * The payload carries `demo`. When it is true the calendar was answered from the
 * in-memory demo (Google is not configured), so the UI must label the slots as an
 * example instead of promising an appointment.
 */
export async function GET(request: Request): Promise<Response> {
  const mode = bookingMode();
  if (mode === "unconfigured") {
    return notConfiguredResponse(
      "Google erişimi yapılandırılmadı. .env.local içindeki GOOGLE_* değerlerini doldurun.",
    );
  }

  const params = new URL(request.url).searchParams;
  const requestedDays = Number(params.get("days") ?? "21");

  try {
    const result = await getAvailability(resolveBookingDeps(), {
      serviceId: params.get("service") ?? businessConfig.services[0]?.id ?? "",
      from: params.get("from") ?? calendarDateInZone(new Date(), businessConfig.timezone),
      days: Number.isFinite(requestedDays) ? requestedDays : 21,
    });

    if (!result.ok) return failureResponse(result.error);
    return Response.json({ ...result.value, demo: mode === "demo" });
  } catch (error) {
    return failureResponse({ code: "upstream_error", message: messageOf(error) });
  }
}
