#!/usr/bin/env node
/**
 * One-time OAuth helper: trades a browser consent for a refresh token.
 *
 *   node scripts/google-auth.mjs
 *
 * Prerequisites (Google Cloud Console → APIs & Services):
 *   1. Enable "Google Calendar API" and "Google Sheets API".
 *   2. OAuth client type "Web application" with the redirect URI
 *      http://127.0.0.1:4317/oauth2callback
 *   3. .env.local holds GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.
 *
 * The script prints the refresh token once. Paste it into `.env.local` as
 * GOOGLE_REFRESH_TOKEN. It is never written to disk by this script and never
 * committed: .env.local is ignored (ADR-0003).
 */
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const PORT = 4317;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/oauth2callback`;
const SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/spreadsheets",
];

/** Minimal .env.local reader: KEY=VALUE, # comments. No dependency on Next. */
function readEnvLocal(file) {
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) return {};
  const entries = {};
  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const at = line.indexOf("=");
    if (at === -1) continue;
    entries[line.slice(0, at).trim()] = line.slice(at + 1).trim().replace(/^["']|["']$/g, "");
  }
  return entries;
}

const env = { ...readEnvLocal(".env.local"), ...process.env };
const clientId = env.GOOGLE_CLIENT_ID;
const clientSecret = env.GOOGLE_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error(
    "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set in .env.local (see .env.example).",
  );
  process.exit(1);
}

const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
authUrl.search = new URLSearchParams({
  client_id: clientId,
  redirect_uri: REDIRECT_URI,
  response_type: "code",
  scope: SCOPES.join(" "),
  access_type: "offline",
  // Force a refresh token even if this client was authorised before.
  prompt: "consent",
}).toString();

async function exchange(code) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
    }).toString(),
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error_description ?? body.error ?? `HTTP ${response.status}`);
  }
  return body;
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", REDIRECT_URI);
  if (url.pathname !== "/oauth2callback") {
    response.writeHead(404).end("Not found");
    return;
  }

  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");

  if (error || !code) {
    response.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    response.end(`Authorization failed: ${error ?? "no code"}. Check the terminal.`);
    console.error(`Authorization failed: ${error ?? "no code returned"}`);
    server.close(() => process.exit(1));
    return;
  }

  try {
    const tokens = await exchange(code);
    response.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
    response.end("Done. Copy the refresh token from the terminal into .env.local.");
    console.log("\nAdd this line to .env.local:\n");
    console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token ?? "(none returned — re-run with prompt=consent)"}\n`);
    if (!tokens.refresh_token) {
      console.error(
        "Google returned no refresh token. Revoke the app's access at " +
          "https://myaccount.google.com/permissions and run this again.",
      );
    }
  } catch (cause) {
    response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    response.end("Token exchange failed. Check the terminal.");
    console.error(`Token exchange failed: ${cause instanceof Error ? cause.message : cause}`);
  } finally {
    server.close(() => process.exit(0));
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Open this URL and approve access:\n");
  console.log(authUrl.toString());
  console.log(`\nWaiting on ${REDIRECT_URI} …`);
});
