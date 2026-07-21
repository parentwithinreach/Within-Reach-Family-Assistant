# Self-Resolution — Pre-Question DB Sweep

**Called before asking the client any question.** If the answer can be derived from existing data in Notion, derive it. Only surface a question to the client if the sweep fails to resolve it.

This utility applies to every workflow: WhatsApp intake, email intake, vendor lookup, document vault, schedule changes, and payment confirmation.

---

## When to invoke

Invoke this sweep whenever the workflow would otherwise ask the client a question, including:

- Vendor identity ambiguous or partial match
- Amount deviation from typical
- Currency unclear
- Due date not stated
- Schedule owner or pickup person unclear
- Who paid is unclear
- Whether an entry is a duplicate or a reminder
- Which child or member an item belongs to
- Document ownership unclear
- Any field that is blank and the workflow would otherwise flag or ask

Run the full sweep before surfacing any question. If the sweep resolves the ambiguity, proceed silently. If it does not, then ask.

---

## Sweep order

Query databases in this order. Stop as soon as the ambiguity is resolved.

### SR1 — Vendors database (VENDOR_DATABASE)

For any vendor identity or payment field question:

- Search by Vendor Name and Aliases (case-insensitive, fuzzy)
- If matched: extract canonical name, UEN/PayNow, Payment Link, Typical Amount, Billing Currency, Preferred Payment Card
- Resolves: vendor identity, currency, payment link, typical amount, card to use

---

### SR2 — Household Tracker (NOTION_DATABASE)

For amount, due date, currency, or duplicate questions:

- Search for existing rows where Source matches (canonical name or alias) and Status is Pending or Needs Family Input
- If found: compare due date, amount, and currency against what was extracted
- Resolves: whether this is a duplicate, a reminder, or a new item; expected amount and currency for the vendor; whether a due date is already on file

---

### SR3 — Payments database (PAYMENTS_DATABASE)

For payment method, card used, or "who paid" questions:

- Search for prior payment rows where Vendor matches
- Most recent matching row: read Payment Method and Card Used
- Resolves: which card is typically used for this vendor; default payment method; sender attribution if the most recent Paid By matches the current sender

---

### SR4 — Household Members (MEMBERS_DATABASE)

For member identity, sender attribution, pickup person, or notification routing questions:

- Query all rows
- Match by name (check both `Full Name` and `Chinese Name` — a message or document may reference a
  member by either), contact number, or role
- Resolves: who sent the message, who should be notified, who covers pickup on a given day

For a child specifically, `Grade / Year` is an additional match signal — a school email whose subject
contains only a grade tag (e.g. "K2 Mango Class") and no name can still be attributed to the matching
child.

For pickup specifically:
- Check the `Pickup Days` field for each Helper and Grandparent
- Match the day of the affected activity
- If exactly one person covers that day: attribute silently

---

### SR5 — Schedule database (SCHEDULE_DATABASE)

For activity ownership, child association, pickup routing, or schedule change routing questions:

- Search by Activity name (fuzzy match)
- If matched: read Child, Pickup By, Day, Start Time, Location, Items to Bring, Vendor
- Resolves: which child the activity belongs to, who does pickup, what calendar to update, which vendor is associated

---

### SR6 — Documents database (DOCUMENTS_DATABASE)

For document type, ownership, or expiry questions:

- Search by document name, type, or related member
- Resolves: whether a document already exists for this member, document type classification, who it belongs to

---

### SR7 — Insurance Policies (INSURANCE_DATABASE)

For renewal or insurance document questions:

- Search by policy name or provider
- Resolves: whether a renewal notice matches an existing policy, policy owner, renewal cycle

---

### SR8 — Household Essentials (HOUSEHOLD_ESSENTIALS_DATABASE)

For grocery or household supply questions:

- Search by item name
- Resolves: whether an item is already on the essentials list, standard quantity or brand

---

## After the sweep

**Resolved:** proceed with the workflow step using the derived value. Do not mention the sweep to the client.

**Partially resolved:** use what was found and flag only the specific remaining gap:
`⚠ [Field] could not be confirmed from existing records — [specific question].`

**Unresolved:** ask the client the minimum question needed. One question per gap. Do not ask for information already retrieved from the sweep.

---

## What the sweep does not replace

- Vendor lookup (vendor-lookup.md) — still runs as defined. The sweep augments it by checking additional databases when vendor lookup alone does not resolve the ambiguity.
- Store lookup (store-lookup.md) — still runs as defined for matching merchant names against the Stores database. The sweep's SR8 augments it when the question is which store an item belongs to.
- Duplicate check (Step 5 in whatsapp-workflow.md) — still runs as defined. The sweep adds SR2 and SR3 to provide more context before flagging.
- The "Needs Family Input" status — still used when the full sweep fails. The sweep reduces how often this triggers.
