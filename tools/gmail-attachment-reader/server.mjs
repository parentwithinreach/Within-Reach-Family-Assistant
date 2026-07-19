#!/usr/bin/env node
/**
 * gmail-attachment-reader — MCP server
 *
 * Exposes one tool: get_gmail_attachment
 *   Input:  messageId, attachmentId, mimeType (optional), filename (optional)
 *   Output: for PDFs → extracted text; for images → base64 data for visual inspection
 *
 * Auth: Google OAuth2. Run auth-setup.mjs once to generate token.json.
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { google } from "googleapis";
import { readFileSync, existsSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

// pdf-parse is CommonJS; import from lib path to avoid spurious test-file warnings
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse/lib/pdf-parse.js");

const __dirname = dirname(fileURLToPath(import.meta.url));

const CREDENTIALS_PATH = join(__dirname, "credentials.json");
const TOKEN_PATH = join(__dirname, "token.json");
const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];

// ---------------------------------------------------------------------------
// Auth helpers
// ---------------------------------------------------------------------------

function loadOAuth2Client() {
  // ── Remote path: credentials from environment variables ──────────────────
  // When GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN are all
  // set, build the client from env vars — no files on disk. Use this for remote
  // deploys where the interactive auth-setup.mjs flow can't run. The refresh
  // token is minted once locally, then supplied via the MCP server's env block.
  const envClientId = process.env.GOOGLE_CLIENT_ID;
  const envClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const envRefreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (envClientId && envClientSecret && envRefreshToken) {
    const oAuth2Client = new google.auth.OAuth2(envClientId, envClientSecret);
    oAuth2Client.setCredentials({ refresh_token: envRefreshToken });
    // No token.json to persist to — googleapis refreshes the access token in
    // memory from the refresh token on each request as needed.
    return oAuth2Client;
  }

  // ── Local path: credentials from files ───────────────────────────────────
  if (!existsSync(CREDENTIALS_PATH)) {
    throw new Error(
      `No env credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN) ` +
        `and credentials.json not found at ${CREDENTIALS_PATH}. ` +
        "Either set the env vars, or download credentials.json from Google Cloud Console and run: node auth-setup.mjs"
    );
  }
  if (!existsSync(TOKEN_PATH)) {
    throw new Error(
      `No env credentials set and token.json not found at ${TOKEN_PATH}. ` +
        "Run: node auth-setup.mjs  to complete the one-time authorization."
    );
  }

  const raw = JSON.parse(readFileSync(CREDENTIALS_PATH, "utf8"));
  const { client_secret, client_id, redirect_uris } =
    raw.installed ?? raw.web;

  const oAuth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    redirect_uris[0]
  );

  const token = JSON.parse(readFileSync(TOKEN_PATH, "utf8"));
  oAuth2Client.setCredentials(token);

  // Persist refreshed tokens automatically
  oAuth2Client.on("tokens", (freshTokens) => {
    const current = JSON.parse(readFileSync(TOKEN_PATH, "utf8"));
    const updated = { ...current, ...freshTokens };
    writeFileSync(TOKEN_PATH, JSON.stringify(updated, null, 2));
  });

  return oAuth2Client;
}

// ---------------------------------------------------------------------------
// Gmail helpers
// ---------------------------------------------------------------------------

async function fetchAttachmentBuffer(messageId, attachmentId) {
  const auth = loadOAuth2Client();
  const gmail = google.gmail({ version: "v1", auth });

  const res = await gmail.users.messages.attachments.get({
    userId: "me",
    messageId,
    id: attachmentId,
  });

  // Gmail returns base64url-encoded data
  const data = res.data.data;
  if (!data) {
    throw new Error("Gmail API returned empty attachment data.");
  }
  // Buffer.from handles both base64 and base64url transparently
  return Buffer.from(data, "base64");
}

async function extractPdfText(buffer) {
  const result = await pdfParse(buffer);
  return result.text.trim();
}

// ---------------------------------------------------------------------------
// MCP Server
// ---------------------------------------------------------------------------

const server = new Server(
  { name: "gmail-attachment-reader", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "health_check",
      description:
        "Verify the Gmail attachment reader is running and the OAuth credentials are valid.",
      inputSchema: {
        type: "object",
        properties: {},
        required: [],
      },
    },
    {
      name: "get_gmail_attachment",
      description:
        "Fetch an email attachment from Gmail and return its content. " +
        "PDFs return extracted text. Images (PNG/JPG) return base64 data for visual inspection. " +
        "Call this after get_thread returns attachmentIds — use the messageId and each attachmentId.",
      inputSchema: {
        type: "object",
        properties: {
          messageId: {
            type: "string",
            description: "The Gmail message ID (from get_thread)",
          },
          attachmentId: {
            type: "string",
            description:
              "The attachment ID (from get_thread payload.parts[].body.attachmentId)",
          },
          mimeType: {
            type: "string",
            description:
              "MIME type of the attachment, e.g. application/pdf, image/jpeg, image/png. " +
              "Used to choose the parsing strategy. Defaults to binary passthrough.",
          },
          filename: {
            type: "string",
            description:
              "Original filename (optional — used as a fallback hint for MIME type detection).",
          },
        },
        required: ["messageId", "attachmentId"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  // ── health_check ──────────────────────────────────────────────────────────
  if (name === "health_check") {
    try {
      loadOAuth2Client(); // throws if credentials/token missing
      const source =
        process.env.GOOGLE_CLIENT_ID &&
        process.env.GOOGLE_CLIENT_SECRET &&
        process.env.GOOGLE_REFRESH_TOKEN
          ? "environment variables"
          : "credentials.json + token.json";
      return {
        content: [
          {
            type: "text",
            text: `Gmail attachment reader is healthy. OAuth credentials loaded from ${source}.`,
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Setup required: ${err.message}` }],
        isError: true,
      };
    }
  }

  // ── get_gmail_attachment ──────────────────────────────────────────────────
  if (name === "get_gmail_attachment") {
    const {
      messageId,
      attachmentId,
      mimeType = "",
      filename = "",
    } = args;

    try {
      const buffer = await fetchAttachmentBuffer(messageId, attachmentId);
      const type = mimeType.toLowerCase();
      const name_ = filename.toLowerCase();

      // PDF → extract text
      if (type === "application/pdf" || name_.endsWith(".pdf")) {
        let text;
        try {
          text = await extractPdfText(buffer);
        } catch (parseErr) {
          // PDF parse failed — return raw base64 so the agent can still note it
          return {
            content: [
              {
                type: "text",
                text:
                  `[PDF parse failed for ${filename || "attachment"}: ${parseErr.message}]\n` +
                  `Raw base64 (first 500 chars): ${buffer.toString("base64").slice(0, 500)}`,
              },
            ],
            isError: false,
          };
        }
        return {
          content: [
            {
              type: "text",
              text: `[PDF: ${filename || "document.pdf"}]\n\n${text}`,
            },
          ],
        };
      }

      // Images → return base64 for visual inspection by Claude
      if (
        type.startsWith("image/") ||
        name_.match(/\.(png|jpg|jpeg|gif|webp|bmp)$/)
      ) {
        const base64 = buffer.toString("base64");
        const mediaType = type || "image/jpeg";
        return {
          content: [
            {
              type: "image",
              data: base64,
              mimeType: mediaType,
            },
          ],
        };
      }

      // Plain text fallback
      const text = buffer.toString("utf8");
      return {
        content: [
          {
            type: "text",
            text: `[Attachment: ${filename || "file"}]\n\n${text}`,
          },
        ],
      };
    } catch (err) {
      return {
        content: [
          {
            type: "text",
            text: `Error fetching attachment (messageId=${messageId}, attachmentId=${attachmentId}): ${err.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  throw new Error(`Unknown tool: ${name}`);
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

const transport = new StdioServerTransport();
await server.connect(transport);
