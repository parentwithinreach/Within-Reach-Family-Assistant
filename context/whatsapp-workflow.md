# WhatsApp Workflow — Context & Instructions

This file is read at the start of every session. It tells Claude how to handle any WhatsApp content the client shares or pastes — no additional prompt is required from the client.

---

## What the client does

- **Screenshot or PDF** — shared directly from WhatsApp to Claude via the device share sheet
- **Text message** — copied from WhatsApp and pasted into Claude

That is the entire client action. Everything below runs automatically.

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
| FIRST_REMINDER_DAYS | Days before due date for first alert |
| SECOND_REMINDER_DAYS | Days before due date for second alert |
| DEFAULT_CURRENCY | ISO currency code for the household's home currency (e.g. SGD) |
| DRIVE_INVOICES_FOLDER | Google Drive folder ID where parsed attachments are filed |
| MEDICAL_DATABASE_URL | Collection URL for Medical Records — used by Step 6c when Vendor Category = Medical |

---

## Step 1 — Parse input

Accept either:
- An image (screenshot of a WhatsApp message or forwarded document)
- A PDF (invoice, bill, notice)
- Raw pasted text

Read all visible text before proceeding. If the image is unclear or key fields are unreadable, do not proceed: `⚠ Image unclear — please reshare or paste the text`

---

## Step 2 — Classify

Assign exactly one type:

| Type | When to use |
|---|---|
| **Payment** | Money owed with a due date (invoice, bill, fee) |
| **Reminder** | Follow-up or notice for an invoice already logged |
| **Renewal** | Subscription or service cycle coming up — payment triggered only when invoice arrives |
| **Form / Admin** | Submission deadline, paperwork, registration |
| **Schedule** | New class or event timetable establishing a recurring cadence (e.g. enrolment timetable, term schedule) |
| **Schedule Change** | Update, venue change, or cancellation to an existing schedule — no payment |

If a single message contains both a schedule and a payment (e.g. a term timetable with fees attached), treat it as two separate items: one Schedule, one Payment. Process each independently through the remaining steps.

---

## Step 3 — Vendor lookup

For Payment, Reminder, and Renewal types only.
Read context/vendor-lookup.md and execute the full vendor lookup against the extracted sender name.

- If match found: use canonical name and auto-filled fields. Proceed to Step 4.
- If partial match: surface to client for confirmation. Do not proceed until resolved.
- If no match: halt and flag unrecognised vendor. Do not proceed until resolved.

Skip this step for Form / Admin, Schedule, and Schedule Change types.

---

## Step 4 — Extract

Pull out remaining fields not already filled by vendor lookup. Leave blank if not present — do not guess.

- **Source** — from vendor lookup (canonical name) or extracted sender for non-vendor types
- **Amount** — numeric value only, no currency symbol. Show extracted text and parsed value: `120.00 (extracted: "S$120.00")`
- **Currency** — ISO code extracted from the amount symbol or text (e.g. S$ → SGD, US$ → USD, £ → GBP). If not stated in the document, use the vendor's Billing Currency from lookup. If still unknown, use DEFAULT_CURRENCY from variables.md.
- **Due date** — exact date if stated. Show raw text and converted date: `15 Jun 2026 (extracted: "payable by 15 June 2026")`. If relative ("next Friday"), convert using today's date.
- **Action required** — anything beyond payment
- **Notes** — anything relevant that does not fit the above

For **Schedule** type, extract instead:
- **Activity name** — the class or event name
- **Venue** — location if stated
- **Days and times** — full recurring pattern (e.g. "Tuesdays and Thursdays, 4:00–5:00pm")
- **Start date / End date** — term or series bounds if stated
- **Notes** — anything relevant (coach, group, level, etc.)

---

## Step 5 — Duplicate check

For **Schedule** type: skip this step. Proceed to Step 6.

For all other types: check NOTION_DATABASE for an existing row where **both** of the following match:
- Due Date matches (exact)
- Source matches the canonical Vendor Name **or** any Alias in the Vendors database (case-insensitive, fuzzy — allow minor OCR variation and abbreviation)

