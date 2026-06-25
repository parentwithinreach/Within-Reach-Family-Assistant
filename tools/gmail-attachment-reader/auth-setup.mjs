#!/usr/bin/env node
/**
 * auth-setup.mjs — one-time OAuth2 authorization for gmail-attachment-reader
 *
 * Run once per Google account:
 *   node auth-setup.mjs
 *
 * Prerequisites:
 *   1. Create OAuth2 credentials in Google Cloud Console (see README.md)
 *   2. Place the downloaded credentials.json in this directory
 *
 * What it does:
 *   - Opens your browser to Google's OAuth consent screen
 *   - Starts a local HTTP server on port 3000 to receive the callback
 *   - Exchanges the auth code for tokens
 *   - Writes token.json to this directory (keep it secret — treat like a password)
 */

import { google } from "googleapis";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { createServer } from "http";
import { spawn } from "child_process";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CREDENTIALS_PATH = join(__dirname, "credentials.json");
const TOKEN_PATH = join(__dirname, "token.json");

const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];
const REDIRECT_PORT = 3000;
const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}/callback`;

// ---------------------------------------------------------------------------
// Preflight checks
// ---------------------------------------------------------------------------

if (!existsSync(CREDENTIALS_PATH)) {
  console.error(`\nError: credentials.json not found at:\n  ${CREDENTIALS_PATH}\n`);
  console.error(
    "Steps to get it:\n" +
      "  1. Go to https://console.cloud.google.com\n" +
      "  2. Select or create a project\n" +
      "  3. Enable Gmail API\n" +
      "  4. Create OAuth 2.0 credentials (type: Desktop app)\n" +
      "  5. Download the JSON file and save it here as credentials.json\n"
  );
  process.exit(1);
}

if (existsSync(TOKEN_PATH)) {
  console.log(`\ntoken.json already exists at:\n  ${TOKEN_PATH}`);
  console.log("Delete it and re-run this script if you need to re-authorize.\n");
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Load credentials
// ---------------------------------------------------------------------------

const raw = JSON.parse(readFileSync(CREDENTIALS_PATH, "utf8"));
const { client_secret, client_id, redirect_uris } = raw.installed ?? raw.web;

const oAuth2Client = new google.auth.OAuth2(
  client_id,
  client_secret,
  REDIRECT_URI
);

const authUrl = oAuth2Client.generateAuthUrl({
  access_type: "offline",
  scope: SCOPES,
  prompt: "consent", // force refresh_token to be returned even if previously authorized
});

// ---------------------------------------------------------------------------
// Open browser
// ---------------------------------------------------------------------------

console.log("\nOpening browser for Google authorization...");
console.log("If the browser doesn't open automatically, visit this URL:\n");
console.log("  " + authUrl + "\n");

// macOS open command
try {
  spawn("open", [authUrl], { detached: true, stdio: "ignore" }).unref();
} catch (_) {
  // Non-macOS: user copies the URL manually
}

// ---------------------------------------------------------------------------
// Local callback server
// ---------------------------------------------------------------------------

console.log(`Waiting for Google to redirect back to localhost:${REDIRECT_PORT}...`);

const httpServer = createServer(async (req, res) => {
  if (!req.url?.startsWith("/callback")) return;

  const url = new URL(req.url, `http://localhost:${REDIRECT_PORT}`);
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");

  if (error) {
    res.writeHead(400, { "Content-Type": "text/html" });
    res.end(`<h2>Authorization failed: ${error}</h2><p>You can close this window.</p>`);
    httpServer.close();
    console.error(`\nAuthorization failed: ${error}`);
    process.exit(1);
  }

  if (!code) return;

  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(
    "<h2>Authorization successful!</h2>" +
      "<p>Gmail attachment reader is now authorized. You can close this window.</p>"
  );
  httpServer.close();

  try {
    const { tokens } = await oAuth2Client.getToken(code);
    writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
    console.log(`\ntoken.json saved to:\n  ${TOKEN_PATH}`);
    console.log(
      "\nSetup complete. Add the MCP server to Claude Desktop — see README.md.\n"
    );
  } catch (err) {
    console.error(`\nFailed to exchange auth code for tokens: ${err.message}`);
    process.exit(1);
  }

  process.exit(0);
});

httpServer.listen(REDIRECT_PORT, "localhost", () => {
  // listening — waiting for redirect
});

httpServer.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `\nPort ${REDIRECT_PORT} is already in use. ` +
        "Stop whatever is running on that port and retry."
    );
  } else {
    console.error(`\nHTTP server error: ${err.message}`);
  }
  process.exit(1);
});

// Timeout after 3 minutes
setTimeout(() => {
  console.error("\nTimeout: no callback received after 3 minutes.");
  httpServer.close();
  process.exit(1);
}, 3 * 60 * 1000);
