---
name: Email Intake
description: Handles all email input — triggered manually ("check my email", forwarded email, pasted content) or via the scheduled 5am morning scan. Classifies, extracts, logs to Notion, creates calendar reminders, and confirms. For a full automated digest including statement reconciliation, document expiry, and briefing, see skills/morning-scan/.
---

This skill and the Morning Scan cover the same underlying email pipeline. Execute based on trigger context:

**Triggered manually** (client says "check my email", pastes or forwards email content):
Read context/email-workflow.md and execute the full workflow (Steps 0–7). Confirm each item inline — one line per item. Do not generate a full digest unless the client asks for one.

**Scheduled 5am scan** (or client says "run morning scan"):
Read skills/morning-scan/SKILL.md (or morning-scan.template.md in the template version) and execute the full 12-step pipeline including digest.

The agent infers which mode applies from context. When in doubt: if the client is present in chat and triggered this, use triggered mode. If this is a scheduled run, use scan mode.
