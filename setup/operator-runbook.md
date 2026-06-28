# Operator Runbook — Client Onboarding
**Within Reach Family Assistant**

Follow this in order. Total time: 75–90 minutes.
Sections marked [PRE-CALL] are done alone before the session.
Sections marked [ON CALL] are done with the client on screen share.
Sections marked [CLIENT MAC] are done on the client's machine.

---

## [PRE-CALL] 1. Create the Google Drive folder (5 min)

1. Open Google Drive
2. Create a new folder: `Within Reach — [Household Name]`
3. Right-click → Share → add the client's Google account with Editor access
4. Note the full local path on your machine (you'll need it for the clone):
   - Typically: `~/Google Drive/My Drive/Within Reach — [Household Name]`

---

## [PRE-CALL] 2. Clone the repo (5 min)

Open Terminal:

```bash
cd ~/Google\ Drive/My\ Drive/Within\ Reach\ —\ [Household\ Name]
git clone https://github.com/parentwithinreach/Within-Reach-Family-Assistant.git .
```

If prompted: username `parentwithinreach`, password is your personal access token.

Confirm the files are there:
```bash
ls
```
You should see: `CLAUDE.md`, `context/`, `skills/`, `variables.template.md`, `household.template.md`

---

## [PRE-CALL] 3. Create credentials file (10 min)

```bash
cp .env.template .env
```

Fill in `.env` with the client's credentials. This file is gitignored and stays local.

**Notion — connect via Claude Desktop MCP connector:**
1. Open Claude Desktop → Settings → Connectors
2. Find Notion in the connector list and click Connect
3. Complete the OAuth flow using the client's Notion account credentials
4. Once connected, the Notion MCP is active — no API key or integration setup needed
5. The onboarding assistant uses this MCP connection to build all databases in Step 5

**Google credentials (covers Calendar and Gmail):**
1. Go to console.cloud.google.com → create a project or use an existing one
2. Enable APIs: Google Calendar API, Gmail API
3. APIs & Services → Credentials → Create OAuth 2.0 Client ID (Desktop app)
4. Copy Client ID and Client Secret → paste into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
5. Run the OAuth flow to generate a refresh token for the client's Google account
   - Scopes needed: `calendar.events`, `gmail.readonly`, `gmail.modify`
6. Paste the refresh token into `GOOGLE_REFRESH_TOKEN`

The `.env` file is read automatically by `.claude/settings.json` at session start.

---

## [PRE-CALL] 4. Create variables.md (5 min)

```bash
cp variables.template.md variables.md
```

Fill in what you can before the call:
- `HOUSEHOLD_NAME` — family surname
- `EMAIL_PROVIDER` — Gmail (confirm on call)
- `EMAIL_MODE` — forwarding
- Leave database names blank until Notion is built (Step 5)
- Leave calendar names as defaults (Family, Kids, Household, Medical)

---

## [PRE-CALL] 4. Confirm the email forwarding address

The forwarding inbox is the client's existing personal Gmail account — not a new address created during onboarding. This must be confirmed with the client before the call.

Ask the client: "Which Gmail account should we monitor for bills and invoices? This is usually your main personal email."

Add the confirmed address to `EMAIL_FORWARDING_ADDRESS` in variables.md before the call begins.

No new Gmail account is required. No .withinreach format is needed.

---

## [PRE-CALL] 5. Build the Notion databases (35 min)

**This step is done by the onboarding assistant.** Once Notion MCP is connected (Step 3), the onboarding assistant builds all databases in the client's Notion workspace using the MCP.

Log into the client's Notion workspace (they give you access before the call). Then open the onboarding assistant project in Claude Desktop and let it build the databases.

Full schemas for all 14 databases — names, columns, types, options, and build order — are in `setup/notion-databases.md`. The onboarding assistant reads this file as its reference.

Build in the order listed in notion-databases.md — later databases contain Relation fields that link back to earlier ones.

**Current database list (14 total):** Household Members · Vendors · Stores · Documents · Renewal Procedures · Household Tracker · Insurance Policies · Schedule · Medical Records · Payments · School Calendar Events · Household Essentials · Vehicle Schedule · Gift Tracker

After building all schemas, create the views. Each database needs filtered view tabs — full view specs are in `setup/notion-database-build.md`.

After the onboarding assistant finishes, retrieve the collection URL for each database (the `collection://...` URL from the MCP data-source response) and add them to variables.md.

### Household Tracker
Columns: Bill (Title) · Type (Select: Payment, Reminder, Receipt, Renewal, Form/Admin) · Status (Select: Pending, Paid, Done, Cancelled, Needs Family Input) · Amount (Number) · Due Date (Date) · Recurrence (Select: One-off, Weekly, Fortnightly, Monthly, Quarterly, Per Term, Annual) · Action Required (Text) · Payment Link (URL) · UEN/PayNow (Text) · Question for Family (Text) · Source File (Files & Media) · Calendar Event ID (Text — hidden) · Last Synced (Date — hidden) · Notes (Text)

### Vendors
Columns: Vendor Name (Title) · Aliases (Text) · Category (Select: Bills, Subscriptions, School, Enrichment, Medical, Insurance, Household, Government, Helper Agency, Other) · Status (Select: Active, Cancelled, On Hold) · UEN/PayNow (Text) · Payment Link (URL) · Typical Amount (Number) · Recurrence (Select: Weekly, Fortnightly, Monthly, Quarterly, Annual, Per Term, One-off) · Account Number (Text) · Preferred Payment Card (Text) · Vendor Email (Email) · Vendor Phone (Phone) · Address (Text) · Website (URL) · Members Linked (Relation → Household Members) · Expected Document Type (Multi-select: Insurance Policy, Enrolment Letter, Work Permit, Tenancy Agreement, Service Contract, None) · CCAs (Text — school-only) · Form Teacher (Text — school-only: name + email) · Subject Teachers (Text — school-only: one per line, name + email) · Principal (Text — school-only) · Notes (Text)

### Household Members
Columns: Full Name (Title) · Role (Select: Parent, Child, Grandparent, Helper, Other) · Date of Birth (Date) · Contact Number (Phone) · Email (Email) · Emergency Contact (Relation → Household Members self, one-way) · Doctor / Clinic (Relation → Vendors, dual) · School / Employer (Relation → Vendors, dual) · Insurance Policies (Relation → Insurance Policies, dual) · Vendors (Relation → Vendors, dual) · Allergies (Relation → Medical Records, dual) · Dietary Preferences (Text) · Medical Notes (Text) · Notes (Text) · Color (Select: Lavender, Sage, Grape, Flamingo, Banana, Tangerine, Peacock, Graphite, Blueberry, Basil, Tomato) · Notify (Multi-select: Daily Digest, Bills, Renewals, Schedule Changes, Document Expiry, Pickup Reminders, Medical, Forms Due, Grocery) · Off Days (Multi-select: Mon–Sun — helper-specific) · Pickup Days (Multi-select: Mon–Sun — helper/grandparent pickup coverage) · Departure Lead Time (Number — helper-specific: minutes before departure) · Calendar Event IDs (Text — hidden) · Last Synced (Date — hidden)

### Documents
One row per document. Linked to Household Members via a Relation field.
Columns: Document Name (Title — e.g. "Passport — Singapore") · Holder (Relation → Household Members) · Document Type (Select: Passport, IC/NRIC, Birth Certificate, Driving Licence, Work Permit, Employment Pass, S Pass, Dependent Pass, LTVP, FIN, Insurance Policy, Tenancy Agreement, Enrolment Letter, Service Contract, Other) · Country (Text) · Document Number (Text) · Issue Date (Date) · Expiry Date (Date) · Status (Select: Valid, Expired, Renewed, Cancelled, Needs Family Input) · Google Drive Link (URL) · Notes (Text) · Question for Family (Text) · Calendar Event IDs (Text — hidden) · Last Synced (Date — hidden)

### Renewal Procedures
One row per document type. **Maintained by the operator — not the client.** Claude reads this database when creating calendar renewal events. Update it here to change renewal links, steps, or processing times across all future calendar events.
Columns: Document Type (Title — must match exactly: e.g. "Work Permit — Singapore", "Passport — United Kingdom") · Renewal URL (URL) · Required Documents (Text — one item per line) · Processing Time (Text — e.g. "4–6 weeks") · Issuing Authority (Text) · Steps (Text — numbered list) · Notes (Text — warnings, seasonal delays, exceptions) · Last Updated (Date)

**Pre-populate Renewal Procedures before going live.** Starter rows to add:
- Work Permit — Singapore → mom.gov.sg/passes-and-permits/work-permit-for-foreign-worker/renew
- Employment Pass — Singapore → mom.gov.sg/passes-and-permits/employment-pass/renew
- Dependent's Pass — Singapore → mom.gov.sg/passes-and-permits/dependants-pass/renew
- Passport — Singapore → ica.gov.sg/documents/passport/renew-singapore-passport
- IC/NRIC — Singapore → ica.gov.sg/documents/ic/update-nric

Add more rows as you onboard clients with different document types.

### Insurance Policies
One row per policy. Linked to Household Members and Vendors.
Columns: Policy Name (Title) · Coverage Type (Select: Health, Life, Travel, Home, Motor, Personal Accident, Critical Illness, Helper, Other) · Insured (Relation → Household Members) · Insurer (Relation → Vendors) · Policy Number (Text) · Policy Start (Date) · Renewal Date (Date) · Annual Premium (Number) · Premium Frequency (Select: Monthly, Quarterly, Semi-annual, Annual) · Riders (Text — one per line, e.g. "Critical Illness Rider $200k") · Beneficiaries (Text — name + percentage, one per line) · Coverage Amount (Number) · Agent Name (Text) · Agent Contact (Text — phone or email) · Claim Process (Text) · Claim Contact (Text) · Policy Document (Relation → Documents) · Claims (Relation → Medical Records) · Premium Charges (Relation → Household Tracker) · Status (Select: Active, Lapsed, Pending Renewal, Cancelled, Needs Family Input) · Question for Family (Text) · Calendar Event ID (Text — hidden) · Last Synced (Date — hidden) · Notes (Text — exclusions, special conditions)

### Schedule
One row per recurring activity. Linked to Household Members and Vendors.
Columns: Activity (Title) · Child (Relation → Household Members) · Day (Multi-select: Mon, Tue, Wed, Thu, Fri, Sat, Sun) · Start Time (Text — e.g. "7:30am") · End Time (Text) · Location (Text) · Map Link (URL) · Category (Select: School, Enrichment, Sports, Medical, Family, Other) · Recurrence (Select: Weekly, Bi-weekly, Monthly, Per Term, One-off) · Term (Multi-select: Term 1, Term 2, Term 3, Term 4, School Holiday, Year-round) · Items to Bring (Text) · Pickup By (Relation → Household Members) · Vendor (Relation → Vendors) · Next Session (Date — auto-updated to next upcoming occurrence) · Status (Select: Active, Paused, Cancelled, Needs Family Input) · Question for Family (Text) · Calendar Event ID (Text — hidden, recurring series ID) · Last Synced (Date — hidden) · Notes (Text)

### Medical Records
One row per visit or medical event. Linked to Vendors and Insurance Policies.
Columns: Record (Title) · Clinic (Relation → Vendors) · Insurance Policy (Relation → Insurance Policies) · Date (Date) · Type (Select: Consultation, Vaccination, Specialist Referral, Emergency, Annual Check, Invoice, Dental, Other) · Diagnosis / Notes (Text) · Amount (Number) · Insurance Claim (Select: Not Applicable, Pending, Submitted, Approved, Rejected) · Follow-up Date (Date) · Follow-up Notes (Text) · Receipt (File) · Status (Select: Logged, Needs Family Input, Resolved) · Question for Family (Text) · Calendar Event ID (Text — hidden, for follow-up calendar event) · Last Synced (Date — hidden) · Notes (Text)

### Payments
One row per confirmed payment. Linked to Household Tracker and Household Members.
Columns: Payment ID (Title — e.g. "SP Group — 2026-06-01") · Bill (Relation → Household Tracker) · Date Paid (Date) · Amount Paid (Number) · Payment Method (Select: Credit Card, Debit Card, Cash, Bank Transfer, PayNow, Other) · Source (Select: Email confirmation, WA screenshot, Statement, Manual entry) · Paid By (Relation → Household Members) · Card Used (Text — for points tracking, e.g. "DBS Altitude Visa") · Receipt (File) · Bill Source File (Rollup → Bill · Source File) · Notes (Text)

### School Calendar Events
One row per school event. Linked to Vendors (schools are stored as vendors).
Columns: Event (Title — e.g. "Sparkletots — Parent-Teacher Conference") · Type (Select: Term, Holiday, Sports Day, Speech Day, PSLE, Open House, Parent Meeting, Examination, Other) · School (Relation → Vendors) · Start Date (Date) · End Date (Date — same as Start Date for single-day events) · Description (Text) · Calendar Event ID (Text — hidden) · Last Synced (Date — hidden)

**After building all schemas, create the views.** Each database needs filtered view tabs so the client and agent can find the right data quickly. Full view specs (names, types, filters, sorts, groups) for all ten databases are in `setup/notion-database-build.md` under each database's "Views to create" section. Build the views before populating data.

Add database names and IDs to variables.md:
- `NOTION_DATABASE` = exact name of Household Tracker
- `VENDOR_DATABASE` = exact name of Vendors
- `MEMBERS_DATABASE` = exact name of Household Members
- `DOCUMENTS_DATABASE` = exact name of Documents
- `RENEWAL_PROCEDURES_DATABASE` = exact name of Renewal Procedures

Add IDs for the five new databases (open each in Notion → copy the 32-character ID from the URL):
- `INSURANCE_POLICIES_ID`
- `SCHEDULE_DATABASE_ID`
- `MEDICAL_RECORDS_ID`
- `PAYMENTS_DATABASE_ID`
- `SCHOOL_CALENDAR_ID`

---

## [ON CALL] 6. Parse existing household spreadsheet (15 min, if applicable)

If the client has an existing Excel or CSV file, this step replaces most manual data entry.
Open `prompts/intake/excel-intake.md` and follow the data handling rule there before proceeding.

**Non-sensitive data (via Claude):**
1. Ask the client to place their spreadsheet in the shared Google Drive folder
2. Open it on your screen — this is your reference throughout the call
3. Export or copy only the vendor/bills and activity schedule columns — no personal info
4. Share that sanitised extract into the Claude chat
5. Run the prompt in `prompts/intake/excel-intake.md`
6. Review output, correct vendor names and aliases, copy into Notion Vendors
7. Add activities to the Schedule database in Notion — one row per activity with day, time, location, items needed, and pickup person

**Sensitive data (directly into Notion — never through Claude):**
8. Open Notion Household Members database and the client's Excel side by side
9. Enter manually: names, DOBs, IC/FIN/passport numbers and expiries, contact numbers,
   medical notes, insurance policies, work permit details for helpers
10. The Excel file stays in Google Drive as the source document — do not paste into Claude

After this step, skip or abbreviate Steps 8–9 for data already captured.

---

## [ON CALL] 7. Populate Household Members and Schedule in Notion (20 min, or top up after Step 6)

All household composition data lives in Notion — not in any local file.

Open the **Household Members** database and the **Schedule** database side by side with the client on screen share.

**Household Members — one row per person:**
- Parents: full name, contact number, email, notification preferences (Notify field)
- Children: full name, school (Relation → Vendors), date of birth
- Grandparents: full name, pickup days (Pickup Days multi-select)
- Helper: full name, off days, pickup days, departure lead time (minutes before leaving for prep alert — default 30)

**Schedule — one row per recurring activity:**
Go through every regular activity with the client:
- What day and time?
- Where? (Location + Map Link)
- What does the child need to bring? (Items to Bring)
- Who does pickup? (Pickup By → Household Members)
- Linked child (Child → Household Members)
- Vendor if applicable (Vendor → Vendors)

This is the most time-consuming part. Don't rush it — the Schedule database drives departure alerts and pickup routing.

---

## [ON CALL] 8. Populate the Vendors (15 min, or top up after Step 6)

In Notion, open the Vendors and add a row for every regular bill and expense. Work through the list with the client:

- Utilities (electricity, water, internet, phone)
- School fees — one row per school
- Enrichment and tuition — one row per vendor
- Subscriptions (Netflix, Spotify, etc.)
- Insurance (home, car, life, helper)
- Condo / estate management
- Helper agency (if on monthly plan)
- Medical (regular clinic, dental)
- Government (season parking, road tax, etc.)

For each row, get:
- Canonical vendor name (exactly as it appears on invoices)
- Aliases (any other names it might appear as — check past emails)
- UEN / PayNow number (check a past invoice or the vendor's website)
- Typical amount
- Recurrence
- Account number (their customer/account number with that vendor)
- Which card they usually pay with (for points tracking)

**Do not skip aliases.** This is the hallucination guardrail. "SP Group", "SP Services", and "Singapore Power" all need to resolve to one canonical row.

---

## [ON CALL] 9. Populate the Household Members table (10 min, or top up after Step 6)

Add a row for each household member: both parents, all children, involved grandparents, helper(s).

For helpers: get work permit number and expiry date — this triggers the renewal reminder 60 days out.
For grandparents and children: IC number and expiry if applicable.
Medical notes: any allergies, regular medications, known conditions.

Sensitive data — confirm the client is comfortable with this being in Notion. Their Notion workspace, their data.

---

## [ON CALL] 10. Set up Gmail filter (5 min)

In the client's Gmail (screen share):
1. Settings (gear icon) → See all settings → Filters and Blocked Addresses → Create a new filter
2. In **Has the words**:
   ```
   invoice OR receipt OR bill OR statement OR "due date" OR "payment due" OR renewal OR "amount due" OR fee
   ```
3. Create filter → check **Forward it to** → enter the forwarding address → Save
4. Repeat for second parent's Gmail if they manage separate inboxes

Test: send a dummy email with "invoice" in the subject to the client's Gmail. Confirm it appears in the forwarding inbox within a minute.

---

## [ON CALL] 11. Set up Google Calendar sub-calendars (5 min)

In the client's Google Calendar:
1. Left sidebar → + next to Other calendars → Create new calendar
2. Create four: **Family**, **Kids**, **Household**, **Medical**
3. Share each calendar:
   - Family → all household members
   - Kids → parents, helper, involved grandparents
   - Household → parents, helper
   - Medical → parents only

To share: click the three dots next to each calendar → Settings and sharing → Share with specific people → add Gmail address.

For helper and grandparents without Gmail: either create a Google account for them or share via the public calendar link (view-only).

---

## [CLIENT MAC] 11. Install Claude Desktop and set up Dispatch (10 min)

**On the client's Mac:**
1. Go to claude.ai/download
2. Download the Mac version and install
3. Open Claude Desktop
4. Sign in — use the shared household Anthropic account (create one at anthropic.com if needed, using the forwarding email address or a dedicated household email)

**On both parents' phones:**
1. Download the Claude app (iOS or Android)
2. Sign into the same shared household account
3. Open the household project — this is Dispatch
4. Confirm both parents can see the same project and conversation thread

Dispatch is the shared intake channel. Both parents drop WA screenshots and forwarded messages into this thread throughout the day. Claude processes each item as it arrives.

---

## [CLIENT MAC] 12. Set up the Claude project (5 min)

In Claude Desktop:
1. Click **Projects** in the left sidebar → **New Project**
2. Name it: `Within Reach — [Household Name]`
3. Set the project folder to the Google Drive folder:
   - Browse to: `Google Drive → My Drive → Within Reach — [Household Name]`
4. Claude will read CLAUDE.md and load the plugin automatically

Confirm by typing: `What files have you loaded?`
Claude should list variables.md, household.md, and the context files.

---

## [PRE-CALL] 13. Verify MCP packages (5 min)

**Do not proceed to MCP connection until this step passes.**

Open `setup/mcp-packages.md` and confirm the status of each package:

- **Notion** (`@notionhq/notion-mcp-server`) — verified. Safe to connect.
- **Google Calendar** — check current status. If still marked `UNVERIFIED`, resolve before the call. Do not connect an unverified package to a client account.
- **Gmail** — check current status. Same rule applies.

To verify an unverified package, run the npx dry-run test described in mcp-packages.md. Only mark a package verified after confirming it connects without error.

If either Google package is unverified on the day of the call: connect Notion only, complete the WhatsApp intake test, and schedule a follow-up to connect the Google MCPs once verified.

---

## [CLIENT MAC] 13. Connect MCPs (10 min)

In Claude Desktop → Settings → MCP Servers, connect each verified package:

**Notion**
- Search MCP directory for Notion
- Connect → authenticate with the client's Notion account
- Confirm access to their workspace

**Google Calendar**
- Search MCP directory for Google Calendar
- Connect → authenticate with the client's Google account
- Confirm access to the four sub-calendars

**Gmail (forwarding address)**
- Search MCP directory for Gmail
- Connect → authenticate with the forwarding inbox account
- This is the household inbox, not their personal Gmail

---

## [CLIENT MAC] 14. Install Morning Scan (5 min)

Morning Scan is the scheduled agent that runs at 5am daily. It is generated per-client from a template — do not copy the demo instance.

1. Open `skills/morning-scan/morning-scan.template.md` in this repo
2. Fill every `[BRACKETED]` field using the client's completed variables.md and household.md
3. Remove all comment lines (lines starting with `#`)
4. In Claude Desktop → **Scheduled** → **New scheduled task**
5. Paste the filled contents as the task prompt
6. Set schedule: daily at 5:00am (client's local time)
7. Name the task: `Morning Scan — [DASHBOARD_NAME]`
8. Click **Run now** once to pre-approve all MCP tool calls — the first automated run will not pause for permissions
9. Confirm the run completes without errors (empty inbox is fine)

---

## [CLIENT MAC] 15. Test run (15 min)

### Test 1 — WhatsApp intake
1. On the client's phone, install the Claude app and sign into the shared household account
2. Open the household project in the Claude app
3. Take a screenshot of any invoice or bill (real or dummy)
4. Share it into the project chat from the Claude app
5. Verify: Claude classifies it, logs a Notion row, creates a calendar reminder
6. Check the Notion Household Tracker — confirm the row is correct

**MCP check:** if Claude parses the image but does not log to Notion or create a calendar event,
the MCP connections are not carrying across to the mobile session. In this case:
- Check that MCPs are configured at the project level, not session level
- As a fallback, the client can share WA screenshots by opening claude.ai in their phone browser
  and accessing the project from there
- Note the outcome and advise the client accordingly

### Test 2 — Email intake
1. Forward any invoice to the forwarding address
2. In Claude, type: `check my email`
3. Verify: email is parsed, vendor is matched, Notion row created, calendar reminder set
4. If vendor is unrecognised: add it to the Vendors and re-run

### Test 3 — Morning Scan digest delivery
1. In Claude, type: `run morning scan`
2. Verify: Morning Scan runs to completion (Steps 1–12 in the skill)
3. Check all three digest surfaces:
   - **Email** — both PARENT1_EMAIL and PARENT2_EMAIL receive the Family Briefing email. If not received within 2 minutes, check spam. If still missing, confirm the forwarding address in variables.md is set as the sender and that both parent emails are correct.
   - **Google Calendar** — a "📋" event appears on the Family calendar at 7am today
   - **Notion Dashboard** — the intro callout on the Dashboard page shows today's briefing
4. If any surface is missing: note which one and resolve before sign-off (see error handling in the Morning Scan skill)

### Test 4 — Member expiry
1. In the Household Members table, temporarily set one ID Expiry to a date within 60 days
2. In Claude, type: `run the member expiry check`
3. Verify: a renewal reminder row appears in Household Tracker and a calendar event is created
4. Reset the test expiry date

**Do not sign off until all four tests pass cleanly.**

---

## [HANDOVER] 16. Brief the client (5 min)

Hand them `setup/client-brief.md` (printed or shared as a PDF).

Walk through:
1. The two actions they need to do — WA screenshot share, email forward
2. Where to find their Notion tracker
3. How to confirm a payment ("Paid the SingTel bill on my DBS card")
4. What to do if something looks wrong ("Correct the [vendor] amount to [X]")
5. Your contact details for anything the assistant can't resolve

---

## Post-onboarding checklist

- [ ] variables.md fully completed and saved (all database names and collection URLs included)
- [ ] Household Members database populated for all household members
- [ ] Schedule database populated with all recurring activities
- [ ] All 14 Notion databases built by the onboarding assistant
- [ ] Renewal Procedures database pre-populated with document types relevant to this client
- [ ] Documents database populated for all household members (via CSV import — never through Claude chat)
- [ ] Gmail filter active and tested
- [ ] Four Google Calendar sub-calendars created and shared
- [ ] Claude project pointing to Google Drive folder
- [ ] Three MCPs connected and authenticated
- [ ] Scheduled task active and pre-approved
- [ ] All three test runs passed
- [ ] Client brief handed over
- [ ] Your contact details given to client
