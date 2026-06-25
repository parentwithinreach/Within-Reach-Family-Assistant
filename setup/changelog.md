# Changelog — Within Reach Family Assistant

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
