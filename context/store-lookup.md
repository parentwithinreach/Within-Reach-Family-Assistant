# Store Lookup — Shared Utility

Called whenever a workflow encounters a merchant name that is not a billing vendor, or writes a row that references a store. The Stores counterpart to context/vendor-lookup.md.

**Stores vs Vendors:** a Vendor bills the household (recurring obligations — school fees, utilities, insurance). A Store is where the household shops (groceries, gifts, household supplies). A merchant name that fails vendor lookup is often a store, not an unrecognised vendor — this utility catches that before a false "unrecognised vendor" flag reaches the family.

---

## Purpose

Match an extracted store or merchant name against the Stores database to:
- Resolve statement-style and receipt-style name variants ("NTUC FP", "FAIRPRICE FINEST XTRA", "SHOPEE*2384-SG") to the canonical Store Name
- Auto-fill known fields (Type, URL, Preferred Branch, Purchase Tier)
- Distinguish household shopping spend from vendor bills, so store receipts and statement charges are not logged as unrecognised vendors
- Resolve which store a Household Essentials or Gift Tracker row should link to

---

## When to invoke

| Caller | Trigger |
|---|---|
| context/vendor-lookup.md Step V2 | Vendor lookup found no match — run store lookup before flagging an unrecognised vendor |
| Morning scan Step 8 (statement reconciliation) | A statement line item matched no vendor — run store lookup before logging it as an unmatched charge |
| context/parent-instructions.md | A parent's instruction mentions buying, ordering, or a store by name |
| Any workflow writing Household Essentials or Gift Tracker | The `Primary Store` or `Where to Buy` relation needs a store row to link to |

---

## Step S1 — Query Stores database

Open STORES_DATABASE in Notion.
Search for a row where:
- Store Name matches the extracted name, OR
- Aliases field contains the extracted name (case-insensitive)

Match fuzzily: allow OCR variation, statement formatting (all-caps, truncation, branch suffixes like "FINEST" or "XTRA", payment-processor prefixes like "SHOPEE*" or "GRAB*"), and abbreviation. Strip trailing reference numbers and branch codes before matching.

Unlike vendor lookup, do not filter on Status — a store row sitting at `Needs Family Input` is still the right match target; matching it prevents a duplicate row.

---

## Step S1.5 — Self-resolution before surfacing any question

Before applying any match result that would require client input, run context/self-resolution.md — SR8 (Household Essentials) in particular. An item's `Primary Store` relation, or a Gift Tracker row's `Where to Buy`, may resolve which store is meant without asking. Only proceed to ask the client if the sweep does not resolve it.

---

## Step S2 — Apply match result

**Exact match found:**
- Use the canonical Store Name from the table (overwrite whatever was extracted)
- Auto-fill from the table: Type, Purchase Tier, URL, Preferred Branch
- Return the match to the calling workflow. For a vendor-lookup or statement caller this confirms the item is household shopping, not a bill — see "Disposition for spend items" below.

**Partial match found** (extracted name resembles a store but is not exact):
- If the client is present in chat: surface for confirmation:
  `"[Extracted name]" — did you mean [Store Name]? Reply "yes" to confirm or "no" to add as new store.`
- If running unattended (morning scan): do not block. If a row is being written that references the store, set that row `Status = Needs Family Input` with `Question for Family = "Store '[extracted name]' — is this [Store Name]?"`. For a spend item (receipt or statement line), note both names in the operator log and proceed.

**No match found:**
- Never halt the calling workflow — store lookup is enrichment, not a gate (this is the deliberate difference from vendor lookup, where an unmatched vendor blocks logging).
- Return "no store match" to the caller. If the caller was vendor lookup, the caller resumes its own no-match branch (unrecognised vendor).
- If the client is present and the context is clearly shopping (grocery receipt, order confirmation, gift purchase): offer Step S3.

---

## Disposition for spend items (receipts and statement lines)

When store lookup was invoked because a receipt, order confirmation, or statement charge failed vendor lookup, and Step S2 finds a store match:

- **Do not** create a Household Tracker row — store spend is not a bill and tracking it row-by-row is noise.
- **Do not** flag an unrecognised vendor.
- Log to the operator log: `store_spend: [canonical Store Name] [amount] [date] — [source: receipt/statement]`.
- If the content indicates a gift purchase and a matching Gift Tracker row exists (fuzzy match on item or recipient), update that row (`In Stash`, purchase details) instead of discarding the context.
- Triggered mode (client present): confirm in one line: `Noted: [Store Name] purchase [amount] — household spend, not logged as a bill.`

---

## Step S3 — New store protocol

Triggered when the client confirms a store is new, or a parent instruction names a store not in the table.

Ask the client (or extract from the instruction) as available:
- Canonical store name (minimum required)
- Type (Online / Physical / Wet Market / Specialty — infer Online from a URL or app name, Physical from an address; confirm if inferred)
- Purchase Tier (Recurring / Weekly Planned / Ad Hoc)
- URL, Address, Preferred Branch (if known)

Create a new row in STORES_DATABASE:
- All details confirmed by the client → `Status: Active`
- Created unattended from an instruction or receipt → `Status: Needs Family Input`, `Question for Family = "New store '[name]' added from [source] — confirm details (type, tier)."`

Add the raw extracted variant (the statement/receipt spelling) to `Aliases` so the next occurrence matches on Step S1 without asking. Then re-run Step S1 to confirm the row was created, and return to the calling workflow.

Partial entries are acceptable — the client can complete the record later.

---

## Alias maintenance

Whenever a fuzzy or client-confirmed match succeeds on a variant not yet in `Aliases` (e.g. the statement spelling "FAIRPRICE FINEST XTRA" resolved to "FairPrice"), append that variant to the matched row's `Aliases` field — one per line, lowercase OK. This is how the table converges: every resolved ambiguity becomes an exact match next time.
