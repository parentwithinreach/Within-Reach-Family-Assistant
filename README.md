# Within Reach Family Assistant

A Claude plugin for household management. Handles bill tracking, email and WhatsApp intake, family scheduling, vendor management, document expiry monitoring, and travel planning — configured per household and deployed by the operator.

**This repo is the core plugin. Client-specific config files (`variables.md`) are created at onboarding and never committed. Household composition lives in Notion, not in a local file.**

---

## What it does

| Module | Status |
|---|---|
| Dispatch — shared WhatsApp/chat intake, triage, classify, log to Notion, set reminders | Live |
| Morning Scan — daily 5am email scan, invoice parsing, payment tracking, statement reconciliation | Live |
| Document Vault — document filing, expiry tracking, Documents DB | Live |
| Vendor lookup — exact name matching, hallucination guardrails | Live |
| Document Watch — ID, work permit, and document expiry reminders | Live |
| Calendar reconciliation — flags recurring bills whose calendar event disappeared | Live |
| Travel planning — points and miles trip planner | Live |
| Grocery Agent | Planned |
| Asset Intelligence | Phase 2 |
| Points & Miles Optimizer | Phase 2 |

See `setup/agents.md` for the full agent roster and what each one does.

---

## File structure

```
.claude-plugin/
  plugin.json                    — plugin manifest
context/
  triage-logic.md                — intake routing rules
  whatsapp-workflow.md           — WhatsApp/Dispatch intake pipeline
  email-workflow.md              — email intake pipeline
  parent-instructions.md         — parent email-reply instruction intake
  document-vault-workflow.md     — document filing and expiry logging
  self-resolution.md             — pre-question DB sweep rules
  vendor-lookup.md               — vendor matching utility
  store-lookup.md                — store matching utility (Stores DB)
  member-expiry.md               — document expiry check utility
  calendar-reconciliation.md     — recurring-bill calendar/vendor reconciliation
skills/
  dispatch/                      — client-facing Dispatch instructions template
  morning-scan/                  — scheduled 5am email-scan agent + template
  onboard-client/                — operator's /onboard-client interview skill
  coherence-check/                — operator-only repo consistency audit
  whatsapp-intake/, email-intake/ — skill triggers
tools/
  gmail-to-drive/                — Apps Script the client installs: files attachments to
                                    Drive and sends the daily digest (managed Gmail connector
                                    can draft but not send)
prompts/
  travel/                        — travel planning prompt template
setup/
  agents.md                      — agent roster (canonical reference for the product)
  operator-runbook.md            — operator setup guide (75–90 min per client)
  notion-database-build.md       — full 14-database schema and dashboard build guide
  client-brief.md                — client-facing one-pager
  changelog.md                   — history of architecture decisions
variables.template.md            — copy and fill per client → variables.md
clients/                         — per-client folders (variables.md, generated instructions) — not committed
```

---

## Deploying a new client

There is no per-client repo or clone — every client is a folder inside this one shared repo, at
`clients/[Dashboard Name] — [Month] [Year]/`. Full instructions in `setup/operator-runbook.md`.
Short version:

1. Run `/onboard-client` from a Claude Code session on this repo — it interviews you for
   household + workspace details and writes `variables.md`, `dispatch-instructions.md`, and
   `morning-scan-instructions.md` into `clients/[Dashboard Name] — [Month] [Year]/`
2. Build all 15 Notion databases (`setup/notion-database-build.md`), set up the four Google
   Calendar sub-calendars, and confirm the client's existing personal Gmail as the forwarding
   address — no new Gmail account is created
3. Install the Gmail-to-Drive Apps Script (`tools/gmail-to-drive/`) in the client's own Google
   account — this files email attachments to Drive and sends the daily digest; the assistant
   never holds Google credentials
4. In the client's own Claude app: paste `dispatch-instructions.md` into the project's Instructions
   field, upload `variables.md` and the `context/` files as project knowledge, then connect Notion,
   Google Calendar, Gmail, and Drive as managed connectors (Settings → Connectors) — no GCP
   project, OAuth app, or refresh token to maintain
5. Install `morning-scan-instructions.md` as a scheduled task, run the test suite, go live

---

## Pushing an update to a client

Core workflow files (`context/`, `skills/`) live in this one shared repo, so an update to any of
them is immediately live for every client the next time their Claude session reads project
knowledge — there's nothing to `git pull` on the client side. If a context file changed, re-upload
it as a project knowledge file in the client's Claude app project. If `morning-scan.template.md`
changed, regenerate and reinstall that client's scheduled task.

---

## Service tiers

| Tier | Modules | Setup | Monthly |
|---|---|---|---|
| Starter | WA + Email Intake · Money Management · Family Ops · Document Vault | $800 | $200 |
| Core | + Asset Intelligence · Points & Miles | $1,400 | $350 |
| Full Suite | All modules · Priority support | $2,000 | $500 |

Module add-on (existing client): $300–500 + retainer bump.

---

## Tech stack

- **Claude** — claude-sonnet-4-6
- **Notion** — 15 databases (see `setup/notion-database-build.md`), connected via Claude Desktop's
  managed Notion connector
- **Google Calendar** — four sub-calendars (Family, Kids, Household, Medical), managed connector
- **Gmail** — the client's own existing personal email as the forwarding inbox, managed connector
- **Google Drive** — managed connector; a client-owned Apps Script (`tools/gmail-to-drive/`) files
  email attachments to Drive and sends the daily digest from inside the client's own account — no
  operator-held Google credentials, no GCP project
- **GitHub** — one shared private repo; clients are folders under `clients/`, not separate repos
