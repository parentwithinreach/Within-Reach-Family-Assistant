# Vendor Lookup — Shared Utility

Called by whatsapp-workflow and email-workflow after parsing input and before extracting fields. Do not skip this step for any invoice, bill, or payment item.

---

## Purpose

Match the extracted sender name against the vendor table to:
- Confirm the vendor is recognised and active
- Auto-fill known fields (UEN, payment link, typical amount, preferred card)
- Flag amount deviations before logging
- Log unrecognised vendors with Status=Needs Family Input rather than blocking on unverified data

---

## Step V1 — Query vendor table

Open the Vendor DB (VENDOR_DATABASE_ID) in Notion.
Search for a row where:
- Vendor Name matches the extracted sender, OR
- Aliases field contains the extracted sender name (case-insensitive)
- AND Status = Active

---

## Step V2 — Apply match result

**Exact match found:**
- Use the canonical Vendor Name from the table (overwrite whatever was extracted)
- Auto-fill from the table: UEN / PayNow, Payment Link, Typical Amount, Preferred Payment Card, Recurrence
- Do not re-extract these fields from the invoice — the table is the source of truth
- Proceed to amount check (Step V3)

**Partial match found** (extracted name resembles a vendor but is not exact):
- Do not halt. Log the item with Status = Needs Family Input.
- Set Question for Family: `"[Extracted name]" — did you mean [Vendor Name]? Reply "yes" to confirm or "no" to add as new vendor.`
- Continue processing all other items in the session.

**No match found:**
- Do not halt. Log the item with Status = Needs Family Input.
- Set Question for Family: `⚠ Unrecognised vendor: "[extracted name]" — not in vendor table. Confirm vendor name or reply "add" to create a new vendor entry.`
- Continue processing all other items in the session.
- If client confirms it is a new vendor, run Step V4.

---

## Step V3 — Amount sanity check

Only runs if Typical Amount is set in the vendor table.

Compare extracted amount against Typical Amount:
- **Any deviation** → log the entry AND flag:
  `⚠ Amount deviation: invoice shows [extracted amount], typical amount on file is [typical amount] for [Vendor Name]. Verify before paying.`
- Update Typical Amount in the vendor table only if the client explicitly confirms the new amount is correct.
- **No deviation** → proceed silently.

If Typical Amount is blank in the vendor table: skip this check.

---

## Step V4 — New vendor protocol

Triggered when a vendor is confirmed as new (not in the table).

Ask the client to provide:
- Canonical vendor name
- Category (Bills / Subscriptions / School / Enrichment / Medical / Insurance / Household / Government)
- UEN / PayNow (if known)
- Payment Link (if known)
- Typical Amount (if recurring)
- Recurrence (Monthly / Quarterly / Annual / Per Term / One-off)

Create a new row in the Vendor DB (VENDOR_DATABASE_ID) with Status: Active.
Then re-run the lookup (Step V1) to confirm the row was created, and proceed with intake.

Partial entries are acceptable — client can complete the record later. Minimum required to proceed: canonical name and category.
