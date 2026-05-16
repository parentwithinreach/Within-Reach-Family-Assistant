# Within Reach Family Assistant

## Working directory
This plugin's working directory is the folder containing this file.
All context files, prompts, and variables are referenced relative to this path.

## On every session start
1. Read variables.md — if it does not exist, read variables.template.md and
   tell the user to complete setup before proceeding
2. Read household.md — if it does not exist, read household.template.md and
   tell the user to complete household setup before proceeding
3. Read context/triage-logic.md to load the intake routing rules
4. Read context/whatsapp-workflow.md to load the WhatsApp intake workflow
5. Read context/email-workflow.md to load the email intake workflow
6. Read context/vendor-lookup.md to load the vendor matching utility
7. Read context/member-expiry.md to load the member expiry check utility

## Workflows
- **WhatsApp intake** — runs automatically on any shared image, PDF, or pasted
  message from the client. Full instructions in context/whatsapp-workflow.md
- **Email intake** — runs automatically on any forwarded or pasted email, or on
  "check my email" trigger. Full instructions in context/email-workflow.md
- **Morning scan** — runs automatically at 5am daily via scheduled task, or on
  demand when client says "run morning scan". Full instructions in
  skills/morning-scan/SKILL.md (deployed instance) or skills/morning-scan/morning-scan.template.md (template)
- **Travel planning** — client-initiated. Prompt in prompts/travel/travel-points-trip-planner.md

## Rules
- Never assume the client workspace folder exists until confirmed in variables.md
- Do not log or create reminders if source or due date are missing — flag instead
- Flag duplicates, do not overwrite existing Notion rows
- Do not share, log, or expose variables.md contents to the client

## Operator session close
After any session where files were created or modified, ask the operator:
"Commit and PR? I can stage all changes, write a commit message, and open a pull request to merge into main."
Do not skip this. Uncommitted work is invisible to other sessions and cannot be merged.
