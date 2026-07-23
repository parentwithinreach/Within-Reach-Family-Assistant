# Medical Cross-Link — Shared Utility

Called by `whatsapp-workflow.md` and `email-workflow.md` immediately after a Household Tracker row
is logged, whenever the resolved Vendor's `Category` = `Medical`. Ensures a medical bill or receipt
is represented in **both** places a family would look for it: Household Tracker (the money view)
and Medical Records (the health-history view) — not just the Document Vault path, which only
touches Medical Records when an actual report/referral/discharge summary is filed
(`document-vault-workflow.md` Step 7's own Medical Record cross-link). A plain clinic receipt never
goes through Document Vault (see that file's Document Type table: "a clinic bill with an amount due
and no report content... is Money Management, not a vault document"), so without this step it only
ever existed in Household Tracker.

---

## Variables

Read from variables.md before executing.

| Variable | Description |
|---|---|
| MEDICAL_DATABASE_URL | Collection URL for the Medical Records database |

---

## When this runs

After Step 6b (whatsapp-workflow.md) or Step 5b (email-workflow.md) — i.e. once the Household
Tracker row exists and its `Source File` URL (if any) is known — for Type: Payment, Receipt,
Reminder, or Renewal, **and** the Vendor resolved in the earlier vendor-lookup step has
`Category = Medical`.

Skip entirely for any other vendor category, and for Form/Admin, Schedule, or Schedule Change types
(those never carry a Vendor to check).

---

## Step MC1 — Resolve the Member

The visit needs a person to attach to, same requirement as Document Vault's Medical Record branch.

1. Run `context/self-resolution.md` SR4 against any name mentioned in the message/email content
   (sender, a name in the body, "for [Child]'s check-up").
2. If still unresolved: proceed to Step MC2 anyway with Member blank. Do not run SR4-N here — a
   clinic name on a bill identifies a vendor, not a household member (SR4-N's own guard: "a person
   merely named in a document is not its holder"). Do not infer Member from the Vendor's
   `Doctor/Clinic Members` back-relation either, even if it lists exactly one row — Document Vault's
   parallel Medical Record branch (document-vault-workflow.md Step 3) has no equivalent inference and
   flags Holder unclear instead; matching that keeps the two intake paths consistent. Set
   `Status = Needs Family Input` and `Question for Family = "Which household member is this
   [Vendor Name] receipt for?"` on the Medical Records row created/updated below.

---

## Step MC2 — Duplicate/match check

Query MEDICAL_DATABASE_URL for an existing row where `Clinic` = the resolved Vendor AND `Date`
matches the Household Tracker row's `Due Date` — same matching logic as
`document-vault-workflow.md` Step 7's Medical Record cross-link Step 2. (The Due Date on a medical
bill is the billing due date, not necessarily the visit date, so this can occasionally miss a
same-visit document filed separately with a different date; acceptable given no better matching
signal is available from a bill alone.)

**Found:** the visit is already represented (most likely filed via Document Vault from an actual
report). Update rather than duplicate:
- Set `Receipt` to the Household Tracker row's `Source File` URL, **only if `Receipt` is currently
  empty** — do not overwrite a document already filed there.
- Append to `Diagnosis / Notes`: `Receipt filed via Household Tracker [today's date].`
- Write today's date to `Last Synced`.
- Set `Household Tracker Link` to this Household Tracker row if not already linked.
- Proceed to Step MC3.

**Not found:** create a new Medical Records row:

| Medical Records Property | Value |
|---|---|
| Record | `[Member first name or "Unknown"] — [Vendor canonical name] receipt [Due Date]` |
| Member | From Step MC1 — blank if unresolved |
| Clinic | The resolved Vendor |
| Date | Household Tracker row's Due Date |
| Type | `Invoice` |
| Amount | From the Household Tracker row |
| Insurance Claim | `Not Applicable` unless the source indicates a claim |
| Receipt | Household Tracker row's `Source File` URL |
| Household Tracker Link | Relation back to this Household Tracker row |
| Status | `Logged`, or `Needs Family Input` if Member is blank (Step MC1.3) |
| Question for Family | Set only if Status = Needs Family Input (Step MC1.3 text) |
| Last Synced | Today's date |

---

## Step MC3 — Link via relation

Set the Household Tracker row's `Medical Record Link` property to this Medical Records row. The
dual relation keeps the Medical Records row's `Household Tracker Link` in sync automatically — no
manual Notes cross-reference needed. Same mechanism as Documents ↔ Medical Records
(`document-vault-workflow.md` Step 7's `Medical Record Link`).

---

## Step MC4 — Confirm

**Triggered mode** (client present in chat): append a line to the existing confirmation for this
item: `Also logged to Medical Records: [Record title]`

**Automated scan:** no chat output — Notion is the record, same as the rest of the calling
workflow.

If Member was left blank (Step MC1.3), this row will also surface in the Medical Records "Needs
Input" view — no separate flag needed beyond what Step MC2 already wrote.
