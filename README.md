# Within Reach Family Assistant

A Claude plugin for household management. Handles bill tracking, email and WhatsApp intake, family scheduling, vendor management, document expiry monitoring, and travel planning — configured per household and deployed by the operator.

**This repo is the core plugin. Client-specific config files (`variables.md`) are created at onboarding and never committed. Household composition lives in Notion, not in a local file.**

---

## What it does

| Module | Status |
|---|---|
| WhatsApp intake — triage, classify, log to Notion, set reminders | Live |
| Email intake — daily 5:30am scan, invoice parsing, payment tracking | Live |
| Vendor lookup — exact name matching, hallucination guardrails | Live |
| Member expiry — ID and work permit renewal reminders | Live |
| Travel planning — points and miles trip planner | Live |
| Document Vault | Phase 2 |
| Asset Intelligence | Phase 2 |
| Points & Miles Optimizer | Phase 2 |

---

## File structure

```
.claude-plugin/
  plugin.json             — plugin manifest
context/
  triage-logic.md         — intake routing rules
  whatsapp-workflow.md    — WhatsApp intake pipeline
  email-workflow.md       — email intake pipeline
  vendor-lookup.md        — vendor matching utility
  member-expiry.md        — document expiry check utility
skills/
  whatsapp-intake/        — WhatsApp intake skill trigger
  email-intake/           — email intake skill trigger
prompts/
  travel/                 — travel planning prompt template
setup/
  onboarding-guide.md     — operator setup guide (60–90 min per client)
  client-brief.md         — client-facing one-pager
variables.template.md     — copy and fill per client → variables.md
```

---

## Deploying a new client

Full instructions in `setup/onboarding-guide.md`. Short version:

```bash
# 1. Create Google Drive folder: "Within Reach — [Household Name]"
# 2. Clone repo into that folder
cd ~/Google\ Drive/My\ Drive/Within\ Reach\ —\ [Household\ Name]
git clone https://github.com/parentwithinreach/Within-Reach-Family-Assistant.git .

# 3. Create config file from template
cp variables.template.md variables.md

# 4. Fill it in on the onboarding call with the client; enter household composition
#    directly into the Household Members and Schedule Notion databases
# 5. Build three Notion databases, set up calendar sub-calendars, email forwarding
# 6. Connect MCPs, run test, activate scheduled task
```

---

## Pushing an update to a client

```bash
cd ~/Google\ Drive/My\ Drive/Within\ Reach\ —\ [Household\ Name]
git pull origin main
```

This updates all core workflow files. Client config files are untouched.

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
- **Notion** — bill tracker, Vendors database, Household Members database
- **Google Calendar** — four sub-calendars (Family, Kids, Household, Medical)
- **Gmail** — forwarding inbox for automated email intake
- **Google Drive** — per-client config folder, accessible by operator
- **GitHub** — private repo, core plugin versioned here
