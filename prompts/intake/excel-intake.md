# Excel Intake — Household Data Parser
**Version:** v2
**Used during:** onboarding, when client has an existing household spreadsheet

---

## Data handling rule

This prompt handles TWO categories of data differently:

| Category | Data | Handling |
|---|---|---|
| **Non-sensitive** | Vendor names, amounts, activity schedules, pickup days | Parsed via Claude chat |
| **Sensitive** | IC numbers, DOBs, medical info, work permit details, contact numbers | Parsed locally — never through Claude chat |

Sensitive data goes directly from the client's Excel file into Notion. The operator enters it manually or via CSV import. It never appears in the Claude conversation.

---

## Before running

1. Ask the client to place their Excel file in the shared Google Drive folder
2. Open it on your screen — this is your reference document throughout the call
3. Identify which tabs or columns contain sensitive personal information
4. Set those aside — you will enter them directly into Notion after this step

---

## How to run (non-sensitive data only)

Share only the non-sensitive tabs or a sanitised export into Claude:
1. Export or copy only the vendor/bills and activity schedule data — no personal info columns
2. Share that into the Claude chat
3. Run the prompt below

---

## Prompt

```
I'm onboarding a new client and they've shared their household spreadsheet.
This file contains non-sensitive data only — vendor/bills information and activity schedules.

Read the entire file — all tabs and columns. Then do the following:

STEP 1 — VENDOR / BILLS DATA
Find any data that looks like regular bills, expenses, subscriptions, or vendor payments.
For each item, extract:
- Vendor name (as it appears in the file)
- Suggested canonical name (cleaned up, title case)
- Suggested aliases (any alternate names or abbreviations in the file)
- Amount
- Recurrence (monthly / quarterly / annual / per term / one-off)
- UEN or PayNow number if present
- Account number if present
- Which card they pay with if noted
- Notes

Output as a table ready to copy into the Notion Vendors database.
Flag any entries where the vendor name is ambiguous or incomplete.

STEP 2 — ACTIVITIES REFERENCE
Find any data that looks like a regular schedule, activity list, or timetable.
For each activity, extract:
- Child name
- Activity name
- Day(s)
- Time
- Location
- Items needed (if listed)
- Who does pickup (if listed)

Output as a table ready to enter directly into the Schedule database in Notion:
[Child] | [Activity] | [Day] | [Time] | [Location] | [Items] | [Pickup person]

STEP 3 — GAPS REPORT
List everything that could not be extracted or was ambiguous.
One line per gap, actionable.
Do not include anything that should be entered manually (personal information).
```

---

## After running

1. Review vendor output with client — correct names, add aliases
2. Copy the extracted vendor table into the Notion Vendors database
3. Enter activities directly into the Schedule database in Notion
4. Address gaps report verbally with client

---

## Sensitive data — enter directly into Notion

After the Claude step, open the Notion Household Members database and the client's Excel file side by side. Enter manually for each household member:

- Full name and role
- Date of birth
- IC / NRIC / FIN / passport number and expiry
- Contact number and email
- Emergency contact
- Medical notes (allergies, conditions, regular medications)
- Doctor / clinic
- Insurance policy number
- For helpers: work permit number, expiry date, agency

Do not paste this data into Claude at any point. The Excel file stays in the client's Google Drive folder as the source document.
