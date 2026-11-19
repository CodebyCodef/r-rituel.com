import type { BookingFailure, Result } from "./booking";

/**
 * One place that decides what a domain failure means over HTTP, so a slot that
 * was taken at the last second cannot accidentally answer 500.
 */

const STATUS_BY_CODE: Record<BookingFailure["code"], number> = {
  invalid_input: 400,
  unknown_service: 404,
  slot_not_available: 409,
  slot_in_past: 409,
  not_found: 404,
  unauthorised: 403,
  already_cancelled: 409,
  upstream_error: 502,
};

export type NotConfiguredError = { code: "not_configured"; message: string };

export function failureResponse(error: BookingFailure): Response {
  return Response.json({ error }, { status: STATUS_BY_CODE[error.code] });
}

export function resultResponse<T>(result: Result<T>, status = 200): Response {
  return result.ok ? Response.json(result.value, { status }) : failureResponse(result.error);
}

export function notConfiguredResponse(message: string): Response {
  return Response.json(
    { error: { code: "not_configured", message } satisfies NotConfiguredError },
    { status: 503 },
  );
}

export function methodNotAllowed(allow: string): Response {
  return Response.json(
    { error: { code: "method_not_allowed", message: `Use ${allow}.` } },
    { status: 405, headers: { allow } },
  );
}

/** A JSON object body, or null for anything else (bad JSON, an array, empty). */
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  const body: unknown = await request.json().catch(() => null);
  return typeof body === "object" && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : null;
}

/** Read a string field from an untrusted JSON body. */
export function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Turn any thrown value into the sentence an operator or customer will read. */
export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
