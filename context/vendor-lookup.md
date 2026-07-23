# Vendor Lookup — Shared Utility

Called by whatsapp-workflow and email-workflow after parsing input and before extracting fields. Do not skip this step for any invoice, bill, or payment item.

---

## Purpose

Match the extracted sender name against the Vendors database to:
- Confirm the vendor is recognised and active
- Auto-fill known fields (UEN, payment link, typical amount, preferred card)
- Flag amount deviations before logging
- Halt on unrecognised vendors rather than proceeding with unverified data

---

## Step V1 — Query Vendors database

Open VENDOR_DATABASE in Notion.
Search for a row where:
- Vendor Name matches the extracted sender, OR
- Aliases field contains the extracted sender name (case-insensitive)
- AND Status = Active

---

## Step V1.5 — Self-resolution before surfacing any question

Before applying any match result that would require client input, run context/self-resolution.md (SR1–SR5). Check Household Tracker, Payments, and Members databases for context that may resolve the ambiguity without asking. Only proceed to ask the client if the sweep does not resolve it.

---

## Step V2 — Apply match result

**Exact match found:**
- Use the canonical Vendor Name from the table (overwrite whatever was extracted)
- Auto-fill from the table: UEN/PayNow, Payment Link, Typical Amount, Billing Currency, Preferred Payment Card
- Do not re-extract these fields from the invoice — the table is the source of truth
- Proceed to amount check (Step V3)

**Partial match found** (extracted name resembles a vendor but is not exact):
- Surface to client before proceeding:
  `"[Extracted name]" — did you mean [Vendor Name]? Reply "yes" to confirm or "no" to add as new vendor.`
- Wait for confirmation. Do not log until resolved.

**No match found:**
- First read context/store-lookup.md and run Step S1 against the extracted name. Many "unrecognised vendors" are stores — grocery receipts, order confirmations, statement charges from shops. If a store matches, this is household shopping, not a vendor bill: follow the store lookup's spend disposition and do not run Step V4. Do not flag an unrecognised vendor.
- If no store match either: halt. Do not log.
- Flag: `⚠ Unrecognised vendor: "[extracted name]" — not in Vendors database. Add vendor details to VENDOR_DATABASE and resubmit, or reply with the correct vendor name.`
- If client confirms it is a new vendor, run Step V4.

---

## Step V3 — Currency and amount sanity check

Only runs if Billing Currency or Typical Amount is set in the Vendors database. Skip entirely if both are blank.

**Currency check first:**
- **Currency mismatch** — extracted currency differs from Billing Currency on the vendor record → flag before logging:
  `⚠ Currency mismatch: invoice shows [extracted currency], [Vendor Name] typically bills in [Billing Currency]. Confirm before proceeding.`
  Wait for client confirmation. Do not log until resolved.
- **Currency matches, or Billing Currency is blank** → proceed to amount check.

**Then amount check** (only if Typical Amount is set):
- **Any deviation** → log the entry AND flag:
  `⚠ Amount deviation: invoice shows [extracted amount] [currency], typical amount on file is [typical amount] [Billing Currency] for [Vendor Name]. Verify before paying.`
- Update Typical Amount in the Vendors database only if the client explicitly confirms the new amount is correct.
- **No deviation** → proceed silently.

---

## Step V4 — New vendor protocol

Triggered when a vendor is confirmed as new by the client (via Step V2's halt-and-ask), OR when a
non-blocking caller needs a stub row without gating on client confirmation first (e.g.
triage-logic.md's Reminder/Task domain, when a reminder names an unresolved person or service and
the calling context has already decided not to block on resolving it — see that file).

**Client present in chat:** ask the client to provide:
- Canonical vendor name
- Category (Bills / Subscriptions / School / Enrichment / Movement / Medical / Insurance / Household / Government)
- UEN / PayNow (if known)
- Payment Link (if known)
- Typical Amount (if known)
- Billing Currency (if known — defaults to DEFAULT_CURRENCY from variables.md if not set)

Create a new row in VENDOR_DATABASE with `Status: Active`.

**Unattended, or no client to ask:** create the row anyway, using whatever is extractable from the
source — canonical name is the only hard requirement; infer Category if confidently signalled by
context, else leave it blank rather than guess. `Status: Needs Family Input`,
`Question for Family = "New vendor '[name]' — please confirm category and any known details
(UEN/PayNow, typical amount)."` This mirrors self-resolution.md SR4-N's unattended branch. (A
similar ad hoc version is already inline in morning-scan.template.md Step 3 for the unmatched-bill
case — that one is untouched by this change and keeps writing its question onto the Tracker row
rather than a Vendor stub; reconciling the two is a separate, later cleanup.)

Either branch: re-run the lookup (Step V1) to confirm the row was created, and proceed with intake.

Partial entries are acceptable — client can complete the record later. Minimum required to proceed: canonical name (plus category, when a client is present to give it).
