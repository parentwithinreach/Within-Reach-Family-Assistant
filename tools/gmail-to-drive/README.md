# gmail-to-drive

A Google Apps Script with two jobs: it files email attachments to Drive — the **Phase-1 filing
pass** for the two-phase email intake pipeline — and it **sends the daily Family Briefing digest
email** on the assistant's behalf (the digest outbox, below). It runs **inside the client's own
Google account**. There is no GCP project, no OAuth app, and no refresh token to maintain: the
script uses the account's own Gmail/Drive permissions, granted once when the client authorizes it.

This replaces the old self-hosted `gmail-attachment-reader` MCP server and `google-workspace`'s
attachment-fetch tool. Those required an operator-managed GCP project whose refresh token was a
recurring point of failure. This script has no equivalent dependency — it lives entirely inside
the client's own account, the same way a Gmail filter does.

## What it does

On a schedule (every 30 minutes by default):

1. Searches the monitored inbox for unprocessed bill/document mail (same filter terms as the
   Gmail filter set up during onboarding).
2. For each match with an attachment: saves the attachment to `DRIVE_INVOICES_FOLDER`, stamps
   the source Gmail message ID into the filename (so the assistant can find it later), and labels
   the message `WR-Filed` so it's never processed twice.
3. **For image attachments specifically** (JPEG/PNG/etc.): additionally runs the image through
   Drive's OCR conversion, producing a companion Google Doc containing the recognized text,
   filed alongside the original image. This exists because the assistant's managed Drive
   connector can read text out of PDFs and Docs reliably, but cannot visually interpret an image
   file — confirmed by direct testing. Without this, a photographed or screenshotted bill would
   have no readable content at all on the assistant's side.

It does **not** parse, classify, or file anything into Notion — the assistant does
that in Phase 2 (the Morning Scan, or a manual "check my email"), using the managed Drive
connector to read what this script filed. See `context/email-workflow.md` for the full pipeline.

## The digest outbox (second job)

The assistant's managed Gmail connector can create drafts but **cannot send email**, so the
Morning Scan can't deliver the daily Family Briefing to the parents' personal inboxes on its own.
This script closes that gap:

1. The Morning Scan writes the finished digest as a plain-text file into
   `DIGEST_OUTBOX_FOLDER` (via the managed Drive connector), named exactly as the email subject
   should read — e.g. `Family Briefing — Wed 7 May 2026.txt`.
2. On its own trigger (every 10 minutes), `sendDigestOutbox()` picks up any file in that folder
   not yet marked sent, emails it to `DIGEST_RECIPIENTS` (subject = filename minus extension,
   body = file content), and renames the file with a `[SENT] ` prefix so it's never sent twice.
3. A failed send leaves the filename untouched, so the next run retries it automatically.

Because the send happens from the household forwarding account itself, replies land back in the
monitored inbox — the same place the family already forwards bills to.

## Setup (done once per client, during onboarding)

### 1. Create the script

