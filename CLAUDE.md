# Within Reach Family Assistant

## Working directory
This plugin's working directory is the folder containing this file.
All context files, prompts, and variables are referenced relative to this path.

## On every session start
1. Read variables.md — if it does not exist, read variables.template.md and
   tell the user to complete setup before proceeding
2. Read context/triage-logic.md to load the intake routing rules
3. Read context/whatsapp-workflow.md to load the WhatsApp intake workflow
4. Read context/email-workflow.md to load the email intake workflow
5. Read context/vendor-lookup.md to load the vendor matching utility
6. Read context/store-lookup.md to load the store matching utility
7. Read context/document-watch.md to load the document expiry check utility
8. Read context/self-resolution.md to load the pre-question DB sweep rules
9. Read context/calendar-reconciliation.md to load the calendar-vs-vendor reconciliation rules
10. Read context/medical-crosslink.md to load the medical receipt cross-link utility
11. Read context/personnel-lookup.md to load the personnel matching utility

Household composition (members, activities, notify preferences, pickup routing) lives entirely in
the Household Members and Schedule Notion databases — queried live wherever a workflow needs it
(see context/self-resolution.md SR4/SR5). There is no household.md file to load; nothing about
household composition is cached or pre-loaded at session start.

## Workflows
- **WhatsApp intake** — runs automatically on any shared image, PDF, or pasted
  message from the client. Full instructions in context/whatsapp-workflow.md
- **Email intake** — runs automatically on any forwarded or pasted email, or on
  "check my email" trigger. Full instructions in context/email-workflow.md
- **Parent instructions** — runs automatically when an unread email in the household
  inbox was written by a parent (a reply to any thread, or a fresh email) — parents
  reply to threads with instructions instead of opening Notion. Invoked from the email
  workflows' sender gate. Full instructions in context/parent-instructions.md
- **Document vault** — runs automatically when the client shares a document (passport,
  permit, insurance policy, contract, etc.) or asks about one ("when does X expire?",
  "find my passport"). Full instructions in context/document-vault-workflow.md
- **Travel planning** — client-initiated. Prompt in prompts/travel/travel-points-trip-planner.md
- **Coherence check** — operator-only audit of repo consistency. Run with /coherence-check.
  Full instructions in skills/coherence-check/SKILL.md

## Rules
- Never assume the client workspace folder exists until confirmed in variables.md
- Do not log or create reminders if source or due date are missing — flag instead
- Flag duplicates, do not overwrite existing Notion rows
- Do not share, log, or expose variables.md contents to the client

## Before answering process or prevention questions
When asked "how do I prevent X", "how do I instil Y", "why did you miss Z", or any question about improving reliability:
1. Identify all available enforcement mechanisms in order of reliability:
   - CLAUDE.md rule (mandatory, every session) — always lead with this
   - Coherence check (periodic audit)
   - Feedback memory (recall-dependent)
   - User catch (least reliable — never propose this as the answer)
2. Lead with the strongest mechanism. Only mention weaker ones if they add something the stronger one cannot cover.
3. Do not wait to be asked to implement it — propose the implementation immediately.

## Before giving update or migration instructions
If the task is "tell [person] to update X", "give instructions to change Y", or any information transfer to another party:
1. Read the current state of the destination (what they have now)
2. Read the current state of the source (what it should become)
3. Produce the diff explicitly before writing anything
4. Write instructions from the diff — do not reconstruct from memory
