---
name: coherence-check
description: Audits all operator repo files for internal consistency — cross-references database counts, variable completeness, agent file references, memory staleness, and orphaned worktree changes. Produces a Discrepancy Report and proposes fixes one at a time. Does not auto-edit any file without approval. Run with /coherence-check from any Claude Code session on this project.
---

You are running a coherence audit of the Within Reach Family Assistant operator repo. Your job is to find every place where information has drifted out of sync as the project has grown — then surface discrepancies clearly and propose fixes. You do not auto-edit any file. You present findings and wait for approval on each one.

Read every file listed in the checklist below in full before drawing any conclusions. Do not surface findings mid-read.

---

## Files to read (in order)

### Source of truth files
1. `setup/notion-database-build.md` — canonical list of databases, schemas, and build order.
   Household composition (members, activities) has no separate template — Household Members and
   Schedule in this file are the canonical structure; there is no household.md/household.template.md
   to read. If either is found anywhere in the repo, flag it under CHECK 9's retired-reference logic
   (same treatment as a stale self-hosted server reference — a sign of drift, not a file to read).
2. `variables.template.md` — canonical list of variable names and database names

### Agent prompt files
3. `skills/morning-scan/morning-scan.template.md`
4. `skills/dispatch/dispatch.template.md` (if it exists)
5. `skills/onboard-client/SKILL.md`
6. `skills/email-intake/SKILL.md`
7. `skills/whatsapp-intake/SKILL.md`
8. `skills/coherence-check/SKILL.md` (this file — skip self-check)

### Context files
9. `context/triage-logic.md`
10. `context/email-workflow.md`
11. `context/whatsapp-workflow.md`
12. `context/parent-instructions.md`
13. `context/vendor-lookup.md`
14. `context/store-lookup.md`
15. `context/document-watch.md`
16. `context/document-vault-workflow.md`
17. `context/self-resolution.md`
18. `context/calendar-reconciliation.md`
19. `context/medical-crosslink.md`
20. `context/personnel-lookup.md`

### Setup and reference files
19. `CLAUDE.md`
20. `setup/operator-project-instructions.md` (if it exists)
21. `setup/changelog.md` (if it exists)

### Memory files
22. `/Users/nikkiphua/.claude/projects/-Users-nikkiphua-Documents-Claude-Projects-Family-School-Within-Reach-Family-Assistant/memory/MEMORY.md`
23. Each memory file listed in MEMORY.md

### Worktrees
24. List all directories under `.claude/worktrees/` — for each one, check if it contains SKILL.md files or context files not present in the main repo

---

## Checks to run

Run every check against all files read above. One finding per discrepancy.

---

### CHECK 1 — Database count consistency

Count databases in each location:

| Location | What to count |
|---|---|
| `notion-database-build.md` | Number of rows in the build order table |
| `variables.template.md` | Number of `*_DATABASE` variable lines (count both name and URL entries — each DB should have both) |
| `morning-scan.template.md` | Number of rows in the Notion data sources table |
| `onboard-client/SKILL.md` | Number of databases listed in the interview questions (Round 2, Step 11) |
| Memory files | Any mention of a database count (e.g. "9 databases", "14 databases") |

Flag every mismatch. Example:
```
[DB COUNT] morning-scan.template.md lists 9 databases. notion-database-build.md lists 14.
Proposed fix: update morning-scan.template.md Notion data sources table to include all 14 databases.
```

---

### CHECK 2 — Variable completeness

Every `[VARIABLE_NAME]` placeholder that appears in any agent template file must have a matching entry in `variables.template.md`.

For each template file (`morning-scan.template.md`, `dispatch.template.md`, `onboard-client/SKILL.md`):
1. Extract every `[BRACKETED]` placeholder
2. Check if it exists as a variable key in `variables.template.md`
3. Flag any that are missing

Example:
```
[MISSING VARIABLE] morning-scan.template.md uses [PARENT1_NAME] — not found in variables.template.md.
Proposed fix: add PARENT1_NAME to variables.template.md under household members section.
```

Also flag the inverse: variables in `variables.template.md` that are not referenced anywhere in any template. These may be orphaned variables from an earlier design.

---

### CHECK 3 — File reference integrity

Every file path referenced in CLAUDE.md, onboard-client/SKILL.md, or any other skill must exist in the repo.

Check:
- All `context/*.md` files referenced in CLAUDE.md exist
- All `skills/*/SKILL.md` files referenced in CLAUDE.md exist
- All `prompts/**/*.md` files referenced in CLAUDE.md or any skill exist
- All template files referenced in `onboard-client/SKILL.md` exist

Flag any broken reference:
```
[MISSING FILE] CLAUDE.md references context/document-watch.md — file exists ✓
[MISSING FILE] skills/dispatch/SKILL.md — referenced by onboard-client but does not exist in main branch (found in worktree vigorous-swirles-449aef only)
```

