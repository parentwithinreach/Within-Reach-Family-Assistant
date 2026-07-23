/**
 * gmail-to-drive — Within Reach Phase-1 filing script
 *
 * Runs inside the CLIENT'S OWN Google account (Apps Script), on a time
 * trigger. No GCP project, no OAuth app, no refresh token — it uses the
 * account's own Gmail/Drive permissions, granted once when the client
 * authorizes the script.
 *
 * Job: find unprocessed bill/document mail in the monitored inbox, save
 * each attachment to DRIVE_INVOICES_FOLDER (the landing zone), stamp the
 * source Gmail messageId onto the file so the assistant can correlate it,
 * then label the message WR-Filed so it is never reprocessed.
 *
 * Image attachments (JPEG/PNG/etc.) additionally get run through Drive's
 * OCR conversion, producing a companion Google Doc with the recognized
 * text alongside the original image. This is required, not optional: the
 * assistant's managed Drive connector can read text out of PDFs and Docs
 * reliably, but does not give it a way to visually interpret an image file
 * — confirmed by direct testing, not assumed. Without the OCR companion,
 * photographed or screenshotted bills would have no readable content at
 * all on the Phase-2 side. See "OCR helper" below.
 *
 * This is Phase 1 of a two-phase pipeline. Phase 2 is the assistant's
 * Morning Scan (context/email-workflow.md, skills/morning-scan), which
 * runs AFTER this script on the schedule set in Step 3 below, reads each
 * email's body via the managed Gmail connector, and finds this script's
 * filed Drive files by messageId via the managed Drive connector. Because
 * Phase 1 always runs first, Phase 2 never has to race the attachment.
 *
 * SECOND JOB — digest outbox (sendDigestOutbox below): the assistant's
 * managed Gmail connector can create drafts but cannot SEND email, so the
 * Morning Scan cannot deliver the daily Family Briefing digest to the
 * parents' personal inboxes on its own. Instead, the scan writes the
 * digest as a plain-text file into DIGEST_OUTBOX_FOLDER (via the managed
 * Drive connector), and this script — which CAN send, using the account's
 * own Gmail — picks up any unsent file there on its own trigger, emails it
 * to DIGEST_RECIPIENTS, and renames the file [SENT] so it is never sent
 * twice. Subject = filename (minus extension), body = file content.
 *
 * Setup: see README.md in this folder. Requires the "Drive API" Advanced
 * Service enabled (Editor -> Services -> + -> Drive API) for the OCR
 * helper to work — a one-click toggle inside this Apps Script project
 * itself, not a separate GCP console step or credential.
 */

// ---------------------------------------------------------------------------
// Step 1 — Configuration (fill these in before running)
// ---------------------------------------------------------------------------

// The Drive folder ID where attachments are filed. Open the folder in
// Drive, copy the ID from the URL (after /folders/).
var DRIVE_INVOICES_FOLDER_ID = 'PASTE_FOLDER_ID_HERE';

// The Gmail label applied to a message once its attachments are filed.
// Prevents reprocessing on the next run. Created automatically if missing.
var FILED_LABEL_NAME = 'WR-Filed';

// The Gmail search query identifying candidate mail. Matches the same
// filter set up in Gmail (Settings → Filters) during onboarding — keep
// these in sync. Excludes anything already labeled.
//
// Covers two categories: bill/payment language (first line) and household
// document language (second line — passport, insurance, tenancy, etc., per
// the Document Type list in context/document-vault-workflow.md). Both land
// in the same folder here; the assistant sorts bill vs. document during
// Phase 2 triage. Expect to keep adding terms as real gaps turn up (e.g.
// "insurance cover" wasn't originally covered) — this list is not final.
var SEARCH_QUERY =
  '(invoice OR receipt OR bill OR statement OR "due date" OR ' +
  '"payment due" OR renewal OR "amount due" OR fee OR ' +
  'insurance OR policy OR coverage OR cover OR passport OR permit OR ' +
  'tenancy OR lease OR enrolment OR enrollment OR contract OR agreement) ' +
  'has:attachment -label:' + FILED_LABEL_NAME;

