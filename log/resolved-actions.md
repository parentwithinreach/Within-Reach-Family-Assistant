# Within Reach Family Assistant — Resolved Actions Log

Running record of decisions made, gaps fixed, and architecture established across build sessions. Add to this file whenever a significant change is resolved. Format: date, what was wrong, what was decided, what changed.

---

## 2026-05-15 — Session: great-jennings-8f5e76

### Architecture established
- Each client runs their own Claude Code instance on their own machine
- Operator (Nikki) maintains the repo centrally; clients pull from it
- Per-client config files (variables.md, household.md) live on the client's machine and are gitignored — never committed
- Scheduled task (5am morning scan) runs on the client's machine via Claude Code scheduled tasks MCP
- Dispatch = client-facing Claude.ai project for ad-hoc intake (WhatsApp screenshots, corrections, email checks)
- Morning scan = Claude Code scheduled task running the full 12-step pipeline

### Root cause fixes applied to context files

**Variable naming mismatch** — context files used old flat names (NOTION_DATABASE, VENDOR_DATABASE, CALENDAR_FAMILY) that no longer matched the new ID-based variables.md structure. Fixed across all five context files:
- `NOTION_DATABASE` → `HOUSEHOLD_TRACKER_ID`
- `VENDOR_DATABASE` → `VENDOR_DATABASE_ID`
- `CALENDAR_FAMILY/KIDS/HOUSEHOLD/MEDICAL` → `CALENDAR_*_ID`

**Email workflow merge** — email-intake/SKILL.md and email-workflow.md were duplicating the same pipeline. Resolved: email-intake/SKILL.md now routes by trigger context. Client-triggered ("check my email") → runs email-workflow.md Steps 0–7, confirms inline. Scheduled or "run morning scan" → runs full 12-step morning scan pipeline.

**Calendar routing gap** — whatsapp-workflow.md Step 7 had no category-to-calendar mapping. Added full routing table: school/kids → CALENDAR_KIDS_ID, helper/household → CALENDAR_HOUSEHOLD_ID, medical → CALENDAR_MEDICAL_ID, utilities/shared → CALENDAR_FAMILY_ID, fallback → CALENDAR_FAMILY_ID. Same routing added to email-workflow.md Step 6.

**Time inconsistency** — "5:30am" appeared throughout context files, client brief, and pre-onboarding. Correct time is 5am SGT (cron: `0 21 * * *` UTC). Fixed in: email-workflow.md, member-expiry.md, client-brief.md, client-pre-onboarding.md.

**Vendor lookup halt behavior** — on no-match, vendor-lookup.md said "Halt. Do not log." This blocked the 5am automated scan entirely on any unrecognised vendor. Changed to: log with Status=Needs Family Input, write Question for Family, continue processing. Applied to no-match and partial-match cases.

**Attachment reading missing** — morning-scan.template.md Step 1 had no attachment reading logic. Added: for each email part where body.attachmentId is set, check mimeType — PDF/text → call get_gmail_attachment, image → skip and fall back to body, other → skip. Never write scripts to process attachment data; read directly from tool result.

**Unrecognised vendor logging** — vendor lookup no-match now logs with Status=Needs Family Input and continues. Partial match same behavior. Both write Question for Family for the client to resolve.

### Alignment gaps fixed across context and skills folders

1. **dispatch.template.md missing** — onboard-client/SKILL.md referenced `skills/dispatch/dispatch.template.md` which did not exist. Created the file: client-facing project instructions template with variable brackets, knowledge file upload list, automatic intake behavior, and command handlers.

2. **Morning scan calendar names vs IDs** — Steps 7, 9, 11B used `[CALENDAR_KIDS]` (display name) instead of `[CALENDAR_KIDS_ID]` (Google Calendar API ID). Fixed to `[CALENDAR_*_ID]` throughout so Claude has the actual ID for API calls.

3. **Morning scan PDF saves** — Steps 6 and 8 said "save as PDF to Drive." Decided: save as Google Doc using `create_drive_file` (Drive MCP does not expose PDF creation; Google Doc is the correct format). Updated in both steps.

