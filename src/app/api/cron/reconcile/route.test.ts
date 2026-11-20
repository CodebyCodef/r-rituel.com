import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GoogleApiError } from "@/lib/google/types";

const mocks = vi.hoisted(() => ({
  bookingMode: vi.fn(),
  resolveBookingDeps: vi.fn(),
  reconcile: vi.fn(),
  alertOnGoogleError: vi.fn(),
}));

vi.mock("@/lib/server/resolve", () => ({
  bookingMode: mocks.bookingMode,
  resolveBookingDeps: mocks.resolveBookingDeps,
}));

vi.mock("@/lib/reconcile", () => ({
  RECONCILE_LOOKBACK_HOURS: 24,
  reconcile: mocks.reconcile,
}));

vi.mock("@/lib/server/alerting", () => ({
  alertOnGoogleError: mocks.alertOnGoogleError,
}));

import { GET } from "./route";

function cronRequest(authorization?: string): Request {
  return new Request("http://localhost/api/cron/reconcile", {
    headers: authorization ? { authorization } : {},
  });
}

describe("GET /api/cron/reconcile", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("CRON_SECRET", "");
    mocks.bookingMode.mockReturnValue("demo");
    mocks.resolveBookingDeps.mockReturnValue({});
    mocks.reconcile.mockResolvedValue({ scanned: 0, cancelled: 0, moved: 0, errors: 0 });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("answers 503 when production has no CRON_SECRET", async () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = await GET(cronRequest());

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: "not_configured" } });
    expect(mocks.reconcile).not.toHaveBeenCalled();
  });

  it("answers 401 when the bearer token is wrong", async () => {
    vi.stubEnv("CRON_SECRET", "top-secret");

    const response = await GET(cronRequest("Bearer wrong"));

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: "unauthorised" } });
    expect(mocks.reconcile).not.toHaveBeenCalled();
  });

  it("skips reconciliation in demo mode", async () => {
    const response = await GET(cronRequest());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ skipped: true, reason: "demo", demo: true });
    expect(mocks.reconcile).not.toHaveBeenCalled();
  });

  it("alerts and answers 502 when Google rejects the credentials", async () => {
    mocks.bookingMode.mockReturnValue("google");
    const failure = new GoogleApiError("token expired", 401);
    mocks.reconcile.mockRejectedValue(failure);

    const response = await GET(cronRequest());

    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: { code: "upstream_error" } });
    expect(mocks.alertOnGoogleError).toHaveBeenCalledExactlyOnceWith("cron.reconcile", failure);
  });

  it("returns the reconciliation counters in google mode", async () => {
    mocks.bookingMode.mockReturnValue("google");
    mocks.reconcile.mockResolvedValue({ scanned: 2, cancelled: 1, moved: 0, errors: 0 });

    const response = await GET(cronRequest());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      scanned: 2,
      cancelled: 1,
      moved: 0,
      errors: 0,
      demo: false,
    });
  });
});
