# Within Reach — Agent Roster
**Within Reach Family Assistant**

This file names every agent in the system, defines what it does, when it runs, and where its instructions live. Use this as the canonical reference when explaining the product to clients or operators.

---

## Active Agents

### 1. Dispatch
**What it is:** The household's shared intake channel. Both parents use it throughout the day to drop in anything that needs processing — WhatsApp screenshots, forwarded messages, invoice PDFs. Claude processes each item as it arrives.

**Lives in:** Claude app → shared household project (both parents signed into the same account)

**Triggered by:** Any image, PDF, screenshot, or pasted message shared by either parent

**Tasks:**
- Read `variables.md` from project knowledge at session start. Household composition is read live
  from the Household Members and Schedule Notion databases when needed, not pre-loaded.
- Triage: classify each item into Money Management, Family Ops, Document Vault, Health Observation, Reminder / Task, or Phase 2 module
- Route to the appropriate sub-workflow (context files loaded from project knowledge)
- Confirm each item in one line: what was logged, where, and what reminder was set

**Sub-tasks by type:**

| Input type | What Dispatch does |
|---|---|
| Invoice / bill / fee | Vendor lookup → extract fields → duplicate check → log to Household Tracker → create Google Calendar reminder |
| Receipt / payment confirmation | Update Household Tracker row Status → Paid → create a Payments database row with Payment Method and Card Used |
| School notice / schedule change | Match against the Schedule database (self-resolution.md SR5) → update Kids calendar → notify affected pickup caregivers |
| Registration / form deadline | Log to Household Tracker as Form/Admin → create calendar reminder |
| Document (contract, permit, certificate) | Route to Document Vault workflow → classify, file to Google Drive, log Documents database row |

**Instructions:** `skills/dispatch/dispatch.template.md` — fill with client values, remove comment lines, paste into Claude app project Instructions field. Upload `variables.md` and all `context/` files as project knowledge.

---

### 2. Morning Scan
**What it is:** The automated daily email processor. Runs silently at 5am, scans the household forwarding inbox, and processes every unread email before the family wakes up. Items appear in the Notion tracker when the client checks in the morning.

**Lives in:** Claude Desktop → Scheduled Tasks → `within-reach-email-intake`

**Triggered by:**
- Automatically at 5am daily
- Manually: client says "check my email"
- Manually: client forwards or pastes an email into Dispatch

**Tasks:**
- Connect to the household forwarding inbox via the managed Gmail connector, retrieve all unread emails
- For each email with an attachment: find the file already filed to Drive by the client's own
  Gmail-to-Drive Apps Script (`tools/gmail-to-drive/` — runs on its own schedule ahead of this
  scan); read PDFs directly, and images via their OCR'd companion Doc (a managed connector cannot
  read an image's content directly)
- Classify (Payment, Receipt, Renewal, Form/Admin, Schedule Change, Statement, Document, Junk, Unknown)
- For Document type: route to the Document Vault workflow instead of the Household Tracker pipeline
- Vendor lookup and match
- Duplicate check against Household Tracker
- Log to Notion Household Tracker; infer household member and link the row
- Link the Drive-filed attachment as Source File on the Tracker row (falls back to an emailed HTML
  export if no attachment was found)
