# Email Intake Workflow — Context & Instructions

Runs automatically at 5:30am daily via scheduled task. Can also be triggered manually by the client forwarding or pasting an email, or saying "check my email."

---

## Variables

Read from variables.md before executing.

| Variable | Description |
|---|---|
| NOTION_DATABASE | Name of the bill/deadline tracker database in Notion |
| VENDOR_DATABASE | Name of the vendor table in Notion |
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

---

## Mode detection

| Trigger | Mode |
|---|---|
| Scheduled 5:30am run | Automatic scan — run Step 0, output silently to Notion only |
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

## Step 1 — Parse input

Extract from the email:
- **Sender name and email address**
- **Subject line**
- **Email date received**
- **Body text**
- **Attachments** — if a PDF is attached, read it. Treat attachment content as primary; use body only to fill gaps.

If an attachment is unreadable or a key field is missing: do not log. Flag: `⚠ [filename] unreadable — please reshare or paste the text`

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

If a single email contains both a schedule and a payment (e.g. an enrolment confirmation with fees), treat as two separate items: one Schedule, one Payment. Process each independently through the remaining steps.

---

## Step 2B — Vendor lookup

For Payment, Reminder, Renewal, and Receipt types only.
Read context/vendor-lookup.md and execute the full vendor lookup against the extracted sender name.

- If match found: use canonical name and auto-filled fields. Proceed to Step 3.
- If partial match: surface to client for confirmation. Do not proceed until resolved.
- If no match: halt and flag unrecognised vendor. Do not proceed until resolved.

Skip for Form / Admin, Schedule, and Schedule Change types.

---

## Step 3 — Extract

Pull out remaining fields not already filled by vendor lookup. Leave blank if not present — do not guess.

- **Source** — from vendor lookup (canonical name) or extracted sender for non-vendor types
- **Amount** — figures only, include currency. Show raw text and formatted value: `$120.00 (extracted: "S$120.00")`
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
- Source matches the canonical Vendor Name **or** any Alias in the Vendor DB (case-insensitive, fuzzy — allow minor variation in how the sender name is formatted versus the canonical name)

This cross-channel check catches cases where the same invoice was already logged via a WhatsApp screenshot — the vendor name extracted from the image may differ slightly from the email sender but both resolve to the same Vendor DB entry.

**If no match:** proceed to Step 5.

**If a match is found:** check the subject line and body for reminder signals:
- Keywords: "reminder", "follow-up", "second notice", "overdue", "final notice", "payment due", "outstanding"

  - **Reminder signals present:** classify as Type: Reminder. In Notes, append: `Reminder for invoice logged [original due date] — ref: [Source]`. Proceed to Step 5.
  - **No reminder signals:** true duplicate — skip logging. Flag: `⚠ Duplicate: [Source] due [date] already logged.`

---

## Step 5 — Log to Notion

For **Schedule** type: do not log to NOTION_DATABASE. Proceed directly to Step 6.

For all other types:

| Field | Value |
|---|---|
| Type | From Step 2 |
| Source | From Step 3 |
| Amount | From Step 3 (blank if not applicable) |
| Due Date | From Step 3 |
| Action Required | From Step 3 |
| Payment Link | From Step 3 (blank if not found) |
| UEN / PayNow | From Step 3 (blank if not found) |
| Payment Method | Leave blank — filled on payment confirmation |
| Card Used | Leave blank — filled on payment confirmation |
| Status | Pending (or Paid if type is Receipt) |
| Notes | From Step 3 |
| Calendar Event ID | Leave blank — filled in Step 6 after calendar event is created |

---

## Step 6 — Create calendar reminder

**For Payment, Reminder, Renewal, Form / Admin:**
- Create a single event on the due date on the appropriate sub-calendar
- Title: `[Type]: [Source] — [Amount if applicable]`
- Description: include Payment Link if found; include UEN / PayNow if found; include a note to check Notion for full details
- Reminder FIRST_REMINDER_DAYS days before; second reminder SECOND_REMINDER_DAYS days before
- Write the returned Google Calendar event ID back to the Notion row in the `Calendar Event ID` field
- Confirm: `↩ Calendar event created: [date]`

**For Receipt:** no calendar event. Skip.

**For Schedule Change:** update the existing recurring series on the relevant sub-calendar. No new reminder.

**For Schedule (new recurring class or event):**
1. Present extracted details to client for confirmation:
   `New schedule to add — [Activity]: [Days/times], [Venue if stated], [Start–End dates if stated]. Add to calendar?`
2. Wait for client confirmation. Do not create series until confirmed.
3. On confirmation: create a recurring calendar series on the appropriate sub-calendar (CALENDAR_KIDS for a child's activity, CALENDAR_FAMILY for a family event).
   - Title: `[Activity name]`
   - Recurrence: match the extracted pattern (weekly on [day], etc.)
   - Start/end dates: use extracted term bounds if stated; leave open-ended if not
   - Description: include venue, any notes (coach, group, level)
   - No payment reminders — this is a schedule entry only
4. Confirm: `Added to calendar: [Activity] — [Days/times], starting [date][, ending [date] if bounded].`

**For automated 5:30am scan:** Schedule type items cannot be confirmed automatically. Flag them for client review: `⚠ Schedule item found — requires confirmation before calendar entry is created: [Activity], [Days/times]. Reply to confirm.`

---

## Step 7 — Confirm

**Triggered mode** (client is present in chat):
One line per item:
`Logged: [Type] | [Source] | [Amount or N/A] | Due [date] | [Reminder dates or "No reminder"]`

For scan mode triggered manually ("check my email"), lead with:
`Scanned inbox — [n] items found, [n] logged, [n] duplicates skipped.`
Then one line per item.

**Automated 5:30am scan:**
No chat output. Notion is the record. Items appear in NOTION_DATABASE when the client checks.

If anything was unclear on any item: `⚠ [What was unclear]`

---

## Payment Confirmation

**Triggered by:** client saying "paid [Source]", "I paid the [bill]", or a payment confirmation email arriving.

**Steps:**

1. Identify the matching Notion row by Source (and amount or due date if ambiguous).

2. If triggered by the client directly, ask:
   `How did you pay — cash, bank transfer, or card? If card, which one?`
   If triggered by a payment confirmation email, extract payment method from the email if stated.

3. Update the Notion row:
   - Status → Paid
   - Payment Method → [method: Credit Card / Debit Card / Cash / Bank Transfer / PayNow / Other]
   - Card Used → [card name, e.g. "DBS Altitude Visa"] — leave blank if not card payment

4. If POINTS_TRACKING_OPT_IN=true and payment method is Credit Card:
   Flag for points tracker: `[Card Used] | [Source] | [Amount] | [Date paid]`
   This will be picked up by the Points & Miles module.

5. Confirm: `Updated: [Source] — marked Paid via [Payment Method][, [Card Used] if applicable].`

---

## Edge cases

- **Multiple items in one email** — one Notion row per item, one confirmation line per item
- **No due date on a Payment or Renewal** — do not log: `⚠ No due date found for [Source] — please confirm and reshare`
- **Receipt** — log as Payment with Status: Paid, no calendar reminder, skip payment confirmation prompt
- **Unreadable attachment** — do not log: `⚠ Attachment unreadable — please reshare or paste the text`
- **Reminder with no original entry found** — log as Payment (not Reminder) and note: `⚠ Reminder received but no prior entry found — logged as new Payment`
