# gmail-attachment-reader

MCP server that reads Gmail email attachments. Built for the Within Reach Morning Scan — fills the gap where `get_thread` returns `attachmentIds` but no content.

## What it does

Exposes one tool: **`get_gmail_attachment`**

| Input | Type | Required |
|-------|------|----------|
| `messageId` | string | yes |
| `attachmentId` | string | yes |
| `mimeType` | string | no |
| `filename` | string | no |

**Output by MIME type:**
- `application/pdf` → extracted text (via pdf-parse)
- `image/jpeg`, `image/png`, etc. → base64 image data (Claude inspects visually)
- anything else → raw UTF-8 text

---

## Setup (do this once per machine)

### 0. Confirm Node.js is installed

```bash
node --version
```

Node.js 18 or later is required. If not installed, download from [nodejs.org](https://nodejs.org) and install before proceeding.

### 1. Install dependencies

```bash
cd tools/gmail-attachment-reader
npm install
```

### 2. Create Google OAuth2 credentials

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Select or create the Google Cloud project linked to Within Reach
3. Enable the **Gmail API**: APIs & Services → Enable APIs → search "Gmail API"
4. Create OAuth credentials: APIs & Services → Credentials → Create Credentials → **OAuth 2.0 Client ID**
   - Application type: **Desktop app**
   - Name: "Within Reach MCP" (or anything)
5. Download the JSON file
6. Rename it to `credentials.json` and place it in this directory:
   ```
   tools/gmail-attachment-reader/credentials.json
   ```

> **Important:** Add `http://localhost:3000/callback` to the **Authorized redirect URIs** for this OAuth client before saving.

### 2b. Add the client's email as a GCP test user

The OAuth consent screen for this project is in "Testing" mode. Only explicitly added test users can complete the OAuth flow.

1. In Google Cloud Console → APIs & Services → **OAuth consent screen**
2. Scroll to **Test users** → click **Add users**
3. Enter the client's email address (their personal Gmail — the one set as `EMAIL_FORWARDING_ADDRESS`)
4. Click Save

Do this before running auth-setup.mjs, or the OAuth flow will fail with an "access blocked" error.

### 3. Authorize the client's Gmail account

```bash
node auth-setup.mjs
```

This opens a browser window. Sign in as the client's Gmail account (the same one added as a test user in step 2b) and click Allow. The script writes `token.json` to this directory.

**token.json is sensitive** — it grants read access to the Gmail inbox. It is already in `.gitignore`. Never commit it.

---

## Register in Claude Desktop

Open `~/Library/Application Support/Claude/claude_desktop_config.json` and add to the `mcpServers` block:

```json
"gmail-attachment-reader": {
  "command": "node",
  "args": ["/ABSOLUTE_PATH_TO_REPO/tools/gmail-attachment-reader/server.mjs"]
}
```

Replace `/ABSOLUTE_PATH_TO_REPO/` with the actual path to the repo on this machine. Example:

```json
"gmail-attachment-reader": {
  "command": "node",
  "args": ["/Users/clientname/Documents/Within Reach — Smiths/tools/gmail-attachment-reader/server.mjs"]
}
```

Restart Claude Desktop after editing.

---

## Verify it's working

In Claude Desktop, ask:

> Use the `health_check` tool in gmail-attachment-reader

Expected response: "Gmail attachment reader is healthy. OAuth credentials loaded."

---

## How the Morning Scan uses it

In Step 1 (inbox scan), after `get_thread` is called for each message, the agent checks for parts where `body.attachmentId` is set. For each:

```
get_gmail_attachment(
  messageId = <id from get_thread>,
  attachmentId = <body.attachmentId>,
  mimeType = <part.mimeType>,
  filename = <part.filename>
)
```

The returned text or image is then used as the primary source in Step 4 (field extraction), with the email body as fallback.

---

## Files in this directory

| File | Purpose |
|------|---------|
| `server.mjs` | MCP server — the runtime |
| `auth-setup.mjs` | One-time auth flow — generates token.json |
| `package.json` | npm dependencies |
| `credentials.json` | **You create this** — OAuth client from Google Cloud Console. Gitignored. |
| `token.json` | **Auto-generated** by auth-setup.mjs. Gitignored. |

---

## Troubleshooting

**"credentials.json not found"** — run step 2 above.

**"token.json not found"** — run `node auth-setup.mjs`.

**"Port 3000 is already in use"** — something else is running on port 3000. Stop it, then re-run auth-setup.mjs.

**"invalid_grant"** — the refresh token expired. Delete `token.json` and re-run auth-setup.mjs.

**PDF returns empty text** — the PDF is a scanned image (not machine-readable text). OCR is not included. The agent receives the parse failure and falls back to the email body.
