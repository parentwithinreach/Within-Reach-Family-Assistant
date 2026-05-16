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
| HOUSEHOLD_TRACKER_ID | Notion database ID — bill/deadline tracker |
| VENDOR_DATABASE_ID | Notion database ID — vendor table |
| CALENDAR_KIDS_ID | Google Calendar ID for children's activities and school |
| CALENDAR_FAMILY_ID | Google Calendar ID for family events |
| CALENDAR_HOUSEHOLD_ID | Google Calendar ID for household tasks |
| CALENDAR_MEDICAL_ID | Google Calendar ID for medical appointments |
| FIRST_REMINDER_DAYS | Days before due date for first alert |
| SECOND_REMINDER_DAYS | Days before due date for second alert |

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
| **Renewal** | Class, subscription, or school term cycle coming up |
| **Form / Admin** | Submission deadline, paperwork, registration |
| **Schedule Change** | Timing, venue, or cancellation update — no payment |

---

## Step 3 — Vendor lookup

For Payment, Reminder, and Renewal types only.
Read context/vendor-lookup.md and execute the full vendor lookup against the extracted sender name.

- If match found: use canonical name and auto-filled fields. Proceed to Step 4.
- If partial match: surface to client for confirmation before proceeding.
- If no match: log with Status=Needs Family Input and continue. Do not block the session.

Skip this step for Form / Admin and Schedule Change types.

---

## Step 4 — Extract

Pull out remaining fields not already filled by vendor lookup. Leave blank if not present — do not guess.

- **Source** — from vendor lookup (canonical name) or extracted sender for non-vendor types
- **Amount** — figures only, include currency. Show raw text and formatted value: `$120.00 (extracted: "S$120.00")`
- **Due date** — exact date if stated. Show raw text and converted date: `15 Jun 2026 (extracted: "payable by 15 June 2026")`. If relative ("next Friday"), convert using today's date.
- **Recurrence** — from vendor lookup if set, otherwise extract. Leave blank if not stated.
- **Action required** — anything beyond payment
- **Notes** — anything relevant that does not fit the above

---

## Step 5 — Duplicate check

Check Household Tracker (HOUSEHOLD_TRACKER_ID) for an existing row where **both** of the following match:
- Due Date matches (exact)
- Source matches the canonical Vendor Name **or** any Alias in the Vendor DB (case-insensitive, fuzzy — allow minor OCR variation and abbreviation)

This cross-channel check catches cases where the same invoice arrived via WhatsApp screenshot and email — the extracted vendor name may differ slightly between channels but both resolve to the same Vendor DB entry.

**No match:** proceed to Step 6.

**Match found:** check for reminder signals in content — "reminder", "follow-up", "second notice", "overdue", "final notice", "outstanding":
- Signals present → classify as Reminder, note original entry in Notes, proceed to Step 6
- No signals → true duplicate: `⚠ Duplicate: [Source] due [date] already logged.` Stop.

---

## Step 6 — Log to Household Tracker (HOUSEHOLD_TRACKER_ID)

| Field | Value |
|---|---|
| Type | From Step 2 |
| Source | From Step 4 |
| Amount | From Step 4 (blank if not applicable) |
| Due Date | From Step 4 |
| Recurrence | From Step 4 |
| Action Required | From Step 4 |
| Payment Link | From vendor lookup (blank if not set) |
| UEN / PayNow | From vendor lookup (blank if not set) |
| Payment Method | Leave blank |
| Card Used | Leave blank |
| Status | Pending |
| Notes | From Step 4 |

---

## Step 7 — Create calendar reminder

Choose calendar by vendor category, then create the event:

| Vendor category / content type | Calendar |
|---|---|
| School fee, activity fee, kids' admin, Form/Admin (school) | CALENDAR_KIDS_ID |
| Helper salary, levy, agency, helper insurance, household services | CALENDAR_HOUSEHOLD_ID |
| Medical bill, dental, clinic | CALENDAR_MEDICAL_ID |
| Utility, subscription, insurance (motor/home), government, shared household | CALENDAR_FAMILY_ID |
| Schedule Change | Relevant calendar — update or create event, no reminder |
| Form/Admin (non-school) | CALENDAR_FAMILY_ID |
| Fallback (category unclear) | CALENDAR_FAMILY_ID |

| Type | Reminder |
|---|---|
| Payment, Renewal, Reminder, Form/Admin | FIRST_REMINDER_DAYS days before + SECOND_REMINDER_DAYS days before |
| Schedule Change | No reminder — update calendar event only |

Event title: `[Type]: [Source] — [Amount if applicable]`
Event description: include Payment Link and UEN / PayNow if set.
Reminders: FIRST_REMINDER_DAYS days before, then SECOND_REMINDER_DAYS days before.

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

1. Identify the matching Notion row by Source (and amount or due date if ambiguous).

2. Ask: `How did you pay — cash, bank transfer, or card? If card, which one?`
   If a receipt screenshot was shared, extract payment method from it if visible.

3. Update the Notion row:
   - Status → Paid
   - Payment Method → [method: Credit Card / Debit Card / Cash / Bank Transfer / PayNow / Other]
   - Card Used → [card name, e.g. "DBS Altitude Visa"] — leave blank if not card payment

4. If POINTS_TRACKING_OPT_IN=true and payment method is Credit Card:
   Flag for points tracker: `[Card Used] | [Source] | [Amount] | [Date paid]`

5. Confirm: `Updated: [Source] — marked Paid via [Payment Method][, [Card Used] if applicable].`

**Sender attribution for receipts:** the sender of the screenshot is assumed to be the person who paid. If they are forwarding on behalf of someone else, they must say so explicitly: "David paid this." If no such statement is present, attribute payment to the sender.

---

## Edge cases

- **Multiple items in one message** — one Notion row per item, one confirmation line per item
- **Unreadable image** — do not log: `⚠ Image unclear — please reshare or paste the text`
- **No due date on Payment or Renewal** — do not log: `⚠ No due date found for [Source] — please confirm and reshare`
