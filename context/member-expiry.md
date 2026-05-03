# Member Expiry Check — Shared Utility

Runs as part of the daily 5:30am scan. Checks the household members table for upcoming document expiries and generates renewal reminders where needed.

---

## Variables

| Variable | Description |
|---|---|
| MEMBERS_DATABASE | Notion database name for household members |
| NOTION_DATABASE | Bill/deadline tracker — renewal reminders logged here |
| CALENDAR_NAME | Calendar for renewal reminder events |
| ID_EXPIRY_REMINDER_DAYS | Days before expiry to generate first reminder (default: 60) |
| SECOND_REMINDER_DAYS | Days before expiry to generate second reminder (default: 2) |

---

## Step E1 — Query members table

Open MEMBERS_DATABASE in Notion.
Retrieve all rows where any of the following date fields are set:
- ID Expiry
- Work Permit Expiry

For each row, check whether the expiry date falls within ID_EXPIRY_REMINDER_DAYS from today.

---

## Step E2 — Check for existing reminder

Before creating a new reminder, check NOTION_DATABASE for an existing row where:
- Source matches `[Member Name] — [Document type]` (e.g. "Maria Santos — Work Permit")
- Due Date matches the expiry date
- Status is Pending

If a reminder already exists: skip. Do not duplicate.

---

## Step E3 — Log renewal reminder to Notion

For each expiring document with no existing reminder, create a row in NOTION_DATABASE:

| Field | Value |
|---|---|
| Type | Renewal |
| Source | [Member Name] — [Document type] |
| Amount | Leave blank |
| Due Date | Expiry date |
| Recurrence | One-off |
| Action Required | Renew [document type] for [Member Name] before [expiry date] |
| Status | Pending |
| Notes | Role: [Member role]. Expiry: [date]. |

---

## Step E4 — Create calendar reminder

Open CALENDAR_FAMILY (default) or CALENDAR_HOUSEHOLD if the member is a Helper.
Create an event on the expiry date:
- Title: `Renewal Due: [Member Name] — [Document type]`
- Reminder ID_EXPIRY_REMINDER_DAYS days before
- Second reminder SECOND_REMINDER_DAYS days before

---

## Step E5 — Confirm

This step runs silently during the automated 5:30am scan. Reminders appear in Notion and calendar.

If run manually, output one line per reminder created:
`Reminder set: [Member Name] — [Document type] | Expires [date] | Reminders on [dates]`
