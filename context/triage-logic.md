# Triage Logic — Shared Routing Utility

Called by whatsapp-intake before executing any workflow. Reads the input, determines which module handles it, and routes accordingly. For multi-item inputs, each item is classified and routed independently.

---

## Step T1 — Read the input

Read all content before classifying. Do not classify from subject line or sender alone.
For images: read all visible text first.
For PDFs: read full document.
For pasted text: read in full.

---

## Step T2 — Classify each item

Assign each distinct item in the input to exactly one domain using the signal table below.
If a single message contains multiple distinct items (e.g. a bill and a schedule update), treat each as a separate item and classify independently.

### Signal table

| Domain | Content signals |
|---|---|
| **Money Management** | Invoice, bill, fee, payment due, amount, UEN, PayNow, overdue, receipt, renewal notice, subscription, term fee, balance, outstanding |
| **Family Ops** | Schedule, class time, pickup, cancellation, venue change, postponed, rescheduled, holiday, school notice, activity update, excursion, event, meeting, registration deadline |
| **Document Vault** | Contract, insurance policy, certificate, passport, IC, NRIC, FIN, warranty, permit, tenancy agreement, letter of offer, medical report, vaccination record, discharge summary, lab result, referral letter, legal document |
| **Health Observation** | Blood pressure, BP, temperature, fever, blood sugar, glucose, weight, heart rate, pulse, symptom descriptions (vomited, rash, dizzy, fell), medication taken, photo of a monitor/thermometer display — a reading or health event with no formal document behind it. A clinic-issued report or lab result is Document Vault, not this. |
| **Reminder / Task** | A recurring or one-off request to be reminded or prompted about something — "remind me to...", "every [day] check/confirm/call..." — with no amount, due date, invoice, class instance, document, or health signal attached. If Money Management or Family Ops language appears but no amount, due date, or Schedule-DB activity is extractable, this domain wins instead — see the tie-break rule below. |
| **Asset Intelligence** *(Phase 2)* | Bank statement, investment portfolio, CPF, property valuation, dividend, fund statement, stock |
| **Points & Miles** *(Phase 2)* | Credit card statement, miles balance, points balance, card spend, rewards, cashback, redemption |


When signals from two domains appear in the same item, use the highest-stakes domain:
- Money Management > Family Ops (a class with a fee attached is Money Management + Family Ops)
- Document Vault is always its own item — never merged with another domain
- Health Observation is likewise always its own item — a clinic bill that mentions a reading is two items: Payment via Money Management, the reading via Health Observation
- Reminder / Task is the exception to "highest-stakes wins": if Money Management or Family Ops language appears but no amount, due date, or Schedule-DB activity can be extracted — a payment or schedule word attached to a personal recurring nudge rather than a reported bill or class ("remind me to pay the tutor," not "the tutor's fee is due Friday") — classify as Reminder / Task instead. The test is extractability, not keyword presence.

---

## Step T3 — Apply channel default if ambiguous

If content signals are weak or absent after a full read, run context/self-resolution.md (SR1–SR5) before asking. Prior records in Household Tracker, Vendors, or Schedule may resolve the domain.

If still ambiguous after the sweep:

**Email input:** default to Money Management. Proceed without asking.

**WhatsApp input:** ask before routing.
> "Is this a bill to pay, a schedule update, a document to file, or a health note?"

Wait for client response. Route based on answer:
- "Bill" / "payment" → Money Management
- "Schedule" / "update" → Family Ops
- "Document" / "file" → Document Vault
- "Health" / "reading" / "note" → Health Observation

Do not guess. Do not proceed until the client responds.

---

## Step T4 — Route each item

Once classified, route to the appropriate workflow:

| Domain | Action |
|---|---|
| **Money Management** | Execute whatsapp-workflow.md (Steps 2–8). Vendor lookup applies. |
| **Family Ops** | Execute whatsapp-workflow.md (Steps 2–8). Classify as Schedule Change or Form/Admin. Run Step T5 below to determine which calendars and members to notify. |
| **Document Vault** | Read context/document-vault-workflow.md and execute Steps 1–8 (intake mode). |
| **Health Observation** | Read context/document-vault-workflow.md and execute Steps O1–O5 (observation mode). Writes a Medical Records row linked to the member via the `Member` relation — SR4-N creates the Members row first if the person isn't on file. |
| **Reminder / Task** | Create a calendar event or series directly — reuse the Schedule-flow confirmation pattern (email-workflow.md Step 6 / whatsapp-workflow.md Step 7): triggered mode confirms before creating a recurring series, unattended mode flags for confirmation the same as any Schedule item. Before creating, check the target calendar for an existing event/series with a matching title and recurrence pattern (same mechanism as document-watch.md Step E3) — skip creation and flag `⚠ [reminder] already exists on [calendar]` if found. No Notion row — the reminder's own content (day, recurrence, description) is complete without one. If the reminder names a person or entity that doesn't resolve via the self-resolution sweep: do not block the reminder on resolving it. Create it anyway using the name as given, and separately fire that entity's own resolution protocol in parallel — a family-role claim → self-resolution.md SR4-N Path B; a professional-role claim → context/personnel-lookup.md SR9; anything else (a service, an unspecified role) → context/vendor-lookup.md Step V4's unattended branch. Default to Vendor when the classification itself needs the family to adjudicate — don't guess between Household Member, Personnel, and Vendor. |
| **Asset Intelligence** | Phase 2. File to DRIVE_INVOICES_FOLDER (same landing zone as every other filed attachment — see `context/whatsapp-workflow.md` Step 6a). Flag: `⚠ Looks like a financial statement — Asset Intelligence module coming soon. Filed to Drive as [filename].` |
| **Points & Miles** | Phase 2. File to DRIVE_INVOICES_FOLDER (same landing zone as every other filed attachment — see `context/whatsapp-workflow.md` Step 6a). Flag: `⚠ Looks like a card or points statement — Points & Miles module coming soon. Filed to Drive as [filename].` |

**Cross-cutting personnel check:** regardless of domain, if an item's content names a professional
contact (therapist, tutor, coach, teacher, school friend) not yet on file, read
`context/personnel-lookup.md` and run it in parallel with the item's primary routing above — this
never blocks or changes the primary item's routing, it only ensures the contact itself gets
captured.

---

## Step T5 — Family Ops notification routing

For any item classified as Family Ops, resolve activity and notification routing from Notion — not
from any local file. Household composition and schedule data live in the Household Members and
Schedule databases, queried live.

1. Run `context/self-resolution.md` SR5 (Schedule database) to match the activity or event —
   resolves which child is affected, who does pickup, and which calendar to update.
2. Update the relevant sub-calendar from SR5's result (CALENDAR_KIDS for school and activities,
   CALENDAR_FAMILY for whole-family events).
3. Run `context/self-resolution.md` SR4 (Household Members database) to determine who to notify:
   - Members with `Schedule Changes` in their `Notify` field receive the update
   - Members with `Pickup Days` matching the affected date receive an additional pickup alert

If SR5 does not resolve the activity (genuinely not found in the Schedule database):
Flag: `⚠ Activity "[name]" not found in Schedule — add it to the Schedule database to enable
automatic pickup routing.`
Still log the schedule change to CALENDAR_KIDS and NOTION_DATABASE.

---

## Step T6 — Multi-item confirmation

If the input contained multiple items routed to different modules, confirm each item separately in order:

`Logged: [Domain] | [Type] | [Source or activity] | [Amount or date] | [Action taken]`
`Logged: [Domain] | [Type] | [Source or activity] | [Amount or date] | [Action taken]`

Flag any items that could not be fully processed:
`⚠ [Item description] — [reason not processed]`