// Maximum threads processed per run — keeps each run fast; the next
// trigger picks up anything left over.
var MAX_THREADS_PER_RUN = 25;

// --- Digest outbox (see "SECOND JOB" in the file header) ---

// The Drive folder ID the Morning Scan writes digest files into. Must
// match DRIVE_DIGEST_OUTBOX_FOLDER in the client's variables.md. Open the
// folder in Drive, copy the ID from the URL (after /folders/).
var DIGEST_OUTBOX_FOLDER_ID = 'PASTE_FOLDER_ID_HERE';

// Who receives the digest. Must match PARENT1_EMAIL / PARENT2_EMAIL in the
// client's variables.md. Single-parent household: one entry.
var DIGEST_RECIPIENTS = [
  'parent1@example.com',
  'parent2@example.com'
];

// Prefix stamped onto a digest file's name after it has been emailed.
// Files carrying this prefix are skipped forever; files without it are
// sent on the next trigger run. Doubles as the retry mechanism — a failed
// send leaves the name untouched, so the next run tries again.
var DIGEST_SENT_PREFIX = '[SENT] ';

// ---------------------------------------------------------------------------
// Step 2 — Main entry point (this is what the trigger calls)
// ---------------------------------------------------------------------------

function fileAttachmentsToDrive() {
  var folder = DriveApp.getFolderById(DRIVE_INVOICES_FOLDER_ID);
  var label = getOrCreateLabel_(FILED_LABEL_NAME);

  var threads = GmailApp.search(SEARCH_QUERY, 0, MAX_THREADS_PER_RUN);

  for (var t = 0; t < threads.length; t++) {
    var messages = threads[t].getMessages();

    for (var m = 0; m < messages.length; m++) {
      var message = messages[m];

      // Skip messages already labeled — belt-and-braces alongside the
      // -label: exclusion in SEARCH_QUERY (label state can lag search
      // index slightly).
      if (messageHasLabel_(message, FILED_LABEL_NAME)) continue;

      // includeInlineImages must be true. Gmail frequently marks an
      // attached photo as inline (Content-Disposition: inline / cid:
      // reference) even when the sender used a real "attach file" action,
      // not just drag-and-drop into the body — confirmed live: a PDF sent
      // via the same paperclip flow was picked up fine with this false,
      // but a PNG sent the same way was invisible to getAttachments()
      // even though has:attachment matched it in SEARCH_QUERY (Gmail's
      // search does not distinguish inline vs. true attachments the way
      // getAttachments() does). Since SEARCH_QUERY already requires a
      // bill/document keyword before this runs, the false-positive risk
      // from unrelated inline images (logos, signature graphics) this
      // was originally meant to filter is low — the cost of silently
      // dropping a real photographed bill is much higher.
      var attachments = message.getAttachments({
        includeInlineImages: true,
        includeAttachments: true
      });

      if (attachments.length === 0) continue;

      var messageId = message.getId();
      var filedCount = 0;

      for (var a = 0; a < attachments.length; a++) {
        try {
          fileOneAttachment_(attachments[a], messageId, folder);
          filedCount++;
        } catch (err) {
          // Log and continue — one bad attachment should not block the
          // rest of the run. This message will retry next run since it
          // is only labeled after at least one attachment succeeds.
          Logger.log(
            'Failed to file attachment "' + attachments[a].getName() +
            '" from message ' + messageId + ': ' + err
          );
          continue;
        }

        // Images additionally get an OCR'd companion Doc — see file header.
        // Failure here does not affect filedCount / labeling: the original
        // image is already safely filed above, and a missing OCR companion
        // just means Phase 2 falls back to email-body text for this item,
        // same as any other unreadable attachment.
        var contentType = attachments[a].getContentType();
        if (contentType && contentType.indexOf('image/') === 0) {
          try {
            ocrImageAttachment_(attachments[a], messageId, folder);
          } catch (err) {
            Logger.log(
              'OCR failed for image "' + attachments[a].getName() +
              '" from message ' + messageId + ': ' + err
            );
          }
        }
      }

      if (filedCount > 0) {
        threads[t].addLabel(label);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Step 2B — Digest outbox entry point (second trigger calls this)
// ---------------------------------------------------------------------------

/**
 * Emails every unsent file in DIGEST_OUTBOX_FOLDER to DIGEST_RECIPIENTS,
 * then renames each with DIGEST_SENT_PREFIX so it is never sent twice.
 *
 * Subject: the filename minus its extension (the Morning Scan names the
 * file exactly as the subject line should read, e.g.
 * "Family Briefing — Wed 7 May 2026.txt").
 * Body: the file's plain-text content, sent as-is.
 * From: this account — the household forwarding address — so replies land
 * back in the monitored inbox.
 *
 * The managed Drive connector sometimes materialises text uploads as
 * Google Docs rather than plain files, so both types are read here.
 * Anything else (an image dropped in the folder by mistake) is skipped
 * with a log line, not sent and not renamed.
 *
 * Failure handling: a send that throws leaves the file un-renamed, so the
 * next trigger run retries it. A rename that fails AFTER a successful send
 * would mean a duplicate email next run — logged loudly for that reason,
 * but not treated as fatal.
 */
function sendDigestOutbox() {
  var folder = DriveApp.getFolderById(DIGEST_OUTBOX_FOLDER_ID);
  var files = folder.getFiles();

  while (files.hasNext()) {
    var file = files.next();
    var name = file.getName();

    if (name.indexOf(DIGEST_SENT_PREFIX) === 0) continue;

    var body;
    try {
      body = readTextContent_(file);
    } catch (err) {
      Logger.log('Digest outbox: cannot read "' + name + '" (' + err + ') — skipped.');
      continue;
    }

    if (!body || !body.trim()) {
      Logger.log('Digest outbox: "' + name + '" is empty — skipped, not renamed.');
      continue;
    }

    var subject = name.replace(/\.[^.]+$/, '');

    try {
      GmailApp.sendEmail(DIGEST_RECIPIENTS.join(','), subject, body);
    } catch (err) {
      Logger.log('Digest outbox: send failed for "' + name + '": ' + err + ' — will retry next run.');
      continue;
    }

    try {
      file.setName(DIGEST_SENT_PREFIX + name);
    } catch (err) {
      Logger.log(
        'Digest outbox: SENT but rename failed for "' + name + '": ' + err +
        ' — next run will re-send this file. Rename it manually in Drive to stop that.'
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns the text content of a Drive file, handling both plain files
 * (read directly from the blob) and Google Docs (which have no raw blob
 * content — the body text is extracted via DocumentApp instead).
 */
function readTextContent_(file) {
  if (file.getMimeType() === 'application/vnd.google-apps.document') {
    return DocumentApp.openById(file.getId()).getBody().getText();
  }
  return file.getBlob().getDataAsString();
}

/**
 * Saves one attachment to the landing-zone folder. The source messageId is
 * embedded in the FILENAME (not just the description) because the
 * assistant's managed Drive connector can only search Drive by title,
 * fullText, mimeType, parentId, owner, and date fields — there is no
 * queryable "description" search operator. Filename is therefore the one
 * reliable correlation key. The description is also set as a human-readable
 * aid when browsing Drive directly, but the assistant must not rely on it.
 */
function fileOneAttachment_(attachment, messageId, folder) {
  var originalName = attachment.getName();
  var taggedName = '[' + messageId + '] ' + originalName;

  var file = folder.createFile(attachment.copyBlob());
  file.setName(taggedName);
  file.setDescription(JSON.stringify({ gmailMessageId: messageId }));
}

/**
 * Uploads an image attachment through Drive's OCR conversion, producing a
 * Google Doc containing the recognized text, alongside the original image
 * already filed by fileOneAttachment_ above. Requires the "Drive API"
 * Advanced Service enabled for this project (Editor -> Services -> + ->
 * Drive API) — a one-click toggle inside the Apps Script UI itself, not a
 * console.cloud.google.com trip or a new credential.
 *
 * Written for Drive API v3 (Apps Script's current default when adding the
 * "Drive API" Advanced Service). v3 renamed Files.insert -> Files.create,
 * uses `name` instead of `title`, and `parents` as plain string IDs instead
 * of `{id: ...}` objects. v3 has no separate ocr/convert boolean flags —
 * conversion is triggered by setting `mimeType` on the resource to a
 * Google-native type, with `ocrLanguage` engaging OCR during that
 * conversion. If your project is bound to Drive API v2 instead (older
 * projects sometimes are), use Drive.Files.insert with `title`,
 * `parents: [{id: ...}]`, and `{ocr: true, ocrLanguage: 'en', convert: true}`
 * instead — check Services in the Apps Script editor to see which version
 * is bound.
 *
 * Tagged the same way as the original file (messageId in the title) so the
 * assistant's managed Drive connector can find it via the same
 * `title contains '[<messageId>]'` search — the "(OCR)" suffix disambiguates
 * it from the original image file in that same search result.
 *
 * OCR quality depends on image clarity — verify against a real
 * scanned/photographed invoice during onboarding rather than assuming it
 * works for every input.
 */
function ocrImageAttachment_(attachment, messageId, folder) {
  var originalName = attachment.getName();
  var taggedName = '[' + messageId + '] ' + originalName + ' (OCR)';

  var resource = {
    name: taggedName,
    mimeType: 'application/vnd.google-apps.document',
    parents: [folder.getId()]
  };

  Drive.Files.create(resource, attachment.copyBlob(), {
    ocrLanguage: 'en'
  });
}

/**
 * Returns the Gmail label object, creating it if it doesn't exist yet.
 */
function getOrCreateLabel_(name) {
  var label = GmailApp.getUserLabelByName(name);
  if (!label) {
    label = GmailApp.createLabel(name);
  }
  return label;
}

/**
 * Checks whether a specific message (not just its thread) already carries
 * the filed label — a thread can be partially labeled if a prior run
 * filed some messages in it but failed on others.
 */
function messageHasLabel_(message, labelName) {
  var labels = message.getThread().getLabels();
  for (var i = 0; i < labels.length; i++) {
    if (labels[i].getName() === labelName) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// One-time setup helper — run this once manually, not on a trigger
// ---------------------------------------------------------------------------

/**
 * Creates the time-based triggers that run fileAttachmentsToDrive() and
 * sendDigestOutbox() on their schedules. Run this once from the Apps
 * Script editor (select this function in the toolbar dropdown, click Run)
 * after filling in the config above. Safe to re-run — it removes any
 * existing triggers for these functions first, so it never creates
 * duplicates. Re-run it (and re-authorize when prompted) after pasting in
 * a newer version of this script: the digest job needs Gmail-send and
 * Docs scopes the original filing-only version never asked for.
 */
function setUpTrigger() {
  var handlers = ['fileAttachmentsToDrive', 'sendDigestOutbox'];
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (handlers.indexOf(triggers[i].getHandlerFunction()) !== -1) {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  // Every 30 minutes, starting from whenever this is run. Phase 2 (Morning
  // Scan) runs at 5am client-local time — this guarantees at least one
  // Phase-1 pass completes well before that, and keeps "check my email"
  // manual triggers current throughout the day too.
  ScriptApp.newTrigger('fileAttachmentsToDrive')
    .timeBased()
    .everyMinutes(30)
    .create();

  // Every 10 minutes — an empty-outbox pass costs ~1 second, and the
  // tighter cadence means the 5am digest lands in the parents' inboxes
  // within minutes of the Morning Scan writing it, well before the 7am
  // calendar surface.
  ScriptApp.newTrigger('sendDigestOutbox')
    .timeBased()
    .everyMinutes(10)
    .create();

  Logger.log(
    'Triggers created: fileAttachmentsToDrive every 30 minutes, ' +
    'sendDigestOutbox every 10 minutes.'
  );
}
