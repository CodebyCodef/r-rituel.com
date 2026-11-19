import { randomBytes, randomUUID } from "node:crypto";

/** URL-safe appointment id, prefixed so a stray string is recognisable. */
export function createBookingId(): string {
  return `bkg_${randomUUID().replaceAll("-", "")}`;
}

/** 32 hex characters: enough to make a manage link unguessable, short enough to paste. */
export function createCancelToken(): string {
  return randomBytes(16).toString("hex");
}