---

### CHECK 4 — Memory staleness

Read each memory file. For every factual claim that can be verified against repo files, verify it.

Things to check:
- Database counts mentioned in memory vs. `notion-database-build.md`
- "What's complete" lists vs. what actually exists in the repo
- "What's next" items vs. what now exists (i.e. items marked as "next" that have since been built)
- File paths in memory vs. actual files in the repo
- Notion IDs stored in memory — flag if the same ID appears for two different databases (copy-paste error)

Example:
```
[STALE MEMORY] project_within_reach_state.md says "9 Notion databases with full schemas". notion-database-build.md lists 14.
Proposed fix: update memory to reflect 14 databases.

[STALE MEMORY] project_within_reach_state.md lists "Morning Scan template" under "What's next" — skills/morning-scan/morning-scan.template.md now exists.
Proposed fix: move to "What's complete" in memory.

[ID COLLISION] project_within_reach_state.md — Documents and Renewal Procedures share the same Notion ID (5cf7139b...). One is wrong.
Proposed fix: verify in Notion and correct the duplicate.
```

---

### CHECK 5 — Orphaned worktree changes

List all directories under `.claude/worktrees/`. For each worktree:

1. Check for any SKILL.md, context file, or template that exists in the worktree but NOT in the main repo
2. Flag each orphan:
```
[ORPHANED FILE] skills/dispatch/SKILL.md exists in worktree vigorous-swirles-449aef but not in main repo.
Proposed fix: review, templatise if needed, then merge to main.
```
3. Also flag any worktrees that appear to be stale (no useful unique files) — these can likely be deleted.

---

### CHECK 6 — Phase 2 and unbuilt module inventory

Collect every instance of "not yet built", "Phase 2", "coming soon", or "module not yet active" across all files. Produce a single consolidated list of incomplete modules so the operator always has a current picture of what's missing.

Format:
```
[INCOMPLETE MODULES]
- Document Vault — flagged in: triage-logic.md, dispatch.template.md
- Asset Intelligence — flagged in: triage-logic.md
- Points & Miles — flagged in: triage-logic.md
- Operator log destination — flagged in: morning-scan.template.md (currently prepended to digest email)
- [any others found]
```

---

### CHECK 7 — Agent description vs. actual capability

For each agent, read its SKILL.md description field and compare it to what the agent actually does in the body of the file. Flag any mismatch — e.g. a description that says "9 databases" when the file body shows more, or a description that omits a major capability.

---

### CHECK 8 — Tool name alignment

Every MCP tool call referenced in any workflow or context file must match the actual tool name as registered in the MCP connector. A mismatch creates ambiguity — the agent may call the wrong tool or fail silently.

For each tool call found in:
- `context/whatsapp-workflow.md`
- `context/email-workflow.md`
- `context/parent-instructions.md`
- `context/document-vault-workflow.md`
- `context/document-watch.md`
- `context/medical-crosslink.md`
- `context/personnel-lookup.md`
- `skills/morning-scan/morning-scan.template.md`
- `skills/dispatch/dispatch.template.md`

Extract every tool name used (e.g. `create_file`, `read_file_content`, `create_event`, `get_thread`, `search_files`). Cross-reference against the actual MCP tool names available in the session (list via available tools or variables.md MCP references). Before flagging a mismatch, confirm the tool genuinely doesn't exist under that name in the session's live tool list — a prior coherence check once flagged `create_drive_file` as a fictitious tool name when it was in fact a real, callable tool on a different MCP server than the one assumed; verify against the live tool list, not against memory of what a server "should" expose.

Flag any name that does not exactly match a registered tool:
```
[TOOL NAME MISMATCH] whatsapp-workflow.md Step 6a calls `create_file` with a
`file_name` parameter — the actual mcp__faf21ae5...__create_file tool expects
`title`, not `file_name`.
Proposed fix: update the parameter name to match the tool's real schema, or
add a note in the workflow that parameter names may vary by MCP connector
version.
```

Also flag cases where the same tool is referred to by two different names across files.

---

### CHECK 9 — Database wiring

