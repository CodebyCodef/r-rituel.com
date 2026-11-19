import {
  failureResponse,
  messageOf,
  notConfiguredResponse,
  readJsonObject,
  text,
} from "@/lib/api";
import { createBooking } from "@/lib/booking";
import { createBookingDeps, isGoogleConfigured } from "@/lib/server/deps";

export const dynamic = "force-dynamic";

/**
 * POST /api/bookings
 *
 * Body: { serviceId, startsAt, name, email, phone?, topic? }
 * Header: Idempotency-Key — a retried request returns the first booking instead
 * of creating a second event and a second invitation.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isGoogleConfigured()) {
    return notConfiguredResponse(
      "Google erişimi yapılandırılmadı. .env.local içindeki GOOGLE_* değerlerini doldurun.",
    );
  }

  const body = await readJsonObject(request);
  if (!body) {
    return Response.json({ error: { code: "invalid_input", fields: {} } }, { status: 400 });
  }

  try {
    const result = await createBooking(createBookingDeps(), {
      serviceId: text(body.serviceId),
      startsAt: text(body.startsAt),
      name: text(body.name),
      email: text(body.email),
      phone: text(body.phone),
      topic: text(body.topic),
      idempotencyKey: request.headers.get("idempotency-key")?.trim() || undefined,
    });

    if (!result.ok) return failureResponse(result.error);
    return Response.json(result.value, { status: result.value.created ? 201 : 200 });
  } catch (error) {
    return failureResponse({ code: "upstream_error", message: messageOf(error) });
  }
}
