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
| **Document Vault** | Contract, insurance policy, certificate, passport, IC, NRIC, FIN, warranty, permit, tenancy agreement, letter of offer, medical report, legal document |
| **Asset Intelligence** *(Phase 2)* | Bank statement, investment portfolio, CPF, property valuation, dividend, fund statement, stock |
| **Points & Miles** *(Phase 2)* | Credit card statement, miles balance, points balance, card spend, rewards, cashback, redemption |

When signals from two domains appear in the same item, use the highest-stakes domain:
- Money Management > Family Ops (a class with a fee attached is Money Management + Family Ops)
- Document Vault is always its own item — never merged with another domain

---

## Step T3 — Apply channel default if ambiguous

If content signals are weak or absent after a full read:

**Email input:** default to Money Management. Proceed without asking.

**WhatsApp input:** ask before routing.
> "Is this a bill to pay, a schedule update, or a document to file?"

Wait for client response. Route based on answer:
- "Bill" / "payment" → Money Management
- "Schedule" / "update" → Family Ops
- "Document" / "file" → Document Vault

Do not guess. Do not proceed until the client responds.

---

## Step T4 — Route each item

Once classified, route to the appropriate workflow:

| Domain | Action |
|---|---|
| **Money Management** | Execute whatsapp-workflow.md (Steps 2–8). Vendor lookup applies. |
| **Family Ops** | Execute whatsapp-workflow.md (Steps 2–8). Classify as Schedule Change or Form/Admin. Read household.md to determine which calendars and members to notify. |
| **Document Vault** | Document Vault workflow not yet built. File to CLIENT_WORKSPACE_FOLDER with a timestamp prefix. Flag: `⚠ Document received — Document Vault not yet active. Filed locally as [filename].` |
| **Asset Intelligence** | Phase 2. File to CLIENT_WORKSPACE_FOLDER. Flag: `⚠ Looks like a financial statement — Asset Intelligence module coming soon. Filed locally as [filename].` |
| **Points & Miles** | Phase 2. File to CLIENT_WORKSPACE_FOLDER. Flag: `⚠ Looks like a card or points statement — Points & Miles module coming soon. Filed locally as [filename].` |

---

## Step T5 — Family Ops notification routing

For any item classified as Family Ops, read household.md after routing to determine who gets notified.

1. Match the activity or event to the Activities Reference table in household.md.
2. Identify which children are affected.
3. Identify who covers that activity (pickup column in Activities Reference).
4. Update the relevant sub-calendar (CALENDAR_KIDS_ID for school and activities, CALENDAR_FAMILY_ID for whole-family events).
5. Notify affected members based on their Notify settings in household.md:
   - Members with "Schedule changes" or "Daily schedule" in their Notify list receive the update
   - Members with assigned pickup days that fall on the affected date receive an additional pickup alert

If the activity is not found in the Activities Reference table:
Flag: `⚠ Activity "[name]" not in Activities Reference — update household.md to enable automatic pickup routing.`
Still log the schedule change to CALENDAR_KIDS_ID and Household Tracker (HOUSEHOLD_TRACKER_ID).

---

## Step T6 — Multi-item confirmation

If the input contained multiple items routed to different modules, confirm each item separately in order:

`Logged: [Domain] | [Type] | [Source or activity] | [Amount or date] | [Action taken]`
`Logged: [Domain] | [Type] | [Source or activity] | [Amount or date] | [Action taken]`

Flag any items that could not be fully processed:
`⚠ [Item description] — [reason not processed]`
