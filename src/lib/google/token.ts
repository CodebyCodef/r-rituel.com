import { asObject, asString, readResponse } from "./http";
import { GoogleApiError } from "./types";

const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";

export type TokenProviderDeps = {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  fetch: typeof fetch;
  now?: () => number;
  endpoint?: string;
};

/**
 * Exchange the stored refresh token for an access token, and reuse it until it
 * is nearly expired.
 *
 * This is the only place that knows the OAuth dance. When Google rejects the
 * refresh token (revoked, password change, 7-day testing expiry) it throws a
 * `GoogleApiError` with `isAuthFailure`, which the routes turn into an operator
 * alert rather than a customer-facing success.
 */
export function createAccessTokenProvider(deps: TokenProviderDeps): () => Promise<string> {
  const now = deps.now ?? Date.now;
  const endpoint = deps.endpoint ?? TOKEN_ENDPOINT;
  let cached: { token: string; expiresAt: number } | null = null;

  return async function getAccessToken(): Promise<string> {
    const current = now();
    if (cached && cached.expiresAt > current) return cached.token;

    const response = await deps.fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: deps.clientId,
        client_secret: deps.clientSecret,
        refresh_token: deps.refreshToken,
        grant_type: "refresh_token",
      }).toString(),
    });

    const body = asObject(await readResponse(response, "OAuth token refresh"));
    const token = asString(body?.access_token);
    if (!token) throw new GoogleApiError("OAuth token refresh returned no access_token", 502);

    const expiresInSeconds = Number(body?.expires_in ?? 3600);
    // Refresh a minute early; never cache for less than 30s.
    const lifetime = Math.max(expiresInSeconds - 60, 30) * 1000;
    cached = { token, expiresAt: current + lifetime };
    return token;
  };
}