4. **onboard-client next steps: wrong surface and MCP list** — said "Connect Notion and Google Calendar in the Claude app." Fixed to: Claude.ai project instructions for Dispatch + Claude Desktop/Code MCP settings for all three MCPs (Notion, Google Workspace, Gmail Attachment Reader). Added instruction to upload knowledge files to the Claude.ai project.

5. **onboard-client: Renewal Procedures interview question** — asked for Renewal Procedures ID. This database is operator-maintained, stored by name not ID, and pre-filled in variables.template.md. Removed from interview; replaced with a skip note.

6. **onboard-client: variables.md/household.md not delivered to client machine** — next steps only mentioned dispatch-instructions.md and morning-scan-instructions.md. Added step 3: copy variables.md and household.md from the clients/ folder to the repo root on the client's machine during the setup call.

7. **vendor-lookup.md partial match still blocked** — "Do not log until resolved" remained on the partial match case after the no-match case was fixed. Changed to: log with Status=Needs Family Input, set Question for Family, continue.

8. **Log to Notion step missing database reference** — whatsapp-workflow.md Step 6 and email-workflow.md Step 5 said "Log to Notion" with no database specified. Updated headers to "Log to Household Tracker (HOUSEHOLD_TRACKER_ID)".

9. **CLAUDE.md missing morning scan** — Workflows section listed WhatsApp intake, Email intake, Travel planning but not the morning scan. Added morning scan with path to both deployed SKILL.md and template.

### Notion comment reply loop added

New Step 6B added to morning-scan.template.md. Runs on every scan before Step 7. Queries all Needs Family Input rows, calls notion-get-comments on each, parses human replies, and acts: vendor confirmation → creates vendor row + links it, member attribution → updates Member relation, detailed vendor info → creates full vendor row, dismiss → marks Cancelled. Posts ✅ system comment after acting to prevent reprocessing. If reply resolves a Receipt row with confirmed vendor, runs Step 6A Payments creation immediately.

Client brief and digest footer updated: clients can now reply to Notion comments OR use Dispatch. Both paths picked up at the next 5am scan.

### Onboarding guide rewritten

Previous version (249 lines) had 3 databases, old variable names, vague MCP setup ("connect MCPs"), and Step 10 said the scheduled task was "already configured." Rewritten to 425 lines covering:
- All 9 Notion databases with full column schemas
- Step 5A: Notion integration setup (API key, per-database connection) — this was entirely missing and is the most commonly missed step
- Updated variable table with all _ID fields, PARENT emails, dashboard fields
- Step 8: Three specific MCPs with setup order, credential notes, and forwarding inbox auth requirement
- NOTION_API_KEY placement: replace `${NOTION_API_KEY}` placeholder in settings.json with actual key
- Step 10: Full create_scheduled_task instructions with cron expression and pre-approval run
- Calendar ID extraction instructions added to Step 6

---

## Session: quizzical-hugle-b1d4ed (demo workspace — Lim family)

### Demo-specific fixes
- Digest email recipient corrected from `david.lim@@gmail.com` (typo) to `demolimfamily@gmail.com`
- Morning scan Step 6 changed from PDF save → Google Doc save
- Morning scan Step 11B: added dedup check before creating daily briefing calendar event — calls `get_events` for today, if a 📋 event exists calls `update_event` instead of `create_event`
- Trigger line updated: "5am daily via scheduled task" (was "when promoted to scheduled task")

### Infrastructure
- variables.template.md rewritten with full 9-database structure (name + ID pairs), all 4 calendar ID fields, PARENT1_EMAIL, PARENT2_EMAIL, DASHBOARD fields
- mcp-packages.md rewritten: "Two MCPs" → "Three MCPs" — added Gmail Attachment Reader section with full setup, auth flow, and verification commands
- settings.json: updated `_notes`, google-workspace path changed from hardcoded Nikki path to `[REPO_PATH]` placeholder, gmail-attachment-reader entry added
- start-workspace-mcp.sh: fixed hardcoded Python path → `$(which workspace-mcp)` so it works on any machine regardless of Python install location
- tools/gmail-attachment-reader/ files (server.mjs, auth-setup.mjs, package.json, .gitignore, README.md) committed — these were in working order but had never been tracked in git

