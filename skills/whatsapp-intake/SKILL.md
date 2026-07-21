---
name: WhatsApp Intake
description: Handles any image, PDF, screenshot, or pasted message shared by the client. Runs triage to determine which module handles the content, then executes the appropriate workflow. Triggers automatically on any image, PDF, or message the client shares that is not an email.
---

1. Read context/triage-logic.md.
2. Run the full triage pipeline (Steps T1–T6) against the input provided.
3. For each item classified as Money Management or Family Ops, read context/whatsapp-workflow.md and execute Steps 2–8.
4. For each item classified as Document Vault, read context/document-vault-workflow.md and execute Steps 1–8.
5. For each item classified as Health Observation, read context/document-vault-workflow.md and execute Steps O1–O5 (observation mode).
6. Do not explain the steps to the client. Run them and confirm.
