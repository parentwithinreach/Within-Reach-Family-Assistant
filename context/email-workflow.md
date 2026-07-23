# Email Intake Workflow — Context & Instructions

Runs automatically at 5am daily via scheduled task. Can also be triggered manually by the client forwarding or pasting an email, or saying "check my email."

---

## Variables

Read from variables.md before executing.

| Variable | Description |
|---|---|
| NOTION_DATABASE | Name of the bill/deadline tracker database in Notion |
| VENDOR_DATABASE | Name of the Vendors database in Notion |
| CALENDAR_KIDS | Sub-calendar for children's activities and school |
| CALENDAR_FAMILY | Sub-calendar for family events |
| CALENDAR_HOUSEHOLD | Sub-calendar for household tasks |
| CALENDAR_MEDICAL | Sub-calendar for medical appointments |
| EMAIL_MODE | `forwarding` (default) or `direct` |
| EMAIL_FORWARDING_ADDRESS | The dedicated inbox Claude monitors (forwarding mode only) |
| EMAIL_PROVIDER | Gmail or Outlook |
| EMAIL_SEARCH_QUERY | Search string used in direct mode only |
| FIRST_REMINDER_DAYS | Days before due date for first alert |
| SECOND_REMINDER_DAYS | Days before due date for second alert |
| POINTS_TRACKING_OPT_IN | true or false — whether to flag card spend for points tracker |
| DEFAULT_CURRENCY | ISO currency code for the household's home currency (e.g. SGD) |
| DRIVE_INVOICES_FOLDER | Google Drive folder ID — the landing zone a client-owned Apps Script (`tools/gmail-to-drive/`) files email attachments into, ahead of this workflow running |
| DRIVE_DOCUMENTS_FOLDER | Google Drive folder ID for identity/insurance/tenancy documents — see Step 2 Document routing |
| GMAIL_TO_DRIVE_LABEL | Gmail label the Apps Script applies to a message once its attachments are filed (default: `WR-Filed`) — informational only, this workflow does not need to check it |
| PARENT1_EMAIL | Parent 1's email address — used in Step 0C to detect parent-authored instructions |
| PARENT2_EMAIL | Parent 2's email address (optional) — same use as PARENT1_EMAIL |
| MEDICAL_DATABASE_URL | Collection URL for Medical Records — used by Step 5c when Vendor Category = Medical |

---

## Architecture note — two-phase intake

