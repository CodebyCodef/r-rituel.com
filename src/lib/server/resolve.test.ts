import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/availability/route";
import { POST } from "@/app/api/bookings/route";
import { businessConfig } from "@/config/booking";
import { calendarDateInZone } from "@/lib/slots";
import { bookingMode } from "./resolve";

const GOOGLE_KEYS = [
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REFRESH_TOKEN",
  "GOOGLE_SHEET_ID",
] as const;

function withoutGoogle() {
  for (const key of GOOGLE_KEYS) vi.stubEnv(key, "");
}

const from = calendarDateInZone(new Date(), businessConfig.timezone);
const availabilityUrl = `http://localhost/api/availability?service=intro-30&from=${from}&days=7`;

afterEach(() => vi.unstubAllEnvs());

describe("booking mode", () => {
  it("does not invent a backend in production without credentials", () => {
    withoutGoogle();
    vi.stubEnv("BOOKING_DEMO", "0");
    vi.stubEnv("NODE_ENV", "production");

    expect(bookingMode()).toBe("unconfigured");
  });

  it("answers 503 instead of a fake calendar when demo is off", async () => {
    withoutGoogle();
    vi.stubEnv("BOOKING_DEMO", "0");

    const response = await GET(new Request(availabilityUrl));
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("not_configured");
  });

  it("labels demo availability and keeps a booking idempotent", async () => {
    withoutGoogle();
    vi.stubEnv("BOOKING_DEMO", "1");

    const available = await GET(new Request(availabilityUrl));
    expect(available.status).toBe(200);

    const body = (await available.json()) as {
      demo: boolean;
      days: Array<{ slots: Array<{ start: string }> }>;
    };
    expect(body.demo).toBe(true);

    const slot = body.days[0]?.slots[0];
    expect(slot).toBeDefined();
    if (!slot) return;

    const payload = JSON.stringify({
      serviceId: "intro-30",
      startsAt: slot.start,
      name: "Test Kullanici",
      email: "test@example.com",
      topic: "Odaklanma ve uyku düzeni üzerine çalışmak istiyorum.",
    });
    const request = () =>
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": "test-demo-key" },
        body: payload,
      });

    const first = await POST(request());
    expect(first.status).toBe(201);
    expect((await first.json()).demo).toBe(true);

    const retry = await POST(request());
    expect(retry.status).toBe(200);
    expect((await retry.json()).created).toBe(false);
  });
});
