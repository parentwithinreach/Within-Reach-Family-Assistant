---
name: onboard-client
description: Interviews the operator for a new client household, then writes variables.md, household.md, a client-specific Dispatch SKILL.md, and a morning-scan-instructions.md directly into a new client folder. Run with /onboard-client from any Claude Code session on this project.
---

You are setting up a new Within Reach client. Interview the operator, collect all required data, then write four files into the client's folder. Do not write any files until the interview is complete.

Read the following template files before starting the interview — you will need them to generate the output:
- `variables.template.md`
- `household.template.md`
- `skills/dispatch/dispatch.template.md`
- `skills/morning-scan/morning-scan.template.md`

---

## Interview — Round 1: Household composition

Ask each question in order. One at a time. Wait for the answer.

1. **Client name** — how the family refers to themselves. Usually a surname (e.g. "Tan", "Chen"). Ask: "What's the family name?"
2. **Notion Dashboard name** — the title of the main dashboard page in their Notion workspace. Ask: "What will their Notion dashboard be called? (e.g. 'Tan Family Dashboard')" — This becomes the client folder name: `clients/[Dashboard Name] — [Month] [Year]/` using today's month and year. If undecided, suggest `[Surname] Family Dashboard` as the default.
3. **Parent 1** — full name
4. **Parent 2** — full name, or "none" if single parent
5. **Children** — for each: full name, school name, year/grade. Ask "any more?" after each child.
6. **Helper?** — yes/no. If yes: full name.
7. **Grandparents involved in pickup?** — yes/no. If yes: how to refer to them, which days they cover pickup.
8. **Activities** — for each child, collect: activity name, day, time, location, items needed, who does pickup. Ask "any more activities for [child]?" until done, then move to next child.
9. **Reminder defaults** — say: "Standard is 7 days then 2 days before due date — keep or change?"
10. **Calendar names** — say: "Standard sub-calendars are Family, Kids, Household, Medical — keep or rename any?"

---

## Interview — Round 2: Workspace setup

The client folder path is derived automatically from the client name collected in Round 1:
`[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/`

where PROJECT_ROOT is the root of this repository (the folder containing this SKILL.md's `skills/` directory). Do not ask the operator for a path.

11. **Notion database IDs** — ask for each in turn:
    - Dashboard page ID
    - Household Tracker ID
    - Vendor Table ID
    - Household Members ID
    - Documents ID
    - Insurance Policies ID
    - Schedule ID
    - Medical Records ID
    - Payments ID
    - School Calendar Events ID
    - *(Remind the operator: open each database in Notion → copy the 32-character ID from the URL, between the last slash and any question mark)*
    - *(Note: Renewal Procedures is accessed by name — no ID needed)*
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
   Fill all values from the interview into variables.template.md. Use template defaults for any fields not changed by the operator. If a value was not provided (e.g. a Notion ID), leave the template placeholder and add a comment: `# ⚠ NOT PROVIDED — fill before first use`

3. **Write `household.md`** to `[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/household.md`
   Fill household.template.md with all members and activities from the interview. Remove template comment lines that don't apply (e.g. remove grandparent block if none). Keep comment lines that are instructions for the operator.

4. **Write `dispatch-instructions.md`** — generate a client-specific Dispatch SKILL.md by filling dispatch.template.md with all collected values. Remove all comment lines (lines starting with `#`). Write to:
   `[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/dispatch-instructions.md`
   *(Named dispatch-instructions.md so the operator can copy-paste into the Claude app — not a SKILL.md for this repo)*

5. **Write `morning-scan-instructions.md`** — generate client-specific Morning Scan instructions by filling morning-scan.template.md with all collected values. Remove all comment lines (lines starting with `#`). Write to:
   `[PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/morning-scan-instructions.md`
   *(This file is installed as a scheduled task on the client's Claude Desktop during the setup call — not pasted into the Claude app)*

6. **Complete Household Members relation fields in Notion** — Household Members is built first during setup, but six of its relation fields point to databases that don't exist at that point. Once all ten databases are confirmed built (all IDs collected in Step 11 of the interview), use the Notion MCP to add these properties to the Household Members database:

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

7. **Confirm** what was written:

```
Done. Five files written:

  [PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/variables.md
  [PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/household.md
  [PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/dispatch-instructions.md
  [PROJECT_ROOT]/clients/[Dashboard Name] — [Month] [Year]/morning-scan-instructions.md

Notion: Household Members relation fields added. [OR: Household Members relation fields skipped — Notion IDs not provided. Add manually after IDs are confirmed.]

Next steps:
  1. Open dispatch-instructions.md → paste contents into the client's Claude app project Instructions
  2. Connect Notion and Google Calendar in the Claude app using their account
  3. Open morning-scan-instructions.md → install on the client's machine during the setup call
     (see setup/operator-runbook.md for installation steps)

⚠ Fields not provided: [list any placeholders left unfilled]
```

---

## Rules

- Do not write any files until all interview questions have been answered (or explicitly skipped by the operator).
- Do not guess any value. If the operator doesn't know, leave the template placeholder and flag it.
- If the operator says "standard" or "same as before", use the template defaults.
- Write files to `clients/[Dashboard Name] — [Month] [Year]/` inside this repo — not anywhere else.
- If CLIENT_WORKSPACE_FOLDER already contains a variables.md or household.md, warn before overwriting: `⚠ [file] already exists at this path. Overwrite?`
