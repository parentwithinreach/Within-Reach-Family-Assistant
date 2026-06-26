# Changelog — Within Reach Family Assistant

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
