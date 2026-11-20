import { describe, expect, it } from "vitest";
import { isAuthorizedCronRequest } from "./cron-auth";

function cronRequest(authorization?: string): Request {
  return new Request("http://localhost/api/cron/reconcile", {
    headers: authorization ? { authorization } : {},
  });
}

describe("isAuthorizedCronRequest", () => {
  it("allows an unauthenticated call in development", () => {
    expect(isAuthorizedCronRequest(cronRequest(), undefined, "development")).toBe(true);
  });

  it("fails closed in production when no secret is configured", () => {
    expect(isAuthorizedCronRequest(cronRequest(), undefined, "production")).toBe(false);
  });

  it("accepts the exact bearer secret", () => {
    expect(
      isAuthorizedCronRequest(cronRequest("Bearer top-secret"), "top-secret", "production"),
    ).toBe(true);
  });

  it("refuses a wrong bearer token", () => {
    expect(
      isAuthorizedCronRequest(cronRequest("Bearer wrong"), "top-secret", "production"),
    ).toBe(false);
  });

  it("refuses a request with no authorization header", () => {
    expect(isAuthorizedCronRequest(cronRequest(), "top-secret", "production")).toBe(false);
  });

  it("refuses a token with a different length without throwing", () => {
    expect(isAuthorizedCronRequest(cronRequest("Bearer x"), "top-secret", "production")).toBe(false);
  });
});