This cross-channel check catches cases where the same invoice arrived via WhatsApp screenshot and email — the extracted vendor name may differ slightly between channels but both resolve to the same Vendors entry.

**No match:** proceed to Step 6.

**Match found:** check for reminder signals in content — "reminder", "follow-up", "second notice", "overdue", "final notice", "outstanding":
- Signals present → classify as Reminder, note original entry in Notes, proceed to Step 6
- No signals → true duplicate: `⚠ Duplicate: [Source] due [date] already logged.` Stop.

---

## Step 6 — Log to Notion

For **Schedule** type: do not log to NOTION_DATABASE. Proceed directly to Step 7.

For all other types:

**6a — File original attachment to Google Drive (if applicable)**

If the input was a PDF or image (not plain pasted text):

1. Name the file using this format:
   `YYYY-MM-DD [Vendor Name] [Type][ Amount if present].[original extension]`
   - Date: use the invoice date if stated; otherwise today's date (YYYY-MM-DD)
   - Vendor Name: canonical name from vendor lookup
   - Type: Payment / Receipt / Renewal / Reminder / Form
   - Amount: include currency and value if present — e.g. `SGD 120.50`; omit if not applicable
   - Extension: .pdf, .jpg, or .png — match the original
   - Examples:
     - `2026-06-15 SP Group Payment SGD 120.50.pdf`
     - `2026-07-01 Great Eastern Insurance Renewal.pdf`
     - `2026-06-01 SAFRA Swimming Receipt SGD 85.00.jpg`

2. Upload to Google Drive via the managed Drive connector (`create_file`):
   - `title`: the formatted name from Step 1
   - `contentMimeType`: match the original file (application/pdf, image/jpeg, image/png)
   - Content — use whichever the connector received the shared file as:
     - `base64Content`: when the client shared it as a native attachment in the Claude app (the
       binary Claude already has in the conversation — no download URL needed, this is the normal
       case and the fix for the old "no download URL" gap below)
     - `textContent`: if it arrived as plain UTF-8 text
     - `disableConversionToGoogleType: true` — keep the original PDF/image type rather than
       converting to a Google Doc
   - `parentId`: DRIVE_INVOICES_FOLDER (from variables.md)
   - If the client instead pasted a URL to an externally-hosted file (a forwarded Drive/cloud link)
     rather than sharing the file itself: fetch that URL's content first, then upload the same way.
     If neither an attachment nor a fetchable URL is available: flag
     `⚠ Could not file [filename] to Drive — please reshare the file directly in this chat.`
3. **Verify the upload landed intact:** compare the `fileSize` returned by `create_file` against
   the known size of the original content Claude received. A mismatch means the archival copy in
   Drive may be corrupted or truncated — this does **not** affect the bill already being logged
   correctly (Claude already read and classified the content directly from the chat, before any
   Drive upload), it only means the *permanent record* in Drive may be unreliable. On mismatch, log
   `⚠ Drive archival copy of [filename] may be incomplete (expected [N] bytes, got [M]) — bill
   logged normally; reshare in chat if you need a reliable permanent copy.` Do not block or delay
   logging the bill over this — proceed to 6b regardless.
4. Save the returned Google Drive file ID/URL — used in 6b below

If the input was plain pasted text only: skip 6a. Source File will be blank in Notion.

---

**6b — Create Notion row**

Create a row in NOTION_DATABASE (Household Tracker). Use these exact property names — spelling and punctuation must match the schema exactly:

| Notion Property | Type | Value |
|---|---|---|
| Bill | Title | [Vendor canonical name] — [short descriptor], e.g. "SP Group — Jun electricity" |
| Type | Select | From Step 2 |
| Status | Select | Pending |
| Amount | Number | Numeric value only — no currency symbol. e.g. `120.50` |
| Currency | Select | ISO code from Step 4 — e.g. `SGD`, `USD`. Never blank: fall back to DEFAULT_CURRENCY |
| Due Date | Date | From Step 4 — YYYY-MM-DD |
| Action Required | Text | From Step 4 (blank if none) |
| Payment Link | URL | From vendor lookup (blank if not set) |
| UEN/PayNow | Text | From vendor lookup (blank if not set) |
| Notes | Text | From Step 4 |
| Source File | Files & Media | Google Drive URL from Step 6a (blank if plain text input) |
| Calendar Event ID | Text | Leave blank — filled in Step 7 after calendar event is created |
| Last Synced | Date | Write today's date after every successful log or update to this row |

