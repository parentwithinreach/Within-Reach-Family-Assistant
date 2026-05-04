# Excel Intake — Household Data Parser
**Version:** v1
**Used during:** onboarding, when client has an existing household spreadsheet

---

## Purpose

Reads a client-provided Excel or CSV file and extracts data into the three Notion databases and the household.md activities reference. Replaces manual data entry for clients who already have their household information organised in a spreadsheet.

---

## How to run

At the start of the onboarding call:
1. Ask the client to share their Excel file into the Claude chat
2. Type: `Parse this household spreadsheet for onboarding`
3. Claude reads the file and outputs structured data for each database
4. Review the output with the client, correct any mismatches, then import to Notion

---

## Prompt

```
I'm onboarding a new client and they've shared their existing household spreadsheet.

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
- Notes

Output as a table ready to copy into Notion Vendor Table.
Flag any entries where the vendor name is ambiguous or incomplete.

STEP 2 — HOUSEHOLD MEMBERS DATA
Find any data that looks like personal information for household members.
For each person, extract:
- Full name
- Role (parent / child / grandparent / helper / other — infer from context)
- Date of birth
- ID number (IC, NRIC, FIN, passport, work permit)
- ID expiry date
- Contact number
- Email
- Emergency contact
- Medical notes (allergies, conditions, medications)
- School or employer

Output as a table ready to copy into Notion Household Members table.
Flag any entries where the role is unclear or information is incomplete.

STEP 3 — ACTIVITIES REFERENCE
Find any data that looks like a regular schedule, activity list, or timetable.
For each activity, extract:
- Child name
- Activity name
- Day(s)
- Time
- Location
- Items needed (if listed)
- Who does pickup (if listed)

Output in the Activities Reference format from household.md:
[Child] | [Activity] | [Day] | [Time] | [Location] | [Items] | [Pickup person]

STEP 4 — GAPS REPORT
List everything that could not be extracted or was ambiguous:
- Missing fields that will need to be filled in manually
- Entries that need clarification from the client
- Data found in the spreadsheet that doesn't map to any of the three databases above

Keep the gaps report short — one line per gap, actionable.
```

---

## After running

1. Review the output with the client on screen share
2. Correct any mismatches (vendor names, aliases, roles)
3. Copy each table into the corresponding Notion database
4. Fill the activities reference into household.md
5. Address the gaps report — ask the client for missing information
6. Continue with the standard onboarding runbook from Step 7 onwards
