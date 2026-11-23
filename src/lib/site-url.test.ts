import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "./site-url";

describe("resolveSiteUrl", () => {
  it("keeps a full origin unchanged", () => {
    expect(resolveSiteUrl("https://rrituel.com")).toBe("https://rrituel.com");
  });

  it("adds https when the scheme is missing", () => {
    // A bare host in NEXT_PUBLIC_SITE_URL broke the Vercel build:
    // `new URL("rrituel.com")` throws ERR_INVALID_URL while collecting pages.
    expect(resolveSiteUrl("rrituel.com")).toBe("https://rrituel.com");
  });

  it("keeps a port", () => {
    expect(resolveSiteUrl("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("drops a trailing path so links do not double up", () => {
    expect(resolveSiteUrl("https://rrituel.com/randevu")).toBe("https://rrituel.com");
  });

  it("falls back when unset or blank", () => {
    expect(resolveSiteUrl(undefined)).toBe("http://localhost:3000");
    expect(resolveSiteUrl("   ")).toBe("http://localhost:3000");
  });

  it("falls back when the value is not a URL", () => {
    expect(resolveSiteUrl("not a url ::")).toBe("http://localhost:3000");
  });
});
