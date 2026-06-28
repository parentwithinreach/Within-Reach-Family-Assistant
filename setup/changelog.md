# Changelog — Within Reach Family Assistant

---

## 2026-06-28 (session 9)

### Fix payment confirmation — was writing to wrong database

**Problem:** The payment confirmation section in both intake workflows told the assistant to update the Household Tracker row with `Payment Method` and `Card Used`. Those fields don't exist in Household Tracker — they live in the Payments database. The workflow even stated this explicitly one paragraph earlier, then contradicted itself. The result: every payment confirmation would either silently fail to record method/card, or write to non-existent fields.

**Root cause:** The Payments database was added after the payment confirmation flow was originally written. The flow was never updated to use it.

**Changes:**
- `context/whatsapp-workflow.md` — Payment Confirmation rewritten. Now: (1) updates Household Tracker row Status → Paid, then (2) creates a new Payments row with Payment ID (title), Bill (relation to HT row), Date Paid, Amount Paid, Payment Method, Card Used, Paid By (relation to Household Members), Source = "WA screenshot". Sender attribution note updated.
- `context/email-workflow.md` — same fix applied. Source value set to "Email confirmation". Date Paid extracted from confirmation email if present.

---

## 2026-06-28 (sessions 7–8)

### 1. Data/logic separation — household data moved from markdown to Notion

**Problem:** `household.md` was a per-client data file containing hardcoded member names, pickup assignments, and activities. This meant every new client needed a custom-generated `household.md`, and the live data in Notion and the file could drift out of sync. The same data was being maintained in two places.

**Root cause:** The original design predated the Notion databases. When Household Members and Schedule were built in Notion, household.md was never updated to reflect that the data had moved.

**Changes:**
- `household.md` — full rewrite. All hardcoded Lim family data removed. Now a universal query guide (same for all clients, checked into the repo): teaches the assistant how to query the Household Members and Schedule databases, which fields to use, and how to route pickup and notifications. Never generated per client.
- `CLAUDE.md` — Step 2 updated: household.md is described as "a universal query guide checked into the repo. If it does not exist, something is wrong with the installation — flag it and stop." Removed fallback to `household.template.md`.
- `setup/operator-project-instructions.md` — Artifact 2 (per-client `household.md` generation) removed. Artifact count corrected from 4 to 3. Upload list updated: `household.template.md` noted as no longer used.
- `setup/onboarding-guide.md` — Step 4 rewritten: operators now populate Household Members and Schedule in Notion directly rather than copying and filling a template file.

---

### 2. Naming consistency — "Vendors" and "Household Members" standardised across all files

**Problem:** The Vendors database was referred to as "Vendor DB", "vendor table", "Vendor Table", and "Vendors" inconsistently across 8+ files. Household Members was similarly inconsistent. This caused query mismatches and confusion when cross-referencing files.

**Changes (replace_all across every active file):**
- `context/vendor-lookup.md` — "vendor table" → "Vendors database"
- `context/whatsapp-workflow.md` — "Vendor DB" → "Vendors" (2 instances)
- `context/email-workflow.md` — "Vendor DB" → "Vendors database" (2 instances)
- `setup/operator-runbook.md` — "Vendor DB" / "Vendor Table" → "Vendors" throughout
- `setup/client-brief.md` — "vendor table" → "Vendors database"
- `setup/notion-database-build.md` — "Vendor DB" → "Vendors" throughout
- `household.md` — `Emergency Contact` field type corrected from Text to Relation → Household Members (matching live Notion schema)
- `setup/changelog.md` — intentionally not changed (historical record; old names document past state)

---

### 3. Add Google Drive filing steps to intake workflows

**Changes:**
- `context/whatsapp-workflow.md` — Step 6a added: before creating a Notion row, file the original attachment to DRIVE_INVOICES_FOLDER with naming convention `YYYY-MM-DD [Vendor Name] [Type][ Amount].[ext]`. Google Drive URL saved and written to Notion row in Step 6b.
- `context/email-workflow.md` — Step 5a added: same filing logic for email attachments. Step 5b (Notion row) updated to include `Source File` field pointing to the Drive URL.

---

