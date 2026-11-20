import { describe, expect, it } from "vitest";
import { createAccessTokenProvider } from "./token";
import { GoogleApiError } from "./types";

const base = {
  clientId: "client",
  clientSecret: "secret",
  refreshToken: "refresh",
  endpoint: "https://oauth.test/token",
};

function tokenFetch(token: string, expiresIn = 3600) {
  const bodies: string[] = [];
  const fetchImpl = (async (_url: RequestInfo | URL, init?: RequestInit) => {
    bodies.push(String(init?.body));
    return new Response(JSON.stringify({ access_token: token, expires_in: expiresIn }), {
      status: 200,
    });
  }) as typeof fetch;
  return { bodies, fetchImpl };
}

describe("createAccessTokenProvider", () => {
  it("posts a refresh_token grant and returns the access token", async () => {
    const { bodies, fetchImpl } = tokenFetch("access-1");
    let clock = 0;
    const getAccessToken = createAccessTokenProvider({ ...base, fetch: fetchImpl, now: () => clock });

    await expect(getAccessToken()).resolves.toBe("access-1");
    const params = new URLSearchParams(bodies[0]);
    expect(params.get("grant_type")).toBe("refresh_token");
    expect(params.get("refresh_token")).toBe("refresh");
    expect(params.get("client_id")).toBe("client");
  });

  it("reuses the token until it is nearly expired", async () => {
    const { bodies, fetchImpl } = tokenFetch("access-1", 3600);
    let clock = 0;
    const getAccessToken = createAccessTokenProvider({ ...base, fetch: fetchImpl, now: () => clock });

    await getAccessToken();
    clock = 3_000_000; // still inside the hour
    await getAccessToken();
    expect(bodies).toHaveLength(1);

    clock = 3_600_000; // expiry reached
    await getAccessToken();
    expect(bodies).toHaveLength(2);
  });

  it("surfaces a revoked refresh token as an auth failure", async () => {
    const fetchImpl = (async () =>
      new Response(
        JSON.stringify({
          error: "invalid_grant",
          error_description: "Token has been expired or revoked.",
        }),
        { status: 400 },
      )) as typeof fetch;
    const getAccessToken = createAccessTokenProvider({ ...base, fetch: fetchImpl });

    const failure = await getAccessToken().catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(GoogleApiError);
    expect((failure as GoogleApiError).isAuthFailure).toBe(true);
    expect((failure as GoogleApiError).reason).toBe("invalid_grant");
  });
});