### Setup folder alignment (quizzical-hugle)
- client-brief.md: all "5:30am" → "5am", added on-demand scan instruction
- client-pre-onboarding.md: "5:30am" → "5am", "three databases" → nine databases, added scheduled task step to call summary
- operator-runbook.md: removed duplicate Step 4, renumbered CLIENT MAC section 12–17, fixed Claude project setup instructions (removed wrong "Set project folder to Drive folder"), expanded to three MCPs with full setup, added create_scheduled_task instructions, expanded to nine databases
- CLAUDE.md (demo): added morning scan as named workflow

---

## 2026-05-16 — Session: thirsty-black-9e0adc

### First real client onboarded
- Poh family (Pohsers) — Lionel Poh + Oh Chai Yee, 3 children (Hannah P1, James K1, Luke infant), 2 helpers, 2 drivers, 2 grandparents doing pickups
- Generated `clients/Pohsers — May 2026/variables.md` and `household.md` via /onboard-client
- Notion IDs and Calendar IDs left blank (databases not yet built) — to be filled after Step 6 of runbook
- Files copied to client machine `.within-reach/` root; also auto-synced to parentwithinreach Google Drive

### Alignment audit — onboard-client vs onboarding-guide vs operator-runbook

Found and resolved the following:

1. **Onboarding guide retired** — `setup/onboarding-guide.md` deleted. It was a 249-line outdated draft superseded entirely by the operator-runbook. It had 3 databases (vs 10), old variable names, and stopped before Dispatch and Morning Scan setup.

2. **dispatch.template.md created (again)** — ⚠️ SEE NOTE BELOW. `skills/dispatch/dispatch.template.md` did not exist in this branch. Created: self-contained project instructions template for the client's Claude app (mobile + desktop), with [BRACKETED] fields for all Notion IDs, calendar IDs, member names, and intake workflow logic. Designed to be pasted into Claude project Instructions so mobile clients (no file access) get full config inline.

3. **Operator runbook rewritten** — `setup/operator-runbook.md` replaced with a corrected 19-step version:
   - Fixed duplicate Step 11 numbering (was two Step 11s, now correctly numbered through Step 19)
   - Database count updated from "5 databases" to all 10 (added Insurance Policies, Schedule, Medical Records, Payments, School Calendar Events with full schemas)
   - Renewal Procedures moved to operator Notion workspace (not client's) — clarified that it's maintained centrally
   - /onboard-client is now the official Step 5 for file generation (was manual cp + fill)
   - Step 5 now explicitly says: copy variables.md and household.md to client machine `.within-reach` root after generation
   - Step 15: paste dispatch-instructions.md into Claude project Instructions (was missing entirely)
   - Step 17: reference generated morning-scan-instructions.md rather than filling the template manually
   - Test 3 added: Morning Scan digest delivery check across all three surfaces (email, calendar, Notion)
   - Post-onboarding checklist updated to match

4. **onboard-client SKILL.md next steps clarified** — added explicit instruction to copy variables.md and household.md to client machine root; expanded MCP list to include Gmail; specified scheduled task paste method.

5. **RENEWAL_PROCEDURES_ID removed from Pohsers variables.md** — was incorrectly added during file generation. Renewal Procedures lives in the operator's Notion workspace and is accessed by name, not by a client-side ID.

### ⚠️ Branch conflict warning

**great-jennings-8f5e76 was never merged into main.** That session fixed many of the same issues addressed here (dispatch.template.md, onboard-client next steps, Renewal Procedures, runbook alignment). This session branched from main AFTER loving-elgamal-0a68ac was merged but BEFORE great-jennings work landed.

**Overlapping fixes between great-jennings and this session:**
- dispatch.template.md: created in both. Content differs — great-jennings version included knowledge file upload list and Claude.ai-specific structure; this session's version is more compact and includes full inline intake workflow logic.
- onboard-client next steps: both added the copy-to-client-machine step and corrected the MCP list.
- Renewal Procedures: both identified it as operator-maintained and removed it from the client ID list.
- Runbook: both sessions rewrote it. great-jennings rewrote the onboarding-guide (since renamed/deleted here); this session rewrote operator-runbook.md.

**Before merging thirsty-black-9e0adc:** reconcile dispatch.template.md content with the great-jennings version. The great-jennings version should be reviewed to see if its knowledge file upload and Claude.ai-specific instructions belong in the template.
