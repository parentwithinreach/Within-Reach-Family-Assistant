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

## Query mode

Every SR below is a Notion lookup. Which query tool executes it matters as database count and daily scan volume grow — the two Notion query mechanisms carry different limits:

- Default to `notion-query-database-view` (a saved view's filters/sorts) whenever the match can be expressed as a fixed filter — e.g. "Status = Pending," "Status = Needs Family Input." View-mode queries fall under Notion's standard per-second API limit only, the same across all plans.
- Use `notion-query-data-sources` in SQL mode only when the sweep needs fuzzy or parameterized matching that no saved view can express — most "Search by X (fuzzy match)" steps below (SR1, SR5, SR9, and the Alias/Chinese Name matching in SR4) fall into this category by necessity. Single-data-source SQL queries carry an *additional* hourly rate limit on Free and Plus Notion plans, on top of the standard per-second limit.
- Never join multiple data sources in a single SQL query. Cross-data-source SQL requires an Enterprise plan with Notion AI and is unavailable on Free/Plus regardless of call volume — not throttled, blocked outright. Keep each SR as a separate per-database query, matching the SR1–SR9 structure below; do not "optimize" by combining two DBs into one query.
- If Notion API errors surface in the operator log mid-scan — especially on high-email-count mornings that trigger many SR sweeps in a short window — suspect the SQL-mode hourly cap before assuming a broken query. The fix is reducing SQL-mode call volume within the hour (e.g., caching a sweep's result for reuse across items in the same scan rather than re-querying), not retrying the same call.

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
- Match by name (check `Full Name`, `Chinese Name`, and `Alias` — a message or document may
  reference a member by any of the three), contact number, or role
- Resolves: who sent the message, who should be notified, who covers pickup on a given day

For a child specifically, `Grade / Year` is an additional match signal — a school email whose subject
contains only a grade tag (e.g. "K2 Mango Class") and no name can still be attributed to the matching
child.

For pickup specifically:
- Check the `Pickup Days` field for each Helper and Grandparent
- Match the day of the affected activity
- If exactly one person covers that day: attribute silently

#### SR4-N — New member protocol

The one place this file creates rather than reads. Vendors have a new-vendor protocol (vendor-lookup V4) and Stores a new-store protocol (store-lookup S3); this is the Household Members equivalent. Without it, any row that requires a Member relation for a person not yet in the database dead-ends — the relation has nothing to point at, and answering the flag later still can't complete the link.

**Trigger — either path fires:**

**Path A — attached to another row.** Both conditions must hold:
1. A workflow is writing or updating a row that requires a Member relation (Documents `Holder`, Medical Records `Member`, Payments `Paid By`, Schedule `Child`, Tracker `Member`), AND
2. The content clearly identifies the person as a **household member** (a document held in their name, a family reference like "Ah Ma" or "Grandpa Tan", a possessive from the family — "my mum's"), but SR4 finds no row under Full Name, Chinese Name, or Alias.

**Path B — bare relational claim, no attached row.** The content makes a direct relational claim about a named person using a **family** role word matching the Household Members `Role` select (Parent, Child, Grandparent, Helper, Other-if-clearly-family) — "Gong gong is grandparent," "call her Ah Ma," "my sister is coming to help with pickup" — with no other item attached, and SR4 finds no row under Full Name, Chinese Name, or Alias. This path exists because a bare "here's a new person" instruction has no calling row to dead-end on — without it, the mention is silently unprocessable rather than flagged.

Both paths exclude professional/non-family roles — see the Personnel redirect below.

Never trigger from a passing mention. Names inside vendor content — a teacher, a doctor, an agent, a sender signature — are not household members; a person merely named in a document is not its holder. If it is unclear whether the person lives in this household's orbit, ask; do not create.

A relational claim naming a **professional** role (teacher, tutor, coach, therapist, doctor) rather
than a **family** role (parent, grandparent, helper) is not a Household Members case at all — run
context/personnel-lookup.md (SR9) instead. "Gong gong is grandparent" is SR4-N; "Mrs Tan is Ellie's
teacher" is Personnel.

**Client present in chat:** confirm before creating:
`[Name] isn't in Household Members. Add them? What's their role — Parent / Child / Grandparent / Helper / Other?`
On confirmation, create the row: `Full Name` (and `Chinese Name` and/or `Alias` if that's how they were referenced — a nickname or address term like "Gong Gong" or "Ah Ma" is `Alias`, not `Full Name`, if a fuller or more formal name was also given), `Role`, any other fields stated (Date of Birth, Contact Number), `Status: Active`.

**Unattended (morning scan) or client gives no detail:** create the row anyway so the blocked relation can link now rather than dead-ending:
- `Full Name` = the name as identified (if only a nickname/address term is stated, use it as `Full Name` — do not leave the title blank waiting for a formal name that may never come); `Alias` = any additional nickname or address term also given; `Role` if confidently inferable from context (a Work Permit holder is a Helper; "Ah Ma" is a Grandparent), else blank
- `Status: Needs Family Input`, `Question for Family = "New member '[Name]' added from [source] — confirm role and details (DOB, contact, notify preferences)."`

**After creating:** re-run SR4 to confirm the row exists, link the blocked relation, and continue the calling workflow. Note in the calling row's Notes: `Member '[Name]' auto-added — pending family confirmation.`

**What a new row cannot do yet:** Notify routing, Pickup Days, Off Days, and Color are blank until the family completes them — a member created this way receives no notifications and no pickup attribution, and calendar events for them fall back to the calendar's default colour. This is intentional: never invent contact details or preferences.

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

### SR9 — Personnel (PERSONNEL_DATABASE)

For questions about a named therapist, tutor, coach, teacher, or school friend:

- Search by Full Name (fuzzy) and Role
- If matched: read Phone, Email, Role, linked Vendor, linked Household Members
- Resolves: contact identity, which child or member they relate to, whether this is a new or
  existing contact

Full match-or-create protocol: context/personnel-lookup.md.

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
