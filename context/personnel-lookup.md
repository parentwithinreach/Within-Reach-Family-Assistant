# Personnel Lookup — Shared Utility

Called whenever a workflow encounters a named individual who is neither a household member nor a
vendor organization — a therapist, tutor, coach, teacher, or a child's school friend (with the
friend's parent as contact). The Personnel counterpart to context/vendor-lookup.md and
context/store-lookup.md.

**Personnel vs Vendors vs Household Members:** a Vendor bills the household or is the organization
a contact works through (a clinic, a school, an agency). A Household Member lives in or works
*inside* the household (Parent, Child, Grandparent, Helper — including family-office roles like
Nanny, Driver, Personal Assistant). Personnel is the address book of people the family interacts
with who are neither — an individual contact outside the household, sometimes affiliated with a
Vendor (a therapist's clinic) or connected to a Household Member (a child's tutor, a school
friend).

---

## Purpose

Match a named contact against the Personnel database to:
- Avoid creating a duplicate entry when the same tutor, coach, teacher, or friend is mentioned again
- Auto-fill known fields when matched (Role, Phone, Email, linked Vendor, linked Household Members)
- Resolve which child or member a contact relates to
- Never block the calling workflow — Personnel is reference data, the same as Stores, not a gate
  like Vendors (an unresolved contact never stops a document, schedule item, or reminder from
  being logged)

---

## When to invoke

| Caller | Trigger |
|---|---|
| context/self-resolution.md SR9 | Pre-question sweep — a workflow needs to resolve a named contact's identity or which member they relate to |
| context/parent-instructions.md Step P3 | A parent's message names a contact with a professional or non-family relational role (teacher, tutor, coach, therapist, school friend) rather than a family role — see that file's Detection note distinguishing this from SR4-N |
| whatsapp-workflow.md / email-workflow.md | A message or document names a therapist, tutor, coach, teacher, or school friend not yet on file |
| context/document-vault-workflow.md | A medical report, referral letter, or enrolment document names a specialist, therapist, or teacher as issuer or point of contact |

---

## Step PL1 — Query Personnel database

Search PERSONNEL_DATABASE for a row where:
- Full Name matches the named person (fuzzy — allow honorifics, partial names, and common
  short forms), OR the mention's context (Role, affiliated Vendor, affiliated Household Member)
  narrows an otherwise ambiguous partial name match

---

## Step PL1.5 — Self-resolution before surfacing any question

Before applying any match result that would require client input, run context/self-resolution.md
SR4 (Household Members) if the mention ties the contact to a specific child or member via a
possessive ("Ellie's teacher", "my son's coach") — this resolves which member's relation to update,
not the contact's own identity. Only proceed to ask the client if the sweep does not resolve it.

---

## Step PL2 — Apply match result

**Exact match found:**
- Use the canonical Full Name from the table (overwrite whatever was extracted)
- Auto-fill from the table: Role, Phone, Email, Vendor [Primary]/[Secondary]
- If the calling context names a child/member not already in this row's `Household Members`
  relation, add them
- Return the match to the calling workflow

**Partial match found** (extracted name resembles a Personnel row but is not exact):
- Triggered (client present): `"[Extracted name]" — did you mean [Full Name] ([Role])? Reply "yes" to confirm or "no" to add as new contact.`
- Unattended: do not block. If a row is being written that references the contact, note the
  ambiguity in that row's `Notes`. Never guess between two similarly-named contacts — leave
  unlinked rather than link wrong.

**No match found:**
- Never halt the calling workflow — Personnel lookup is enrichment, not a gate.
- Proceed to Step PL3 only when the mention indicates ongoing relevance (a recurring contact —
  "Ellie's new tutor is Ms Wong", "call the coach about Saturday's match"), not a one-off passing
  name with no recurring context.
- If the mention doesn't warrant a standing entry, return "no Personnel match, not logged" to the
  caller and take no further action — the calling workflow's own item (document, schedule change,
  reminder) still proceeds normally.

---

## Step PL3 — New personnel protocol

Triggered when a contact is confirmed new and the mention indicates ongoing relevance.

Ask the client (triggered) or extract from the instruction/document (unattended) as available:
- Full Name (minimum required)
- Role (Therapist / School Friend / Tutor / Coach / Teacher / Other)
- Phone, Email (if known)
- Household Members this contact relates to (link the child/member named alongside)
- Vendor [Primary] (if a clinic, school, or agency was named alongside — e.g. "Dr Lim at SBCC")
- Parent Contact / Parent Name (school-friend context only — the go-to parent for that friend)

Create a new row in PERSONNEL_DATABASE:
- Triggered, client confirms: `Status: Active`
- Unattended: `Status: Needs Family Input`, `Question for Family = "New contact '[Name]' ([Role if known]) added from [source] — confirm details (phone, email, which child/member)."`

Re-run Step PL1 to confirm the row was created, link the calling context's Household Member
relation if applicable, and return to the calling workflow. This never blocks whatever the calling
workflow was doing — the document, schedule item, or reminder logs regardless of whether Personnel
resolution completes.

Partial entries are acceptable — the family can complete the record later.

---

## Guard — do not over-trigger

Mirrors context/self-resolution.md SR4-N's guard, adapted for non-family contacts: never trigger
from a passing mention with no ongoing relevance — a vendor's own signature line, a name inside
boilerplate, or a one-off reference. Fires only when either holds:
1. The person is named with a Personnel-shaped role signal (therapist, tutor, coach, teacher,
   school friend), or
2. A parent instruction directly asks to log, remind about, or contact this person going forward.

If it is unclear whether a mention warrants a standing entry: triggered mode, ask before creating;
unattended mode, leave it unlogged and let the mention pass without action. Do not create
speculative rows on a hunch.
