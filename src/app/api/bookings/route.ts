import { failureResponse, messageOf, notConfiguredResponse, readJsonObject, text } from "@/lib/api";
import { createBooking } from "@/lib/booking";
import { bookingMode, resolveBookingDeps } from "@/lib/server/resolve";

export const dynamic = "force-dynamic";

/**
 * POST /api/bookings
 *
 * Body: { serviceId, startsAt, name, email, phone?, topic? }
 * Header: Idempotency-Key — a retried request returns the first booking instead
 * of creating a second event and a second invitation.
 *
 * The response carries `demo` for the same reason availability does: in demo mode
 * the appointment exists only in memory, and the confirmation must say so.
 */
export async function POST(request: Request): Promise<Response> {
  const mode = bookingMode();
  if (mode === "unconfigured") {
    return notConfiguredResponse(
      "Google erişimi yapılandırılmadı. .env.local içindeki GOOGLE_* değerlerini doldurun.",
    );
  }

  const body = await readJsonObject(request);
  if (!body) {
    return Response.json({ error: { code: "invalid_input", fields: {} } }, { status: 400 });
  }

  try {
    const result = await createBooking(resolveBookingDeps(), {
      serviceId: text(body.serviceId),
      startsAt: text(body.startsAt),
      name: text(body.name),
      email: text(body.email),
      phone: text(body.phone),
      topic: text(body.topic),
      idempotencyKey: request.headers.get("idempotency-key")?.trim() || undefined,
    });

    if (!result.ok) return failureResponse(result.error);
    return Response.json(
      { ...result.value, demo: mode === "demo" },
      { status: result.value.created ? 201 : 200 },
    );
  } catch (error) {
    return failureResponse({ code: "upstream_error", message: messageOf(error) });
  }
}
