import { timingSafeEqual } from "node:crypto";

/**
 * Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. With no secret in
 * development the route stays open for local smoke tests; in production it
 * fails closed. Comparison is constant-time for equal-length inputs.
 */
export function isAuthorizedCronRequest(
  request: Request,
  secret: string | undefined,
  nodeEnv: string | undefined,
): boolean {
  const configured = secret?.trim();
  if (!configured) return nodeEnv !== "production";

  const header = request.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!header.startsWith(prefix)) return false;

  const provided = Buffer.from(header.slice(prefix.length));
  const expected = Buffer.from(configured);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}