**Source is not a Notion property.** The extracted vendor name feeds the Bill title and the Vendor relation — it does not map to any standalone field. After creating the row, link it to the Vendor record by adding the new row to the Vendor's "Tracker Entries" relation.

**Payment Method and Card Used are not Household Tracker fields.** They live in the Payments database and are filled only on payment confirmation — do not set them here.

---

## Step 6c — Medical cross-link

If the Vendor resolved in Step 3 has `Category = Medical`: read `context/medical-crosslink.md` and
execute Steps MC1–MC4 against the row just created in Step 6b. Skip entirely for any other vendor
category.

---

## Step 7 — Create calendar reminder

| Type | Calendar | Action |
|---|---|---|
| Payment, Renewal, Reminder | CALENDAR_KIDS or CALENDAR_HOUSEHOLD (based on vendor category) | Create single event on due date with reminders |
| Form / Admin | CALENDAR_KIDS (school-related) or CALENDAR_FAMILY | Create single event on due date with reminders |
| Schedule Change | Relevant sub-calendar | Update existing recurring series — no new reminder |
| Schedule | CALENDAR_KIDS (child's activity) or CALENDAR_FAMILY | See Schedule flow below |

**For Payment, Renewal, Reminder, Form / Admin:**
Event title: `[Type]: [Source] — [Amount if applicable]`
Event description: include Payment Link and UEN / PayNow if set; note to check Notion for full details.
Reminders: FIRST_REMINDER_DAYS days before, then SECOND_REMINDER_DAYS days before.

**For Schedule (new recurring class or event):**
1. Query SCHEDULE_DATABASE_URL for an existing row where Activity matches (fuzzy, case-insensitive).
   - **Match found:** this activity is already in Schedule. Note the existing row — skip to step 3 (create/update calendar series) and write the event ID back to the existing Schedule row at step 4b. Do not create a duplicate Schedule row.
   - **No match:** this is a new activity. Proceed to step 2.
2. Present extracted details to client for confirmation:
   `New schedule to add — [Activity]: [Days/times], [Venue if stated], [Start–End dates if stated]. Add to calendar?`
   Wait for client confirmation. Do not create series until confirmed.
3. On confirmation: create a recurring calendar series on the appropriate sub-calendar.
   - Title: `[Activity name]`
   - Recurrence: match the extracted pattern (weekly on [day], etc.)
   - Start/end dates: use extracted term bounds if stated; leave open-ended if not
   - Description: include venue, any notes (coach, group, level)
   - No payment reminder — this is a schedule entry only
4a. If this was a new activity (no existing Schedule row): create a row in SCHEDULE_DATABASE with fields extracted from the document (Activity, Child if identifiable, Day, Start Time, End Time, Location, Recurrence, Status = Active). Write the returned calendar event ID to the `Calendar Event ID` field. Write today's date to `Last Synced`.
4b. If this matched an existing Schedule row: write the returned calendar event ID to the existing row's `Calendar Event ID` field. Write today's date to `Last Synced`.
5. Confirm: `Added to calendar: [Activity] — [Days/times], starting [date][, ending [date] if bounded].`

**If Recurrence is set**, create the event as a recurring Google Calendar event using the appropriate RRULE. Do not create separate individual events.

| Recurrence value | RRULE |
|---|---|
| Weekly | `RRULE:FREQ=WEEKLY` |
| Fortnightly / Bi-weekly | `RRULE:FREQ=WEEKLY;INTERVAL=2` |
| Monthly | `RRULE:FREQ=MONTHLY` |
| Quarterly | `RRULE:FREQ=MONTHLY;INTERVAL=3` |
| Annual / Yearly | `RRULE:FREQ=YEARLY` |

Do not set an end date on the recurrence unless one is explicitly stated in the source. The recurring event repeats indefinitely.

**For Payment, Renewal, Reminder, Form / Admin** — after creating the event, write the returned Google Calendar event ID to the `Calendar Event ID` field on the Household Tracker row. Write today's date to `Last Synced` on the same row.

**For Schedule** — event ID and Last Synced are handled in steps 4a/4b above (Schedule row, not Household Tracker).

After creating the event, confirm: `↩ Recurring event created: [frequency] starting [date]`
For a one-off event, confirm: `↩ Calendar event created: [date]`

---

## Step 8 — Confirm

One line per item:
`Logged: [Type] | [Source] | [Amount or N/A] | Due [date] | [Reminder dates or "No reminder"]`

Flag any deviations or unclear fields on a separate line:
`⚠ [Issue]`

---

## Payment Confirmation

**Triggered by:** client saying "paid [Source]", "I paid the [bill]", or sharing a payment receipt screenshot.

**Steps:**

1. Identify the matching Household Tracker row by Source (and amount or due date if ambiguous).

2. Ask: `How did you pay — cash, bank transfer, or card? If card, which one?`
   If a receipt screenshot was shared, extract payment method and date from it if visible.

3. Update the **Household Tracker** row:
   - Status → Paid

4. Create a new row in the **Payments** database. Use these exact property names:

| Notion Property | Type | Value |
|---|---|---|
| Payment ID | Title | [Vendor canonical name] — [YYYY-MM-DD] e.g. "SP Group — 2026-06-15" |
| Bill | Relation | Link to the Household Tracker row identified in Step 1 |
| Date Paid | Date | Today's date (or date on receipt if shared) |
| Amount Paid | Number | From the Household Tracker row (or receipt if different) |
| Payment Method | Select | Credit Card / Debit Card / Cash / Bank Transfer / PayNow / Other |
| Card Used | Text | Card name e.g. "DBS Altitude Visa" — leave blank if not card payment |
| Paid By | Relation | Link to the sender's row in Household Members (see sender attribution below) |
| Source | Select | WA screenshot |
| Notes | Text | Leave blank unless there is a discrepancy to note |

5. If POINTS_TRACKING_OPT_IN=true and Payment Method is Credit Card:
   Flag for points tracker: `[Card Used] | [Source] | [Amount Paid] | [Date Paid]`

6. Confirm: `Updated: [Source] — marked Paid via [Payment Method][, [Card Used] if applicable]. Payment logged.`

**Sender attribution:** the sender of the screenshot is assumed to be the person who paid. Set Paid By to their Household Members row. If they are forwarding on behalf of someone else ("David paid this"), attribute to that person instead.

---

## When to set Status = `Needs Family Input`

**Before triggering this status**, run context/self-resolution.md in full (SR1–SR9). The assistant must attempt to answer its own question from existing Notion data before asking the client. Only set `Needs Family Input` if the full sweep cannot resolve the ambiguity.

Any step that cannot proceed due to missing or ambiguous information — after the sweep — should:

1. If the row has already been created in NOTION_DATABASE: write the specific question into `Question for Family`, set Status → `Needs Family Input`, and stop processing that row.
2. If the row has not yet been created (blocker hit before Step 6): create the partial row with whatever fields are available, write the question into `Question for Family`, and set Status → `Needs Family Input`.

Do not log incomplete data and do not guess missing values.

The row will surface in the Needs You view in Notion. The family answers in the `Question for Family` field and changes Status back to `Pending`. The 5am scheduled scan picks it up and completes the action (see Step 0B in email-workflow.md).

Common triggers:
- Partial vendor match unresolved
- Unrecognised vendor
- Missing due date on a Payment or Renewal
- Currency or amount ambiguity that cannot be resolved from the document
- Schedule confirmation pending

---

## Edge cases

- **Multiple items in one message** — one Notion row per item, one confirmation line per item
- **Unreadable image** — do not log: `⚠ Image unclear — please reshare or paste the text`
- **No due date on Payment or Renewal** — do not log: `⚠ No due date found for [Source] — please confirm and reshare`