### 4. Add guard for missing RENEWAL_PROCEDURES_DATABASE

**Changes:**
- `context/member-expiry.md` — Step E2 now checks if `RENEWAL_PROCEDURES_DATABASE` is blank before querying. If blank: skips lookup, uses a fallback description, does not halt.
- `variables.md` — `RENEWAL_PROCEDURES_DATABASE` and `RENEWAL_PROCEDURES_DATABASE_URL` declared as empty variables (previously existed only as a comment — the guard check couldn't evaluate a comment).
- `variables.template.md` — same: variable declared explicitly with explanation.

---

### 5. Four additional Notion databases discovered and documented

**Problem:** The Lim demo workspace contained 14 databases but the runbook, variables, and build guide only covered 10. Stores, Household Essentials, Vehicle Schedule, and Gift Tracker existed in Notion but were undocumented.

**Changes:**
- `setup/notion-databases.md` — **new file**. Single source of truth for all 14 database schemas, build order, and dependency map. Replaces the inline schemas previously scattered across `operator-runbook.md` and `notion-database-build.md`. Schemas for all 4 new databases fetched from live Notion MCP. Build order accounts for all Relation field dependencies.
- `variables.md` — all 4 new databases added with exact collection URLs from Notion.
- `variables.template.md` — all 4 new databases added with blank `_URL` slots.

---

### 6. Onboarding flow corrections

**Problem:** Several steps in the runbook and onboarding agent described the wrong approach for Notion connection, the Gmail forwarding address, and the interview questions.

**Changes — `setup/operator-runbook.md`:**
- **Step 3 (credentials) — Notion:** removed manual API key / notion.so/my-integrations approach. Now instructs connecting Notion MCP via Claude Desktop → Settings → Connectors (OAuth). No API key required; the connector handles authentication.
- **Step 4 (forwarding inbox):** rewritten. The forwarding inbox is the client's existing personal Gmail account — not a new `.withinreach@gmail.com` address. Must be confirmed with the client before the call and added to `EMAIL_FORWARDING_ADDRESS` in variables.md pre-call.
- **Step 5 (database build):** updated to say the onboarding assistant builds all 14 databases via Notion MCP. References `setup/notion-databases.md` for schemas. Count updated from 10 to 14.
- **Step 6 (Excel intake), item 7:** "Copy activities reference into household.md" → "Add activities to the Schedule database in Notion."
- **Step 7 (household.md):** entire "Complete household.md" section replaced with "Populate Household Members and Schedule in Notion." Instructions now match the Notion database fields directly.
- **Post-onboarding checklist:** "household.md fully completed including all activities" removed. Replaced with: Household Members populated, Schedule populated, all 14 databases built.

**Changes — `setup/operator-project-instructions.md`:**
- **Round 1:** reduced from 9 questions to exactly 7: Family surname, Notion Dashboard name, number of parents, number of children, number of grandparents, number of great-grandparents, number of helpers/household staff. Individual member names, activities, reminder defaults, and calendar names removed. Note added: calendar sub-calendar names are standard and set up by operator before the call.
- **Round 2:** email forwarding address question removed (collected pre-call, not during the interview). Points tracking opt-in question removed.

---

### 7. gmail-attachment-reader setup documentation

**Changes — `tools/gmail-attachment-reader/README.md`:**
- **Step 0 added:** confirm Node.js 18+ is installed before running any setup commands.
- **Step 2b added:** add the client's Gmail address as a GCP test user (APIs & Services → OAuth consent screen → Test users) before running `auth-setup.mjs`. Without this step the OAuth flow fails with "access blocked" for apps in Testing mode.
- Auth step reworded: "sign in as the client's Gmail account" (not "household forwarding inbox" — the inbox is the client's personal email, not a separate account).

---

## 2026-06-26 (session 6)

### Household Members relation fields built by onboarding agent, not manually

**Problem:** The six Household Members relation fields that can only be added after all 10 databases exist were documented with a note for the operator to "go back and add them." The client or operator shouldn't have to remember to do this.

**Changes:**
- `setup/notion-database-build.md` — replaced the note with an explicit "Step 11 — Complete Household Members relation fields" section, with a field table and a clear statement that this is run by the onboarding agent.
- `skills/onboard-client/SKILL.md` — added Step 6 (between file generation and confirmation): agent adds the six relation fields to Household Members via Notion MCP once all IDs are confirmed. Step skipped with a flag if IDs are missing. Confirmation message updated to reflect this step.

---

## 2026-06-25 (session 5)

### Add dual relation fields to Household Members

**Problem:** Several Household Members fields were either text (no live link to source data) or absent entirely. Where the target data lives in another database, these should be two-way relations so both sides stay connected.

**Changes:**
- `setup/notion-database-build.md` + `setup/operator-runbook.md` — Household Members schema updated. Six fields converted from text or added as explicit dual relations:

| Field | Type | Links to | Notes |
|---|---|---|---|
| Emergency Contact | Relation (dual) | Household Members (self) | Emergency contact is another member in the same DB |
| Doctor / Clinic | Relation (dual) | Vendor DB | Preferred clinic/doctor for this member |
| School / Employer | Relation (dual) | Vendor DB | School (for children) or employer (for helpers/adults) |
| Insurance Policies | Relation (dual) | Insurance Policies | Other side: "Insured" on Insurance Policies |
| Vendors | Relation (dual) | Vendor DB | Other side: "Members Linked" on Vendor DB |
| Allergies | Relation (dual) | Medical Records | Links to allergy-related medical record entries |

- Back-relations list on Household Members trimmed to only those that auto-create from other DBs and are not covered by the above forward relations.

---

## 2026-06-25 (session 5)

### Add dual relation fields to Household Members

**Changes:**
- `setup/notion-database-build.md` + `setup/operator-runbook.md` — Household Members updated to replace bare text fields with proper relation fields:

  | Field | Was | Now |
  |---|---|---|
  | Emergency Contact | Text | Relation → Household Members (self), one-way |
  | Doctor / Clinic | (missing) | Relation → Vendor DB, dual |
  | School / Employer | (missing) | Relation → Vendor DB, dual |
  | Insurance Policies | (missing) | Relation → Insurance Policies, dual |
  | Vendors | Back-relation note only | Relation → Vendor DB, dual |
  | Allergies | Text | Relation → Medical Records, dual |

- `setup/notion-database-build.md` — Vendor DB back-relations updated to include "Doctor/Clinic Members" and "School/Employer Members" (auto-created when Household Members relations are built).
- `setup/notion-database-build.md` + `setup/operator-runbook.md` — Medical Records description updated: no longer states "Links to Household Members" (Member relation was removed in session 4). Added back-relations note: "Allergies (← Household Members)".

---

## 2026-06-25 (session 4)

### Schema corrections — Household Members and Medical Records

**Changes:**
- `setup/notion-database-build.md` + `setup/operator-runbook.md`:
  - **Household Members** — added `Allergies` (Text) and `Dietary Preferences` (Text) fields. Moved allergies out of the `Medical Notes` catch-all so it can be surfaced cleanly by the agent. `Medical Notes` description updated to: conditions, regular medications.
  - **Medical Records** — removed `Member` (Relation → Household Members). This field was previously named `Patient` and renamed to `Member` in session 3 to match the live DB. Removed entirely here — redundant because the household member is already implied by the record title and accessible via the back-relation on Household Members. Removed from both the build guide and runbook.

---

## 2026-06-25 (session 3)

### 1. Add database views to build instructions

**Problem:** `notion-database-build.md` documented schemas only. There were no instructions for creating the filtered view tabs inside each database — the tabs a client sees when they open a database directly (e.g. "Pending", "Expiring Soon", "By Child"). Without these, a new client's databases are built with a single default table view and no useful filters.

**Changes:**
- `setup/notion-database-build.md` — Added a "Views to create" table after each database schema. Covers all 10 databases. Each table specifies: view name, type (Table or Calendar), filter, sort, and group. Views are derived from the live Lim demo workspace schemas, the morning scan workflow, and the dashboard inline view filters already documented.

  Views added per database:
  - **Household Members:** All Members, By Role, Children, Helpers, Parents
  - **Vendor DB:** All Vendors, Active, By Category, Schools, Medical, Insurance, Helper Agencies
  - **Documents:** All Documents, Valid, Expiring Soon, Expired, Needs Input, By Holder
  - **Renewal Procedures:** All Procedures
  - **Household Tracker:** All Items, Pending, Due This Week, Needs Input, Paid, Calendar, Recurring
  - **Insurance Policies:** All Policies, Active, Renewing Soon, By Coverage Type, By Insured, Needs Input, Lapsed/Cancelled
  - **Schedule:** All Activities, Active, By Child, By Day, Calendar, Needs Input
  - **Medical Records:** All Records, Follow-ups Pending, Insurance Pending, Needs Input, By Member
  - **Payments:** All Payments, This Month, By Card, By Method
  - **School Calendar Events:** All Events, Upcoming, Terms & Holidays, Exams & Key Dates, By School

- `setup/operator-runbook.md` — Added instruction at end of Step 5 directing operator to create views from the build guide after all schemas are built.

---

### 2. Reconcile schemas in build guide and runbook against live databases

**Problem:** `notion-database-build.md` and the inline schemas in `operator-runbook.md` Step 5 had accumulated drift from the live Lim demo workspace. Schemas were verified against all 9 live databases via Notion MCP on 2026-06-25.

**Key discrepancies fixed:**

| Database | Issue | Fix |
|---|---|---|
| Household Tracker | Title field named "Source" | Renamed to "Bill" (matches live DB) |
| Household Tracker | Type missing "Receipt"; had "Schedule Change" (not in live DB) | Corrected |
| Household Tracker | Status missing "Needs Family Input"; Recurrence missing Weekly, Fortnightly, Quarterly | Added |
| Household Tracker | Missing Question for Family, Calendar Event ID, Last Synced | Added |
| Vendor DB | Category missing "Helper Agency"; Recurrence missing Weekly, Fortnightly | Added |
| Vendor DB | Missing Address, Website, Expected Document Type, CCAs, Form Teacher, Subject Teachers, Principal | Added |
| Household Members | Had "Doctor/Clinic", "Insurance Policy", "School/Employer" (text) — not in live DB | Removed |
| Household Members | Missing Color, Notify, Off Days, Pickup Days, Departure Lead Time, Calendar Event IDs, Last Synced | Added |
| Documents | Document Type missing Employment Pass, S Pass, Dependent Pass, LTVP, FIN, Insurance Policy, Tenancy Agreement, Enrolment Letter, Service Contract | Added |
| Documents | Status missing "Needs Family Input" | Added |
| Documents | Missing Google Drive Link, Question for Family, Calendar Event IDs, Last Synced | Added |
| Medical Records | Relation field named "Patient" | Renamed to "Member" (matches live DB) |

**Files changed:**
- `setup/notion-database-build.md` — schemas rewritten throughout to match live databases. Back-relations noted explicitly so operators know which fields auto-create vs must be built.
- `setup/operator-runbook.md` — Step 5 inline schemas updated to match. Household Tracker, Vendor Table, Household Members, Documents, Medical Records all corrected.

---

## 2026-06-25 (session 2)

### 1. Fix recurrence: create recurring calendar events instead of single events

**Problem:** Recurrence was extracted from emails and WhatsApp messages and stored in Notion, but the calendar step created only a single one-off event on the due date. A monthly fee would get one calendar event; a weekly class would get one calendar event. The recurrence data was captured and then ignored.

**Changes:**
- `context/email-workflow.md` — Step 6 updated. If Recurrence is set, creates a Google Calendar recurring event using an RRULE instead of a one-off event. Recurs indefinitely unless an end date is explicitly stated in the source. RRULE mapping: Weekly → `FREQ=WEEKLY`, Fortnightly → `FREQ=WEEKLY;INTERVAL=2`, Monthly → `FREQ=MONTHLY`, Quarterly → `FREQ=MONTHLY;INTERVAL=3`, Annual → `FREQ=YEARLY`.
- `context/whatsapp-workflow.md` — same fix applied to Step 7.

---

### 2. Write Calendar Event ID back to Notion

**Problem:** No link existed between a Notion row and its Google Calendar event. Cancelling or editing a recurring series required hunting for it manually in Calendar.

**Changes:**
- `context/email-workflow.md` — Step 5 table now includes `Calendar Event ID` (left blank on log, filled in Step 6). Step 6 writes the returned event ID back to the Notion row after creation.
- `context/whatsapp-workflow.md` — same changes applied to Step 6 and Step 7.

---

### 3. Upload updated context files to shared Google Drive folder

**Changes:**
- `email-workflow.md` and `whatsapp-workflow.md` uploaded to the shared Drive folder (`1hGV6BDbCUYkRTxn7FVTtGm89O0XdoWS-`) for client distribution.

---

## 2026-06-25

### 1. Document 5 missing Notion database schemas

**Problem:** The onboarding skill interviewed operators for IDs of 10 Notion databases, and variables.template.md had slots for all 10 IDs, but the operator runbook (Step 5) only provided instructions and schemas for 5 of them (Household Tracker, Vendor Table, Household Members, Documents, Renewal Procedures). The 5 additional databases — Insurance Policies, Schedule, Medical Records, Payments, School Calendar Events — were referenced throughout the morning scan and context files but an operator following the runbook had no way of knowing how to build them.

**Root cause:** These databases were built in the Lim Family Demo Notion workspace first, then referenced in the codebase, but the runbook was never updated to match.

**Changes:**
- `setup/operator-runbook.md` — Step 5 expanded from "five databases" to "ten databases". Added full column schemas (types, select options, relation targets) for Insurance Policies, Schedule, Medical Records, Payments, and School Calendar Events. Added build order note (later databases link to earlier ones via Relation fields). Added ID collection instructions for the five new databases.
- `skills/onboard-client/SKILL.md` — Removed "Renewal Procedures ID" from interview question 11. Renewal Procedures is accessed by database name (RENEWAL_PROCEDURES_DATABASE), not ID — no ID variable exists in the template and none is needed.

**Source of truth for schemas:** Lim Family Demo Notion workspace (`Within Reach - Lim Family Demo`). All schemas verified against live databases on 2026-06-25.

---

### 2. Add Notion database build guide for new client setup

**Problem:** No self-contained guide existed for building the Notion workspace from scratch. An operator handing off setup to another person had to extract instructions piecemeal from the runbook.

**Changes:**
- `setup/notion-database-build.md` — New file. Step-by-step instructions covering all 10 databases (schemas, build order, relation targets) and the dashboard page (8 sections, inline view filters matching the Lim template, usage instructions). Designed to be given directly to a new operator's Claude session with Notion MCP access. Ends with an ID collection checklist for variables.md.

---

### 3. Commit gmail-attachment-reader tool source files

**Problem:** `tools/gmail-attachment-reader/` source files (server.mjs, auth-setup.mjs, package.json, README.md) were written in a previous session worktree but never merged to main. The directory existed in the repo root but contained only credentials.json, token.json, and node_modules — none of which should be committed.

**Changes:**
- `tools/gmail-attachment-reader/server.mjs`, `auth-setup.mjs`, `package.json`, `README.md` — added to main.
- `tools/gmail-attachment-reader/.gitignore` — added to exclude credentials.json, token.json, node_modules/.

---

### 4. Update MCP config in settings.json

**Problem:** `settings.json` still had placeholder entries for unverified google-calendar and gmail MCP packages from the initial build. These were never valid and would cause errors on a fresh clone.

**Changes:**
- `.claude/settings.json` — replaced unverified google-calendar and gmail entries with verified configs: `google-workspace` (Python package, covers Gmail/Calendar/Drive) and `gmail-attachment-reader` (Node.js, reads attachment bytes). Both use `[REPO_PATH]` placeholders for portability. Updated `_notes` field to describe all three MCPs.

---

### 5. Miscellaneous fixes

- `setup/client-brief.md` — "5:30am" corrected to "5:00am" (two instances).
- `.gitignore` — added `start-workspace-mcp.sh` (machine-specific) and `.claude/worktrees/` (local Claude Code state). Removed `.claude/settings.json` from gitignore — settings.json should remain tracked as a setup template.
- `setup/changelog.md` — this file created.

---

## 2026-05-28

### Operator and client experience improvements

See commit `0dfaac0`.

---

## Earlier

See git log for full history.