- Create Google Calendar reminder (Payment, Renewal, Form/Admin types)
- Reconcile bank/CC statements against pending Tracker rows → create Payments rows
- Check recurring bills' calendar events still exist; flag Needs Family Input if one's gone missing
- Mark email as read
- Run document expiry pass (see Document Watch below)
- Build and deliver daily Family Briefing digest (Notion Dashboard + Google Calendar + email — the email leg goes via the digest outbox: the scan writes a file to DRIVE_DIGEST_OUTBOX_FOLDER and the client's Apps Script sends it, since the managed Gmail connector can draft but not send)

**Instructions:** `skills/morning-scan/morning-scan.template.md` — fill with client values during onboarding, install as scheduled task on client's Claude Desktop.

---

### 3. Document Watch
**What it is:** The document expiry monitor. Runs as part of the Morning Scan. Checks every valid document in the household for upcoming expiry, fetches the renewal procedure, and creates a staged reminder sequence without operator intervention.

**Lives in:** Runs bundled with Morning Scan (5am daily). Can also be triggered manually: "run the member expiry check"

**Triggered by:**
- Automatically as part of the 5am Morning Scan
- Manually on demand

**Tasks:**
- Query Documents database: all rows where Status = Valid and Expiry Date is set
- Calculate days until expiry for each document
- Flag documents in three windows: 180 days, 60 days, 2 days
- Look up renewal procedure in Renewal Procedures database for each flagged document
- **180-day alert:** create "Begin Renewal" calendar event with full renewal procedure in description
- **60-day alert:** log renewal reminder row to Household Tracker + create "Renewal Due" calendar event
- **2-day alert:** create "URGENT — Expires in 2 Days" calendar event
- Skip stages already created — no duplicate alerts
- Route to correct sub-calendar by document type (Family for passports/ICs, Household for work permits/passes)

**Instructions:** `context/document-watch.md`

---

### 4. Trip Planner
**What it is:** A client-initiated travel planning agent. Optimises trips for points and miles where possible, finds flight and hotel options, and builds an itinerary.

**Lives in:** Claude app → household project (client-initiated)

**Triggered by:** Client requests a trip plan

**Tasks:**
- Gather trip parameters (destination, dates, passengers, class preference, points/miles accounts)
- Research flight options optimised for points redemption
- Research hotel options and loyalty programme value
- Present options ranked by value
- Build full itinerary on request

**Instructions:** `prompts/travel/travel-points-trip-planner.md`

---

### 5. Grocery Agent *(planned — not yet built)*
**What it is:** A browser agent that reads the household's Notion shopping list and purchases every item on it at the best per-unit price on RedMart. The client reviews and checks out manually — the agent never completes a transaction.

**Lives in:** Claude in Chrome (browser agent) — client-initiated

**Triggered by:** Client says "do the grocery order" or "run the grocery shop"

**Tasks:**
- Read Shopping List from Notion (Status = To Buy only)
- Read Previously Purchased from Notion (URL cache)
- Open redmart.lazada.sg — confirm user is signed in (stops if not)
- For each item on the list:
  - If in Previously Purchased: navigate directly to saved URL, verify stock and price, add to cart
  - If not in Previously Purchased: search using EXACT item name (verbatim — no modification), find cheapest per-unit option for the correct brand/quality tier, add to cart
  - Items in Previously Purchased but NOT on the Shopping List: skip entirely
- Output a summary table (item, brand, size, price, per-unit price, source)
- Flag any items not found
- Update Shopping List statuses and Previously Purchased URLs/prices in Notion
- Stop before checkout — hand back to client for payment

**Pricing rule:** Brand specified → that brand only, cheapest size by per-unit price. No brand → standard commercial brand, cheapest per-unit price.

**Instructions:** `context/grocery-workflow.md` *(not yet built)*

---

## Utility Functions

These are not standalone agents — they are called by other agents.

### Vendor Lookup
Called by Dispatch and Morning Scan before logging any payment, renewal, or receipt. Matches the extracted sender name to the canonical vendor in Vendors. Returns the canonical name, UEN, payment link, typical amount, and preferred card. Halts if no match is found.

**Instructions:** `context/vendor-lookup.md`

### Personnel Lookup
Called whenever a workflow encounters a named contact who is neither a household member nor a
vendor organization — a therapist, tutor, coach, teacher, or a child's school friend. Matches
against Personnel; auto-fills Role, Phone, Email, and linked Vendor/Household Member. Never blocks
the calling workflow — enrichment, not a gate, same as Store Lookup.

**Instructions:** `context/personnel-lookup.md`

### Triage Logic
Called by Dispatch at the start of every WhatsApp or shared-input session. Classifies each item into a domain (Money Management, Family Ops, Document Vault, Health Observation, Reminder / Task, Phase 2), then routes to the appropriate workflow. Handles multi-item inputs by classifying each item independently.

**Instructions:** `context/triage-logic.md`

### Calendar Reconciliation
Detects when a recurring bill's Google Calendar event has disappeared — the strongest signal a
subscription was cancelled outside Dispatch. Called by Morning Scan (detection, Step 8A) and by
Dispatch (resolution, when the client answers the resulting Needs You question). On confirmed
cancellation, updates both the Household Tracker row and the linked Vendor row's Status from
Active to Cancelled.

**Instructions:** `context/calendar-reconciliation.md`

---

### 6. Document Vault
**What it is:** The household document filing system. Any document shared into Dispatch or arriving as an email attachment — passports, permits, insurance policies, tenancy agreements, contracts, enrolment letters — gets classified, filed to Google Drive, and logged in the Documents database with its expiry date. Document Watch then monitors it automatically.

**Lives in:** Called by Dispatch (WhatsApp/shared input) and Morning Scan (email attachments). Not a standalone agent — a workflow executed by both.

**Triggered by:**
- Any document image or PDF shared into Dispatch
- Any email classified as Document type in Morning Scan
- Client query: "when does X expire?", "find my Y"

**Tasks:**
- Classify document type (Passport, Work Permit, Insurance Policy, Tenancy Agreement, etc.)
- Identify which household member the document belongs to
- Extract: Document Number, Issue Date, Expiry Date, Country
- Duplicate check — update existing row on renewal, don't create duplicate
- File to Google Drive (DRIVE_DOCUMENTS_FOLDER, separate from invoices)
- Create or update Documents database row
- Cross-link Insurance Policy documents to Insurance Policies database
- Answer document queries directly from the Documents database

**Instructions:** `context/document-vault-workflow.md`

---

## Phase 2 Agents (Not Yet Built)

### 7. Asset Intelligence
Track and summarise household finances: bank statements, CPF, investment portfolios, property valuations, dividends. Triggered by financial statements shared into Dispatch.

### 8. Points & Miles
Track card spend, miles and points balances, and redemption opportunities. Triggered by credit card statements shared into Dispatch. Integrates with Trip Planner for redemption optimisation.

---

## Agent Summary Table

| Agent | Type | Trigger | Output |
|---|---|---|---|
| Dispatch | Always-on intake | Any message or image from parent | Notion row + calendar event + chat confirmation |
| Morning Scan | Scheduled (5am) | Email in forwarding inbox | Notion rows + calendar events + Family Briefing digest (silent) |
| Document Watch | Scheduled (5am, bundled) | Documents nearing expiry | Calendar alerts + Notion renewal rows (silent) |
| Document Vault | Called by Dispatch + Morning Scan | Document shared or emailed | Documents DB row + Google Drive file |
| Trip Planner | On-demand | Client request | Itinerary options in chat |
| Grocery Agent | On-demand *(planned)* | "do the grocery order" | RedMart cart populated, summary in chat |
| Asset Intelligence | Phase 2 | Financial statement shared | Filed locally (active: pending) |
| Points & Miles | Phase 2 | Card statement shared | Filed locally (active: pending) |
