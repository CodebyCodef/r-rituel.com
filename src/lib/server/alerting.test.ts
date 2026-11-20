import { afterEach, describe, expect, it, vi } from "vitest";
import { GoogleApiError } from "@/lib/google/types";
import { alertOnGoogleError } from "./alerting";

describe("alertOnGoogleError", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([401, 403])("emits one structured alert for HTTP %i", (status) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failure = new GoogleApiError("token expired", status);

    alertOnGoogleError("booking", failure);

    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(log.mock.calls[0]?.[0]))).toEqual({
      level: "error",
      alert: "google_auth_failure",
      context: "booking",
      status,
      message: "token expired",
    });
  });

  it("alerts on an expired refresh token reported as 400 invalid_grant", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failure = new GoogleApiError("OAuth token refresh: invalid_grant", 400, "invalid_grant");

    alertOnGoogleError("booking", failure);

    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(log.mock.calls[0]?.[0]))).toMatchObject({
      alert: "google_auth_failure",
      status: 400,
    });
  });

  it("stays silent for non-auth failures", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);

    alertOnGoogleError("booking", new GoogleApiError("server broke", 500));
    alertOnGoogleError("booking", new Error("network down"));

    expect(log).not.toHaveBeenCalled();
  });
});