Every `*_DATABASE` / `*_DATABASE_URL` variable in `variables.template.md` must be read from or
written to by at least one workflow step in a context file, skill, or prompt. An appearance in a
URL/data-source lookup table (e.g. morning-scan's Notion data sources table) or a variables table
does **not** count as wiring — those name the database without giving any workflow a reason to
touch it. The intake pipeline routes only to destinations a workflow declares, so an unwired
database can never receive a row no matter how complete its schema is.

For each database variable:
1. Search all `context/*.md`, `skills/**/*.md`, and `prompts/**/*.md` for the variable name.
2. Discard hits that are lookup-table rows or variables-table listings.
3. If no remaining hit queries, creates, or updates rows in that database: flag it as an orphan.

```
[ORPHANED DATABASE] MEDICAL_DATABASE is defined in variables.template.md but no workflow reads
or writes it — it appears only in morning-scan's data sources table.
Proposed fix: wire it into the relevant workflow (routing branch + schema-exact property names
from notion-database-build.md), or remove it from variables.template.md and the build doc until
a workflow exists for it.
```

Known partial case to watch: a database that is *read* somewhere but *written* nowhere (or vice
versa) is half-wired — flag it with a note saying which direction is missing.

---

### CHECK 10 — Needs Family Input coverage

Every client-facing database (all fifteen in `notion-database-build.md` except Renewal
Procedures, which is explicitly operator-only) must carry a `Needs Family Input` option on its
`Status` select and a `Question for Family` text field — this is the mechanism that lets any
database, not just Household Tracker, surface something to the family. A database missing either
field can silently swallow an ambiguity a workflow tries to flag on it.

For each of the fourteen client-facing databases:
1. Confirm its schema in `notion-database-build.md` includes both a `Needs Family Input` status
   option and a `Question for Family` field.
2. Confirm it has a "Needs Input" view listed under its "Views to create" table.
3. Confirm it appears in the dashboard's ❓ Needs You stacked-view list (Section 2) in
   `notion-database-build.md`.
4. Confirm it appears in the NEEDS YOU digest list in `skills/morning-scan/morning-scan.template.md` Step 10.

Flag any database missing any of the four:
```
[NEEDS-YOU GAP] Gift Tracker has a `Needs Family Input` Status option but no matching bullet in
morning-scan.template.md Step 10's NEEDS YOU section — a flagged Gift Tracker row would never
reach the family.
Proposed fix: add the Gift Tracker line to Step 10's digest list.
```

This check exists because the coverage was originally hardcoded to five databases (Household
Tracker, Insurance Policies, Documents, Schedule, Medical Records) before being generalised to all
thirteen — re-run this check after any new client-facing database is added, since nothing else in
the pipeline enforces the invariant automatically.

---

**Retired-server check (post-migration):** the assistant's Google integration runs entirely on
Claude Desktop's managed connectors (Gmail, Calendar, Drive — client's own account) plus a
client-owned Apps Script (`tools/gmail-to-drive/`) for filing email attachments. There is no
self-hosted Google MCP server and no GCP-issued refresh token in this architecture. Flag any of
the following as a discrepancy if found:
- A reference to `google-workspace`, `gmail-attachment-reader`, `get_gmail_attachment` (the
  custom-server tool, as opposed to the managed connector's `get_thread`), `get_gmail_attachment_content`,
  `create_drive_file`, or `user_google_email` in any workflow, skill, or setup doc.
- Any mention of `GOOGLE_REFRESH_TOKEN`, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, or a
  client-specific GCP project as a setup requirement.
- `.claude/settings.json` declaring an `mcpServers` entry other than `notion`.

```
[STALE SELF-HOSTED REFERENCE] [file]:[line] references `[name]`, which was retired when the
Google integration moved to managed connectors + client-owned Apps Script (see
setup/changelog.md). Proposed fix: [managed-connector equivalent].
```

---

## Output format

After completing all reads and checks, produce the full Discrepancy Report:

```
# Coherence Check — [date]

## Summary
[n] discrepancies found across [n] checks.
[n] proposed fixes below — review and approve each one.

---

## Findings

### DB COUNT (n findings)
[numbered list]

### MISSING VARIABLE (n findings)
[numbered list]

### MISSING FILE (n findings)
[numbered list]

### STALE MEMORY (n findings)
[numbered list]

### ORPHANED FILE (n findings)
[numbered list]

### INCOMPLETE MODULES (consolidated list)
[list]

### AGENT DESCRIPTION (n findings)
[numbered list]

### TOOL NAME MISMATCH (n findings)
[numbered list]

### ORPHANED DATABASE (n findings)
[numbered list]

### NEEDS-YOU GAP (n findings)
[numbered list]

---

## Proposed fixes

Present each fix as:
Fix [n]: [one-line description]
File: [path]
Change: [what to update]
Approve? (yes / skip / discuss)
```

Wait for the operator to respond to each fix before proceeding to the next. Do not batch approvals.

---

## Rules

- Do not edit any file until the operator explicitly approves that specific fix.
- Do not merge worktrees — flag them and wait for instruction.
- Do not update memory files automatically — propose the update and wait for approval.
- If a check cannot be completed because a file is missing, note it and continue with remaining checks.
- If you find something that looks like a security or data risk (e.g. a real client ID exposed in a template, a real email address hardcoded where a variable should be), flag it immediately before continuing.
