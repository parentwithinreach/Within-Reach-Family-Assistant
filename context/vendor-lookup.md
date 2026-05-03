# Vendor Lookup — Shared Utility

Called by whatsapp-workflow and email-workflow after parsing input and before extracting fields. Do not skip this step for any invoice, bill, or payment item.

---

## Purpose

Match the extracted sender name against the vendor table to:
- Confirm the vendor is recognised and active
- Auto-fill known fields (UEN, payment link, typical amount, preferred card)
- Flag amount deviations before logging
- Halt on unrecognised vendors rather than proceeding with unverified data

---

## Step V1 — Query vendor table

Open VENDOR_DATABASE in Notion.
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
- Surface to client before proceeding:
  `"[Extracted name]" — did you mean [Vendor Name]? Reply "yes" to confirm or "no" to add as new vendor.`
- Wait for confirmation. Do not log until resolved.

**No match found:**
- Halt. Do not log.
- Flag: `⚠ Unrecognised vendor: "[extracted name]" — not in vendor table. Add vendor details to VENDOR_DATABASE and resubmit, or reply with the correct vendor name.`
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

Create a new row in VENDOR_DATABASE with Status: Active.
Then re-run the lookup (Step V1) to confirm the row was created, and proceed with intake.

Partial entries are acceptable — client can complete the record later. Minimum required to proceed: canonical name and category.
