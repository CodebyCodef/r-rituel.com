import { GoogleApiError } from "./types";

/** Small, strict readers for Google's JSON. No `any`, no trusting the shape. */

export type JsonObject = Record<string, unknown>;

export function asObject(value: unknown): JsonObject | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

export function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

export function parseJson(text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** Read the response body, and turn a non-2xx into a `GoogleApiError`. */
export async function readResponse(response: Response, context: string): Promise<unknown> {
  const text = await response.text();
  const body = parseJson(text);
  if (!response.ok) {
    const error = asObject(asObject(body)?.error);
    const message = asString(error?.message) ?? response.statusText;
    throw new GoogleApiError(`${context}: ${message}`, response.status);
  }
  return body;
}

export function authHeaders(accessToken: string): Record<string, string> {
  return {
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json",
  };
}

/** Index of a 1-based spreadsheet column: 0 → "A", 26 → "AA". */
export function columnLetter(index: number): string {
  let remaining = index;
  let letters = "";
  do {
    letters = String.fromCharCode(65 + (remaining % 26)) + letters;
    remaining = Math.floor(remaining / 26) - 1;
  } while (remaining >= 0);
  return letters;
}