Attachments are **not** fetched directly from Gmail by this workflow. A client-owned Google Apps
Script (`tools/gmail-to-drive/`, no GCP project, runs in the client's own account) files every
attachment to `DRIVE_INVOICES_FOLDER` on its own schedule (every 30 minutes), tagging each filed
file's name with the source Gmail message ID. This workflow — whether run as the scheduled 5am
scan or a manual "check my email" — always runs after at least one Apps Script pass, so a filed
attachment is normally already present in Drive by the time Step 1 looks for it. All email reading
(sender, subject, body) and all attachment reading happen through Claude Desktop's managed Gmail
and Drive connectors — there is no self-hosted server and no GCP credential in this pipeline.

---

## Mode detection

| Trigger | Mode |
|---|---|
| Scheduled 5am run | Automatic scan — run Step 0, output silently to Notion only |
| Client pastes or forwards email content | Triggered — skip to Step 1, confirm in chat |
| Client says "check my email" | Manual scan — run Step 0, confirm in chat |
| Client confirms a payment | Payment confirmation — skip to Payment Confirmation section |

---

## Step 0 — Inbox scan

**Forwarding mode** (`EMAIL_MODE=forwarding`):
- Connect to EMAIL_FORWARDING_ADDRESS
- Retrieve all unread emails
- For each, run Steps 1–7
- Mark as read after successful logging

**Direct mode** (`EMAIL_MODE=direct`):
- Connect to client's EMAIL_PROVIDER inbox via MCP
- Search using EMAIL_SEARCH_QUERY
- Retrieve up to 20 most recent unread matches
- For each, run Steps 1–7
- If more than 20 results: process the 20 most recent, flag: `⚠ More than 20 items found — run scan again to process remaining`

If no emails are found in either mode: `No new items found.`

---

## Step 0B — Needs You scan

Runs as part of every 5am scheduled scan, immediately after Step 0. Can also be triggered manually ("check needs you" or "any family answers?").

Query NOTION_DATABASE for rows where:
- `Status` = `Pending`
- `Question for Family` is not empty

These are rows where Claude previously asked a question, the family has answered (by typing into the field and changing status back to Pending), and the answer has not yet been processed.

For each matching row:

1. **Read the answer** from `Question for Family`.
2. **Determine what action was blocked** — use the row's Type, Amount, Due Date, and Notes to reconstruct what was incomplete.
3. **Take the appropriate action** based on the answer:
   - If the answer resolves a vendor match: update the Vendor relation, re-run vendor lookup (Step V2 onwards), and complete logging.
   - If the answer resolves an amount or currency discrepancy: update the row with confirmed values and proceed.
   - If the answer resolves a missing due date: set the Due Date and create the calendar event (Step 6).
   - If the answer resolves a schedule confirmation: create the calendar series (Step 6 Schedule flow).
   - If the answer is unclear or insufficient: write a follow-up question back into `Question for Family`, keep Status as `Needs Family Input`.
4. **Once the action is complete:** clear the `Question for Family` field (set to empty). Status will be updated by whatever step completes the row (e.g. Pending stays Pending after logging; do not manually reset it here).

**No chat output** during automated scan. Actions are reflected in Notion.

**When to set Status = `Needs Family Input`:**
Any workflow step that cannot proceed due to missing or ambiguous information should:
1. Write the specific question into `Question for Family` on the affected row.
2. Set Status → `Needs Family Input`.
3. Stop processing that row. Do not log incomplete data.

The row will surface in the Needs You view in Notion. The family answers in the same field and changes Status back to `Pending`. The next 5am scan picks it up.

---

## Step 0C — Parent-sent emails

Runs on every email retrieved in Step 0, before Step 1. If the From address matches PARENT1_EMAIL, PARENT2_EMAIL, or the `Email` of any Household Members row with `Role = Parent` (queried live), the parent may be replying to a thread with instructions instead of using Notion.

Read `context/parent-instructions.md` and apply its Detection test:
- **Bare forward, no parent-authored text**: normal intake — continue to Step 1, extracting the true sender from inside the forwarded block.
- **Parent-authored text present**: the parent-instructions workflow handles that email in full (it routes each instruction — related or unrelated to the thread — to the right database, reusing this file's Payment Confirmation and Step 0B logic where applicable). Skip Steps 1–7 for it; mark as read per that workflow's Step P6.

Pasted or forwarded-into-chat content (triggered mode) does not pass through this gate — the client is present, so instructions arrive as ordinary chat messages.

---

## Step 1 — Parse input

Extract from the email, via the managed Gmail connector (`get_thread`):
- **Sender name and email address**
- **Subject line**
- **Email date received**
- **Body text**
- **Gmail message ID** — needed below to locate any filed attachment

**Attachments:** if the email has one or more attachments:

1. Note the Gmail message ID from this email.
2. Search `DRIVE_INVOICES_FOLDER` via the managed Drive connector (`search_files`) with a query
   scoped to that folder and matching the message ID tag in the filename:
   `parentId = 'DRIVE_INVOICES_FOLDER' and title contains '[<messageId>]'`
   (the Apps Script names filed files `[<messageId>] <original filename>` — see
   `tools/gmail-to-drive/Code.gs`.)
3. **PDF found:** read it with `read_file_content` (managed Drive connector) — returns extracted
   text directly. Treat as primary source; the email body may be blank when the invoice exists
   only as a PDF.
4. **Image found (JPEG/PNG/etc.):** do **not** try to read the image file itself —
   the managed Drive connector cannot return visual content Claude can interpret from an image
   (confirmed by direct testing, not assumed). Instead, the same search from Step 2 will also
   return a second file the Apps Script created alongside it: `[<messageId>] <original filename>
   (OCR)`, a Google Doc containing Drive's OCR'd text. Read *that* file with `read_file_content`
   instead — Google Docs are one of its natively supported types. Treat the OCR'd text as primary,
   same as a PDF.
   - **No "(OCR)" companion found**: the OCR conversion may have failed for this image (quality,
     format, or a transient error) while the original still filed successfully. Fall back to email
     body text. Do not flag this to the client — treat it the same as any other unreadable
     attachment (see below).
5. **Neither the original file nor (for images) its OCR companion found at all:** the Apps Script
   hasn't filed this attachment yet (it runs every 30 minutes; this scan may have caught the email
   between passes). This is expected, not an error — **do not flag it to the client.** Skip this
   email for this run; it will have a filed attachment by the next scan. Note internally:
   `attachment_pending: [messageId]`.

If a file was found but is unreadable (corrupt, unsupported type) or a key field is still missing
after reading it: do not log. Flag: `⚠ [filename] unreadable — please reshare or paste the text`

---

## Step 2 — Classify

Assign exactly one type. Use subject line as primary signal; fall back to body.

| Type | When to use |
|---|---|
| **Payment** | Money owed with a due date (invoice, bill, fee) |
| **Reminder** | Follow-up or notice for an invoice already logged — see Step 4 |
| **Receipt** | Payment already made — no action required |
| **Renewal** | Subscription or service cycle coming up — payment triggered only when invoice arrives |
| **Form / Admin** | Submission deadline, paperwork, registration |
| **Schedule** | New class or event timetable establishing a recurring cadence (e.g. enrolment confirmation, term timetable) |
| **Schedule Change** | Update, venue change, or cancellation to an existing schedule — no payment |
| **Document** | A new or renewed identity, insurance, tenancy, enrolment, or medical document delivered as an attachment (passport, IC/NRIC, work permit, insurance policy, tenancy agreement, enrolment letter, service contract, medical report, vaccination record, referral letter). Not the same as an expiry *notice* about a document — a notice with no attached document is Renewal or Reminder instead, handled by `context/document-watch.md`. A clinic bill with an amount due and no report content is Payment, not Document. |
| **Health Observation** | A reading or health event with no formal document behind it — blood pressure, temperature, fever, blood sugar, weight, a symptom description, a photo of a monitor/thermometer display. A clinic-issued report or lab result is Document, not this. |

If a single email contains both a schedule and a payment (e.g. an enrolment confirmation with fees), treat as two separate items: one Schedule, one Payment. Process each independently through the remaining steps.

**Cross-cutting personnel check:** regardless of Type, if the email names a professional contact
(therapist, tutor, coach, teacher, school friend) not yet on file, read
`context/personnel-lookup.md` and run it in parallel with the item's normal processing below — this
never blocks or changes the primary item.

**For Document type:** skip Steps 2B–7 below. Execute `context/document-vault-workflow.md` Steps 1–8
against the email content and the Drive-filed attachment located in Step 1 — that workflow handles
its own Drive routing and creates its row in the Documents database (not Household Tracker). Return
to Step 0 for the next email once it completes.

**For Health Observation type:** skip Steps 2B–7 below. Execute
`context/document-vault-workflow.md` Steps O1–O5 (observation mode) against the email content.
Return to Step 0 for the next email once it completes.

---

## Step 2B — Vendor lookup

For Payment, Reminder, Renewal, and Receipt types only.
Read context/vendor-lookup.md and execute the full vendor lookup against the extracted sender name.

- If match found: use canonical name and auto-filled fields. Proceed to Step 3.
- If partial match: surface to client for confirmation. Do not proceed until resolved.
- If no match: halt and flag unrecognised vendor. Do not proceed until resolved.

Skip for Form / Admin, Schedule, Schedule Change, and Document types.

---

## Step 3 — Extract

Pull out remaining fields not already filled by vendor lookup. Leave blank if not present — do not guess.

- **Source** — from vendor lookup (canonical name) or extracted sender for non-vendor types
- **Amount** — numeric value only, no currency symbol. Show extracted text and parsed value: `120.00 (extracted: "S$120.00")`
- **Currency** — ISO code extracted from the amount symbol or text (e.g. S$ → SGD, US$ → USD, £ → GBP). If not stated in the document, use the vendor's Billing Currency from lookup. If still unknown, use DEFAULT_CURRENCY from variables.md.
- **Due date** — exact date if stated. Show raw text and converted date: `15 Jun 2026 (extracted: "payable by 15 June 2026")`. Convert relative dates using today's date.
- **Action required** — anything beyond payment
- **Notes** — anything relevant that doesn't fit above. Always append: `[Subject: …]`

For **Schedule** type, extract instead:
- **Activity name** — the class or event name
- **Venue** — location if stated
- **Days and times** — full recurring pattern (e.g. "Tuesdays and Thursdays, 4:00–5:00pm")
- **Start date / End date** — term or series bounds if stated
- **Notes** — anything relevant (coach, group, level, etc.). Always append: `[Subject: …]`

---

## Step 4 — Duplicate check

For **Schedule** type: skip this step. Proceed to Step 5.

For all other types: check NOTION_DATABASE for an existing row where **both** of the following match:
- Due Date matches (exact)
- Source matches the canonical Vendor Name **or** any Alias in the Vendors database (case-insensitive, fuzzy — allow minor variation in how the sender name is formatted versus the canonical name)

This cross-channel check catches cases where the same invoice was already logged via a WhatsApp screenshot — the vendor name extracted from the image may differ slightly from the email sender but both resolve to the same Vendors entry.

**If no match:** proceed to Step 5.

**If a match is found:** check the subject line and body for reminder signals:
- Keywords: "reminder", "follow-up", "second notice", "overdue", "final notice", "payment due", "outstanding"

  - **Reminder signals present:** classify as Type: Reminder. In Notes, append: `Reminder for invoice logged [original due date] — ref: [Source]`. Proceed to Step 5.
  - **No reminder signals:** true duplicate — skip logging. Flag: `⚠ Duplicate: [Source] due [date] already logged.`

---

## Step 5 — Log to Notion

For **Schedule** type: do not log to NOTION_DATABASE. Proceed directly to Step 6.

For all other types:

**5a — Confirm the filed attachment (or export email as HTML if none)**

If the email had a readable attachment (located and read in Step 1 — it is already sitting in
`DRIVE_INVOICES_FOLDER`, filed by the Apps Script, no re-fetch or re-upload needed):

1. Note the canonical name this file *should* be known as, for the Notion row and for anyone
   browsing Drive:
   `YYYY-MM-DD [Vendor Name] [Type][ Amount if present].[original extension]`
   - Date: use the invoice date if stated; otherwise today's date (YYYY-MM-DD)
   - Vendor Name: canonical name from vendor lookup
   - Type: Payment / Receipt / Renewal / Reminder / Form
   - Amount: include currency and value if present — e.g. `SGD 120.50`; omit if not applicable
   - Extension: preserve the original (.pdf, .jpg, .png)
   - Examples:
     - `2026-06-15 SP Group Payment SGD 120.50.pdf`
     - `2026-07-01 Great Eastern Insurance Renewal.pdf`
     - `2026-06-01 SAFRA Swimming Receipt SGD 85.00.jpg`
   - *(The file's actual Drive filename stays as the Apps Script named it —
     `[<messageId>] <original filename>` — the managed Drive connector's confirmed tool set has no
     verified rename operation. Use the canonical name above for the Notion `Bill` title and Source
     File description; do not assume the Drive file itself has been renamed.)*

2. Get the file's Drive URL from its metadata (managed Drive connector, `get_file_metadata`) — this
   is the file the Apps Script already filed; there is nothing to upload.
   - **For a PDF:** use the PDF file's ID from Step 1.
   - **For an image:** use the *original image's* file ID, not the `(OCR)` companion Doc — the
     Source File link is for a human opening it later to see the actual bill/document; the OCR
     Doc is a parsing aid Claude reads internally in Step 1 and is not the record anyone should be
     linked to.

If the email had no attachment (text only): generate a clean HTML export of the email (sender,
date, subject, full body) and upload it via the managed Drive connector (`create_file`) as
`YYYY-MM-DD [Vendor Name] [Type].html` to `DRIVE_INVOICES_FOLDER`. Use the returned URL as Source
File. This ensures Notion always has a linked source record even when no attachment exists.

---

**5b — Create Notion row**

Create a row in NOTION_DATABASE (Household Tracker). Use these exact property names — spelling and punctuation must match the schema exactly:

| Notion Property | Type | Value |
|---|---|---|
| Bill | Title | [Vendor canonical name] — [short descriptor], e.g. "SP Group — Jun electricity" |
| Type | Select | From Step 2 |
| Status | Select | Pending (or Paid if type is Receipt) |
| Amount | Number | Numeric value only — no currency symbol. e.g. `120.50` |
| Currency | Select | ISO code from Step 3 — e.g. `SGD`, `USD`. Never blank: fall back to DEFAULT_CURRENCY |
| Due Date | Date | From Step 3 — YYYY-MM-DD |
| Action Required | Text | From Step 3 (blank if none) |
| Payment Link | URL | From Step 3 or vendor lookup (blank if not found) |
| UEN/PayNow | Text | From Step 3 or vendor lookup (blank if not found) |
| Notes | Text | From Step 3 — always append `[Subject: …]` |
| Source File | Files & Media | Google Drive URL from Step 5a (blank if no attachment) |
| Calendar Event ID | Text | Leave blank — filled in Step 6 after calendar event is created |
| Last Synced | Date | Write today's date after every successful log or update to this row |

**Source is not a Notion property.** The extracted vendor name feeds the Bill title and the Vendor relation — it does not map to any standalone field. After creating the row, link it to the Vendor record by adding the new row to the Vendor's "Tracker Entries" relation.

**Payment Method and Card Used are not Household Tracker fields.** They live in the Payments database and are filled only on payment confirmation — do not set them here.

---

## Step 5c — Medical cross-link

If the Vendor resolved in Step 2B has `Category = Medical`: read `context/medical-crosslink.md` and
execute Steps MC1–MC4 against the row just created in Step 5b. Skip entirely for any other vendor
category.

---

## Step 6 — Create calendar reminder

**For Payment, Reminder, Renewal, Form / Admin:**
- Create a single event on the due date on the appropriate sub-calendar
- Title: `[Type]: [Source] — [Amount if applicable]`
- Description: include Payment Link if found; include UEN / PayNow if found; include a note to check Notion for full details
- Reminder FIRST_REMINDER_DAYS days before; second reminder SECOND_REMINDER_DAYS days before
- Write the returned Google Calendar event ID to the `Calendar Event ID` field on the Household Tracker row. Write today's date to `Last Synced` on the same row.
- Confirm: `↩ Calendar event created: [date]`

**For Receipt:** no calendar event. Skip. Write today's date to `Last Synced` on the Household Tracker row.

**For Schedule Change:** update the existing recurring series on the relevant sub-calendar. No new reminder. Write today's date to `Last Synced` on the Household Tracker row.

**For Schedule (new recurring class or event):**
1. Query SCHEDULE_DATABASE_URL for an existing row where Activity matches (fuzzy, case-insensitive).
   - **Match found:** activity already in Schedule. Use the existing row — skip to step 3, write event ID back to that row at step 4b.
   - **No match:** new activity. Proceed to step 2.
2. Present extracted details to client for confirmation:
   `New schedule to add — [Activity]: [Days/times], [Venue if stated], [Start–End dates if stated]. Add to calendar?`
   Wait for client confirmation. Do not create series until confirmed.
   (Automated 5am scan: flag for client review instead — `⚠ Schedule item found — requires confirmation before calendar entry is created: [Activity], [Days/times]. Reply to confirm.`)
3. On confirmation: create a recurring calendar series on the appropriate sub-calendar (CALENDAR_KIDS for a child's activity, CALENDAR_FAMILY for a family event).
   - Title: `[Activity name]`
   - Recurrence: match the extracted pattern (weekly on [day], etc.)
   - Start/end dates: use extracted term bounds if stated; leave open-ended if not
   - Description: include venue, any notes (coach, group, level)
   - No payment reminders — this is a schedule entry only
4a. If new activity: create a row in SCHEDULE_DATABASE (Activity, Child if identifiable, Day, Start Time, End Time, Location, Recurrence, Status = Active). Write the returned calendar event ID to `Calendar Event ID`. Write today's date to `Last Synced`.
4b. If existing Schedule row matched: write the returned calendar event ID to `Calendar Event ID` on that row. Write today's date to `Last Synced`.
5. Confirm: `Added to calendar: [Activity] — [Days/times], starting [date][, ending [date] if bounded].`

**For automated 5am scan:** Schedule type items cannot be confirmed automatically. Flag them for client review: `⚠ Schedule item found — requires confirmation before calendar entry is created: [Activity], [Days/times]. Reply to confirm.`

---

## Step 7 — Confirm

**Triggered mode** (client is present in chat):
One line per item:
`Logged: [Type] | [Source] | [Amount or N/A] | Due [date] | [Reminder dates or "No reminder"]`

For scan mode triggered manually ("check my email"), lead with:
`Scanned inbox — [n] items found, [n] logged, [n] duplicates skipped.`
Then one line per item.

**Automated 5am scan:**
No chat output. Notion is the record. Items appear in NOTION_DATABASE when the client checks.

If anything was unclear on any item: `⚠ [What was unclear]`

---

## Payment Confirmation

**Triggered by:** client saying "paid [Source]", "I paid the [bill]", or a payment confirmation email arriving.

**Steps:**

1. Identify the matching **Household Tracker** row by Source (and amount or due date if ambiguous).

2. If triggered by the client directly, ask:
   `How did you pay — cash, bank transfer, or card? If card, which one?`
   If triggered by a payment confirmation email, extract payment method and date from the email if stated.

3. Update the **Household Tracker** row:
   - Status → Paid

4. Create a new row in the **Payments** database. Use these exact property names:

| Notion Property | Type | Value |
|---|---|---|
| Payment ID | Title | [Vendor canonical name] — [YYYY-MM-DD] e.g. "SP Group — 2026-06-15" |
| Bill | Relation | Link to the Household Tracker row identified in Step 1 |
| Date Paid | Date | Date from confirmation email, or today's date if not stated |
| Amount Paid | Number | From confirmation email or Household Tracker row |
| Payment Method | Select | Credit Card / Debit Card / Cash / Bank Transfer / PayNow / Other |
| Card Used | Text | Card name e.g. "DBS Altitude Visa" — leave blank if not card payment |
| Paid By | Relation | Link to the relevant member's row in Household Members |
| Source | Select | Email confirmation |
| Notes | Text | Leave blank unless there is a discrepancy to note |

5. If POINTS_TRACKING_OPT_IN=true and Payment Method is Credit Card:
   Flag for points tracker: `[Card Used] | [Source] | [Amount Paid] | [Date Paid]`

6. Confirm: `Updated: [Source] — marked Paid via [Payment Method][, [Card Used] if applicable]. Payment logged.`

---

## Edge cases

- **Multiple items in one email** — one Notion row per item, one confirmation line per item
- **No due date on a Payment or Renewal** — do not log: `⚠ No due date found for [Source] — please confirm and reshare`
- **Receipt** — log as Payment with Status: Paid, no calendar reminder, skip payment confirmation prompt
- **Unreadable attachment** — do not log: `⚠ Attachment unreadable — please reshare or paste the text`
- **Reminder with no original entry found** — log as Payment (not Reminder) and note: `⚠ Reminder received but no prior entry found — logged as new Payment`