1. Go to [script.google.com](https://script.google.com) while signed into the **client's** Google
   account (the account that owns the monitored inbox).
2. **New project**. Name it something recognizable, e.g. `Within Reach — Gmail to Drive`.
3. Delete the default placeholder code in the editor.
4. Paste in the full contents of `Code.gs` from this folder.
5. Enable the **Drive API Advanced Service** (needed for the OCR step, images only): in the
   editor's left sidebar, click **Services** → **+** → find **Drive API** → **Add**. This is a
   one-click toggle inside this Apps Script project — it does not require visiting
   console.cloud.google.com, registering an OAuth client, or managing any credential.

### 2. Fill in the configuration

At the top of the pasted script, set:

- `DRIVE_INVOICES_FOLDER_ID` — open the client's invoices folder in Drive, copy the ID from the
  URL (the part after `/folders/`). This must match `DRIVE_INVOICES_FOLDER` in the client's
  `variables.md`.
- `FILED_LABEL_NAME` — leave as `WR-Filed` unless there's a reason to change it. If you do change
  it, update `GMAIL_TO_DRIVE_LABEL` in `variables.md` to match.
- `SEARCH_QUERY` — should mirror the Gmail filter keywords set up in the operator runbook's Gmail
  filter step. Keep the two in sync so the script and the filter agree on what counts as a bill.
- `DIGEST_OUTBOX_FOLDER_ID` — open the client's digest outbox folder in Drive, copy the ID from
  the URL. Must match `DRIVE_DIGEST_OUTBOX_FOLDER` in the client's `variables.md`. Create the
  folder first if it doesn't exist yet — anywhere in the client's own Drive works, there is no
  per-client Drive folder in this architecture (see `setup/operator-runbook.md` Step 11).
- `DIGEST_RECIPIENTS` — the parents' personal email addresses. Must match `PARENT1_EMAIL` /
  `PARENT2_EMAIL` in `variables.md`. Single-parent household: one entry.

Save the script (Ctrl/Cmd+S).

### 3. Authorize and create the trigger

1. In the function dropdown at the top of the editor, select `setUpTrigger`.
2. Click **Run**.
3. Google will prompt for authorization — this is the **client** authorizing **their own** script
   to access their own Gmail and Drive. Click through: **Continue** → choose the account → **Advanced**
   → **Go to [project name] (unsafe)** → **Allow**.
   - The "unsafe" warning appears because the script isn't published through Google's app review —
     normal for a personal script. It is not a warning about the script's safety, only about it
     not carrying Google's official verification badge.
4. Confirm in the execution log (View → Executions, or the log panel) that it says:
   `Triggers created: fileAttachmentsToDrive every 30 minutes, sendDigestOutbox every 10 minutes.`

The triggers now run independently of any Claude session, Claude Desktop, or the operator's
machine — they live entirely in the client's Google account.

**Upgrading an existing install** (a client running the older filing-only version): paste in the
new `Code.gs`, fill in the two new digest config values, and re-run `setUpTrigger`. Google will
prompt for authorization again — the digest job needs Gmail-send and Docs scopes the original
version never asked for. Same click-through as the first time.

### 4. Verify it during the onboarding test run

Send a test email with a PDF attachment to the monitored inbox matching the search query (e.g.
subject line containing "invoice"). Within 30 minutes:

- The attachment should appear in `DRIVE_INVOICES_FOLDER`.
- The source email should carry the `WR-Filed` label.

If it doesn't appear, check **View → Executions** in the Apps Script editor for the error.

**Also test with an image attachment** (e.g. a photo of a real or dummy receipt), since this
exercises the OCR path specifically:

- Both the original image *and* a second file named `... (OCR)` should appear in
  `DRIVE_INVOICES_FOLDER`.
- Open the `(OCR)` file — it should be a Google Doc containing recognizable text from the image.
  OCR quality depends on image clarity; a blurry or low-resolution photo may produce poor or no
  text. If the `(OCR)` file is missing or empty, check **View → Executions** for an OCR-specific
  error — most commonly the Drive API Advanced Service not being enabled (see Step 1.5 above).

## Troubleshooting

- **"Exceeded maximum execution time"** — very large inbox backlog on first run. Lower
  `MAX_THREADS_PER_RUN` temporarily, or just let it run every 30 minutes; it will work through
  the backlog over several runs since already-filed messages are skipped on the next pass.
- **Attachment appears in Drive but the email is never labeled** — check the execution log for a
  per-attachment error (`Failed to file attachment ...`). The message is only labeled once at
  least one attachment succeeds, so a fully-failed message is retried on the next run rather than
  silently dropped.
- **Nothing files, nothing labels, no error at all — even though Gmail's own search bar finds the
  email with the exact same query.** Confirmed live during onboarding. Add a temporary
  `Logger.log('Found ' + threads.length + ' threads');` right after the `GmailApp.search(...)`
  line, and a `Logger.log('Attachments found: ' + attachments.length);` right after the
  `getAttachments(...)` call, then re-run and check **View → Executions**.
  - `Found 0 threads` even though Gmail's own search finds it → Apps Script's Gmail service can lag
    behind the live web search index, sometimes by several minutes. Wait and re-run rather than
    assuming a config problem; this is not something to fix, just something to wait out.
  - `Found 1` (or more) `threads` but `Attachments found: 0` → the attachment is almost certainly
    an **inline image**, not a true attachment. Gmail frequently marks a photo as inline
    (`Content-Disposition: inline` / `cid:` reference) even when it was sent via a real "attach
    file" action rather than pasted into the body — a PDF sent the same way is unaffected, this
    hits image attachments specifically. `Code.gs`'s `getAttachments()` call already sets
    `includeInlineImages: true` for this reason (see the comment at that call site) — if you're
    troubleshooting an older checkout that still has this as `false`, that's the fix.
  Remove the temporary `Logger.log` lines once you've confirmed which case applies — they're
  harmless to leave in, but add noise to every production run's log.
- **Script stops running after a while** — Apps Script triggers can be paused if the associated
  Google account revokes third-party access, or after long periods of account inactivity. Re-run
  `setUpTrigger` to recreate it; re-authorize if prompted.
- **Need to change the folder or label later** — edit the config values at the top of `Code.gs`
  directly in the Apps Script editor (script.google.com), save, and update the matching value in
  `variables.md`. No need to re-run `setUpTrigger` unless the trigger itself was deleted.
- **Image files without a `(OCR)` companion** — the original still filed correctly (that part
  doesn't depend on the Drive API service), but OCR failed for that specific image. Check
  **View → Executions** for `OCR failed for image ...`. Most common cause: the Drive API Advanced
  Service isn't enabled (Step 1.5). This fails silently from the assistant's point of view — it
  just falls back to email body text for that item, same as any unreadable attachment — so it's
  worth checking the execution log if image-based bills seem to be under-processing.

### Digest outbox

**Verify during onboarding:** drop a plain-text file named `Digest test — [today's date].txt`
with a line of body text into the digest outbox folder. Within 10 minutes, every address in
`DIGEST_RECIPIENTS` should receive an email with that subject and body, and the Drive file should
be renamed `[SENT] Digest test — ...`. If not, check **View → Executions** for a
`sendDigestOutbox` error.

- **Digest email never arrives, file never renamed** — most commonly `DIGEST_OUTBOX_FOLDER_ID`
  pointing at the wrong folder (the Morning Scan writes to the folder in `variables.md`; this
  script reads from the ID configured here — they must be the same folder), or the script was
  never re-authorized after the digest job was added (re-run `setUpTrigger`).
- **Digest arrives twice** — a rename failed after a successful send (logged as
  `SENT but rename failed`). Rename the file in Drive manually with the `[SENT] ` prefix.
- **File renamed `[SENT]` but nothing arrived** — check the sending account's Gmail **Sent**
  folder. If the mail is there, delivery is a recipient-side issue (spam folder, typo in
  `DIGEST_RECIPIENTS`).
- **Empty digest file skipped** — logged as `is empty — skipped, not renamed`; the file is left
  alone so the operator can inspect it. The Morning Scan should never write an empty digest, so
  treat this as a scan-side bug.
