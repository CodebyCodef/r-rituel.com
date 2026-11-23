const FALLBACK_SITE_URL = "http://localhost:3000";

/**
 * Absolute origin for metadata and for links handed to Google.
 *
 * `NEXT_PUBLIC_SITE_URL` is typed by a human in a hosting dashboard, so it can
 * arrive without a scheme: `rrituel.com`. `new URL("rrituel.com")` throws
 * `ERR_INVALID_URL`, and because the layout builds `metadataBase` at module
 * scope, that turned a one-character typo into a failed deployment. Accept a
 * bare host, drop any path, and never throw.
 */
export function resolveSiteUrl(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return FALLBACK_SITE_URL;

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;

  try {
    return new URL(withScheme).origin;
  } catch {
    return FALLBACK_SITE_URL;
  }
}
