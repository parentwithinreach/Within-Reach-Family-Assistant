# Member Expiry Check — Shared Utility

Runs as part of the daily 5am scan. Queries the Documents database for upcoming document expiries and generates a three-stage reminder sequence: 6 months out, 60 days out, and 2 days out.

Calendar event descriptions are populated from the Renewal Procedures database — update that database to change renewal links, steps, or processing times across all future events.

---

## Variables

| Variable | Description |
|---|---|
| DOCUMENTS_DATABASE | Notion database — one row per document |
| RENEWAL_PROCEDURES_DATABASE | Notion database — renewal instructions per document type, operator-maintained |
| NOTION_DATABASE | Household tracker — renewal reminders logged here |
| CALENDAR_FAMILY | For passports, IC, birth certificates, driving licences |
| CALENDAR_HOUSEHOLD | For work permits, employment passes, dependent passes |
| DOC_RENEWAL_LEAD_DAYS | Days before expiry for first calendar alert (default: 180) |
| ID_EXPIRY_REMINDER_DAYS | Days before expiry for Notion reminder row + second calendar alert (default: 60) |
| SECOND_REMINDER_DAYS | Days before expiry for final calendar alert (default: 2) |

---

## Calendar routing by document type

| Document Type | Calendar |
|---|---|
| Passport · IC/NRIC · Birth Certificate · Driving Licence | CALENDAR_FAMILY |
| Work Permit · Employment Pass · S Pass · Dependent's Pass · Long-Term Visit Pass · FIN | CALENDAR_HOUSEHOLD |
| Other | CALENDAR_FAMILY |

---

## Step E1 — Query Documents database

Before querying, compute the cutoff date: today + DOC_RENEWAL_LEAD_DAYS (default 180) days, as an ISO date (YYYY-MM-DD). This is the outer edge of the widest alert window — nothing expiring later than this needs an alert yet, so it never has to be read.

Query DOCUMENTS_DATABASE for rows matching all of:
- Status = Valid, AND
- Expiry Date is not empty, AND
- Expiry Date is on or before the cutoff date

This bounds the result set to documents that could need an alert, not to the size of the database — a 10,000-row database returns the same handful of matches as a 40-row one.

If the query response indicates more pages are available, fetch and append every subsequent page before treating the result set as complete. Never process only the first page and declare the scan done — the date filter keeps this set small today, but the guard has to hold on its own as the database grows, independent of the filter.

For each returned document, calculate days until expiry and classify into the matching window(s).
Each window is inclusive of its boundary — a document expiring in exactly N days counts as
"within N days":
- Within DOC_RENEWAL_LEAD_DAYS (180 days), i.e. days until expiry ≤ 180 — 6-month alert
- Within ID_EXPIRY_REMINDER_DAYS (60 days), i.e. days until expiry ≤ 60 — 60-day alert
- Within SECOND_REMINDER_DAYS (2 days), i.e. days until expiry ≤ 2 — final alert

---

## Step E2 — Fetch renewal procedure

⚠ **Guard:** If RENEWAL_PROCEDURES_DATABASE is blank in variables.md, skip this step entirely for all documents. Use the fallback description below for all calendar event descriptions. Do not halt or flag — proceed to Step E3.

For each document that requires an alert, look up its renewal procedure:

Open RENEWAL_PROCEDURES_DATABASE. Find the row where Document Type matches the document (e.g. "Work Permit — Singapore", "Passport — UK").

If a matching row is found, extract:
- Renewal URL
- Required Documents (checklist)
- Processing Time
- Issuing Authority
- Steps (numbered list)
- Notes (any warnings, seasonal delays, etc.)
- Last Updated date

If no matching row is found: use a fallback description — "Renewal procedure not on file. Contact operator to add."

Store this procedure block — it will be inserted into calendar event descriptions in Steps E3, E4, and E5.

---

## Step E3 — Check for existing reminders

For each document, check what has already been created to avoid duplicates.

**Notion row:** check NOTION_DATABASE for an existing row where Source matches `[Holder Name] — [Document Type] — [Country]` and Due Date matches the expiry date. If found, skip Notion logging.

**Calendar events:** check CALENDAR_FAMILY or CALENDAR_HOUSEHOLD for existing events titled with the document identifier. If a given stage's event already exists, skip that stage only — do not skip the others.

---

## Step E4 — Create 6-month calendar alert (DOC_RENEWAL_LEAD_DAYS)

For documents expiring within 180 days where the 6-month alert has not been created:

Open the appropriate calendar (from routing table above).
Create a calendar event on the date that is DOC_RENEWAL_LEAD_DAYS before expiry:

- **Title:** `Begin Renewal: [Document Type] — [Holder Name]`
- **Description:**
  ```
  [Country] [Document Type] for [Holder Name] expires [expiry date].
  Document number: [number].

  Begin renewal now — allow [Processing Time] for processing.

  RENEWAL PROCEDURE
  Authority: [Issuing Authority]
  Renew online: [Renewal URL]

  Required documents:
  [Required Documents — one item per line]

  Steps:
  [Steps — numbered list]

  [Notes — if present]

  Last updated: [Last Updated date]
  ```

This event has no additional reminder — it IS the reminder.

---

## Step E5 — Log Notion renewal reminder and create 60-day calendar alert

For documents expiring within ID_EXPIRY_REMINDER_DAYS (60 days):

**Log to NOTION_DATABASE** (if not already logged):

| Field | Value |
|---|---|
| Type | Renewal |
| Source | [Holder Name] — [Document Type] — [Country] |
| Amount | Leave blank |
| Due Date | Expiry date |
| Recurrence | One-off |
| Action Required | Renew [Document Type] for [Holder Name] before [expiry date] |
| Status | Pending |
| Notes | Document number: [number]. Role: [role]. Issuing authority: [country]. |

**Create 60-day calendar alert:**
Open the appropriate calendar.
Create a calendar event on the date that is ID_EXPIRY_REMINDER_DAYS before expiry:

- **Title:** `Renewal Due: [Document Type] — [Holder Name]`
- **Description:**
  ```
  Expires [expiry date]. 60 days remaining.
  Document number: [number].

  RENEWAL PROCEDURE
  Authority: [Issuing Authority]
  Renew online: [Renewal URL]

  Required documents:
  [Required Documents — one item per line]

  Steps:
  [Steps — numbered list]

  [Notes — if present]

  Last updated: [Last Updated date]
  ```

---

## Step E6 — Create 2-day final calendar alert

For documents where days until expiry ≤ SECOND_REMINDER_DAYS (2 days) and the final alert has not been created:

Open the appropriate calendar.
Create a calendar event on the date that is SECOND_REMINDER_DAYS before expiry:

- **Title:** `URGENT — Expires in 2 Days: [Document Type] — [Holder Name]`
- **Description:**
  ```
  [Document Type] for [Holder Name] expires [expiry date].
  Document number: [number].

  RENEWAL PROCEDURE
  Authority: [Issuing Authority]
  Renew online: [Renewal URL]

  Required documents:
  [Required Documents — one item per line]

  Steps:
  [Steps — numbered list]

  [Notes — if present]

  Last updated: [Last Updated date]
  ```

---

## Step E7 — Confirm

Automated 5:30am scan runs silently. All alerts appear in Notion and calendar.

If run manually, output one line per document processed:
`[Holder Name] — [Document Type] ([Country]) | Expires [date] | Alerts: [list of dates created]`

If no documents require action: `Document check complete — no new alerts.`
