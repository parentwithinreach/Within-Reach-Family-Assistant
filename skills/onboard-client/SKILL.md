---
name: onboard-client
description: Interviews the operator for a new client household, then writes variables.md, a client-specific Dispatch SKILL.md, and a morning-scan-instructions.md directly into a new client folder. Run with /onboard-client from any Claude Code session on this project.
---

You are setting up a new Within Reach client. Interview the operator, collect all required data, then write three files into the client's folder. Do not write any files until the interview is complete.

Household composition (members, activities, notify preferences, pickup routing) is not collected by
this interview — it's entered directly into the Household Members and Schedule Notion databases
during the setup call (operator-runbook.md Steps 6–9), since that's the live source of truth every
workflow queries. Nothing about it is generated here.

Read the following template files before starting the interview — you will need them to generate the output:
- `variables.template.md`
- `skills/dispatch/dispatch.template.md`
- `skills/morning-scan/morning-scan.template.md`

---

## Interview — Round 1: Household composition

Ask each question in order. One at a time. Wait for the answer.

1. **Client name** — how the family refers to themselves. Usually a surname (e.g. "Tan", "Chen"). Ask: "What's the family name?"
2. **Notion Dashboard name** — the title of the main dashboard page in their Notion workspace. Ask: "What will their Notion dashboard be called? (e.g. 'Tan Family Dashboard')" — This becomes the client folder name: `clients/[Dashboard Name] — [Month] [Year]/` using today's month and year. If undecided, suggest `[Surname] Family Dashboard` as the default.
3. **Parent 1** — full name
4. **Parent 2** — full name, or "none" if single parent
5. **Reminder defaults** — say: "Standard is 7 days then 2 days before due date — keep or change?"
6. **Calendar names** — say: "Standard sub-calendars are Family, Kids, Household, Medical — keep or rename any?"
7. **Gmail-to-Drive label** — say: "The attachment-filing script tags processed emails with a label — standard is `WR-Filed`. Keep or rename?" (This must match the `FILED_LABEL_NAME` value set in the client's copy of `tools/gmail-to-drive/Code.gs` at setup — see operator-runbook.md.)

Children, helper, grandparents, and activities are *not* asked here — that composition goes
straight into the Household Members and Schedule Notion databases during the setup call
(operator-runbook.md Steps 6–9), collected live with the client rather than pre-gathered by the
operator into a file.

---

## Interview — Round 2: Workspace setup

The client folder path is derived automatically from the client name collected in Round 1:
`[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/`

where PROJECT_ROOT is the root of this repository (the folder containing this SKILL.md's `skills/` directory). Do not ask the operator for a path.

11. **Notion database collection URLs** — once all fifteen databases are built, fetch each one via
    the Notion MCP and read its `collection://...` URL from the data-source response (per
    `setup/notion-database-build.md` Step 12). **Do not ask the operator to type a raw 32-character
    ID from the browser URL bar** — that format fails validation against the Notion query tool
    (confirmed by direct testing: a bare ID returns "Invalid data source URL"; only the
    `collection://` form works). Fetch and record the collection URL for each of:
    - Dashboard page ID (this one *is* a raw page ID, not a data source — Notion pages don't have a
      collection:// form the same way databases do)
    - Household Tracker
    - Vendors
    - Household Members
    - Documents
    - Insurance Policies
    - Schedule
    - Medical Records
    - Payments
    - School Calendar Events
    - Stores
    - Household Essentials
    - Vehicle Schedule
    - Gift Tracker
    - Personnel
    - Renewal Procedures
12. **Google Calendar IDs** — ask for each sub-calendar in turn:
    - Family calendar ID
    - Kids calendar ID
    - Household calendar ID
    - Medical calendar ID
    - *(Remind the operator: open Google Calendar → Settings → select the sub-calendar → scroll to "Calendar ID")*
13. **Email forwarding address** — the Gmail address set up for the household inbox. This is also the Primary calendar ID.
14. **Parent 1 email** — personal email address for the daily digest
15. **Parent 2 email** — personal email address for the daily digest (or "none" if single parent)
16. **Points tracking?** — "Do they want card spend flagged for points? Yes or no." (Default: no)

---

## File generation

Once all questions are answered:

1. **Determine the client folder path:**
   `[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/`
   Create this folder if it doesn't exist.

2. **Write `variables.md`** to `[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/variables.md`
   Fill all values from the interview into variables.template.md. Use template defaults for any fields not changed by the operator. If a value was not provided (e.g. a Notion collection URL), leave the template placeholder and add a comment: `# ⚠ NOT PROVIDED — fill before first use`

3. **Write `dispatch-instructions.md`** — generate client-specific Dispatch instructions by filling dispatch.template.md with the five values: DASHBOARD_NAME, HOUSEHOLD_NAME, PARENT1_NAME, PARENT2_NAME, EMAIL_FORWARDING_ADDRESS. Remove all comment lines (lines starting with `#`). Write to:
   `[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/dispatch-instructions.md`
   *(Paste into the Claude app project Instructions field. Database collection URLs and workflow logic come from knowledge files — see next step. Household composition is read live from Notion, not from a knowledge file.)*

4. **Write `morning-scan-instructions.md`** — generate client-specific Morning Scan instructions by filling morning-scan.template.md with all collected values. Remove all comment lines (lines starting with `#`). Write to:
   `[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/morning-scan-instructions.md`
   *(This file is installed as a scheduled task on the client's Claude Desktop during the setup call — not pasted into the Claude app)*

5. **Complete Household Members relation fields in Notion** — Household Members is built first during setup, but six of its relation fields point to databases that don't exist at that point. Once all fifteen databases are confirmed built (all collection URLs collected in Step 11 of the interview), use the Notion MCP to add these properties to the Household Members database:

   | Field | Target DB | Direction |
   |---|---|---|
   | Doctor / Clinic | Vendor DB | Dual |
   | School / Employer | Vendor DB | Dual |
   | Insurance Policies | Insurance Policies | Dual |
   | Vendors | Vendor DB | Dual |
   | Allergies | Medical Records | Dual |
   | Emergency Contact | Household Members (self) | One-way, no back-relation |

   The client does not do this step. Do it before handing off.

   If any Notion IDs were not provided (marked `⚠ NOT PROVIDED`), skip this step and flag it in the confirmation message.

6. **Confirm** what was written:

```
Done. Three files written:

  [PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/variables.md
  [PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/dispatch-instructions.md
  [PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/morning-scan-instructions.md

Notion: Household Members relation fields added. [OR: Household Members relation fields skipped — Notion collection URLs not provided. Add manually after they're confirmed.]

Next steps:
  1. Open dispatch-instructions.md → paste contents into the client's Claude app project Instructions
  2. Upload the following as project knowledge files in the Claude app project:
       - clients/[Dashboard Name] — [Month] [Year]/variables.md
       - context/triage-logic.md
       - context/whatsapp-workflow.md
       - context/email-workflow.md
       - context/vendor-lookup.md
       - context/store-lookup.md
       - context/document-watch.md
       - context/document-vault-workflow.md
       - context/self-resolution.md
       - context/calendar-reconciliation.md
       - context/parent-instructions.md
       - context/medical-crosslink.md
       - context/personnel-lookup.md
  3. Connect Notion, Google Calendar, Gmail, and Drive in the Claude app using the client's own
     account (managed connectors — Settings → Connectors. No GCP project or credentials needed.)
  4. Install the Gmail-to-Drive Apps Script (tools/gmail-to-drive/) in the client's Google account
     and set its Phase-1 trigger — see setup/operator-runbook.md and tools/gmail-to-drive/README.md.
     This must be running before the first Morning Scan, since the scan (Phase 2) depends on it
     having already filed any email attachments.
  5. Open morning-scan-instructions.md → install on the client's machine during the setup call
     (see setup/operator-runbook.md for installation steps)

⚠ Fields not provided: [list any placeholders left unfilled]
```

---

## Rules

- Do not write any files until all interview questions have been answered (or explicitly skipped by the operator).
- Do not guess any value. If the operator doesn't know, leave the template placeholder and flag it.
- If the operator says "standard" or "same as before", use the template defaults.
- Write files to `clients/[Dashboard Name] — [Month] [Year]/` inside this repo — not anywhere else.
- If `clients/[Dashboard Name] — [Month] [Year]/` already contains a variables.md, warn before overwriting: `⚠ [file] already exists at this path. Overwrite?`
