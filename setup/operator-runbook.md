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

**Notion API key:**
1. Go to notion.so/my-integrations → New integration
2. Name it `Within Reach — [Household Name]`
3. Copy the Internal Integration Secret → paste into `NOTION_API_KEY`
4. In Notion, share each database with this integration (open database → ... → Add connections)

**Google credentials (covers Calendar and Gmail):**
1. Go to console.cloud.google.com → create or use an existing project
2. Enable APIs: Google Calendar API, Gmail API
3. APIs & Services → Credentials → Create OAuth 2.0 Client ID (Desktop app)
4. Copy Client ID and Client Secret → paste into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
5. Run the OAuth flow for the client's Google account
   - Scopes needed: `calendar.events`, `gmail.readonly`, `gmail.modify`
6. Paste the refresh token into `GOOGLE_REFRESH_TOKEN`

---

## [PRE-CALL] 4. Create the Gmail forwarding address (5 min)

1. Create a new Gmail account: `[householdname].withinreach@gmail.com`
   - e.g. `smiths.withinreach@gmail.com`
2. Note the address — you'll enter it in variables.md at Step 5

---

## [PRE-CALL] 5. Run /onboard-client (15 min)

In your Claude Code session on this repo:

```
/onboard-client
```

Answer the interview questions. The skill will:
- Collect household composition, member details, and activities
- Collect all Notion database IDs and Google Calendar IDs (have them ready, or skip and fill later)
- Generate `clients/[Dashboard Name] — [Month Year]/variables.md`
- Generate `clients/[Dashboard Name] — [Month Year]/household.md`
- Generate `clients/[Dashboard Name] — [Month Year]/dispatch-instructions.md`
- Generate `clients/[Dashboard Name] — [Month Year]/morning-scan-instructions.md`

If you don't have the Notion IDs yet (databases not built), skip Round 2 and generate variables.md and household.md first. Return to fill IDs after Step 6.

**After the skill completes:**
Copy `variables.md` and `household.md` from `clients/[Dashboard Name] — [Month Year]/` to the **root** of the client machine's `.within-reach` folder. The client machine's CLAUDE.md reads these files from root.

---

## [PRE-CALL] 6. Build the ten Notion databases (20 min)

Log into the client's Notion workspace and create ten databases. Use exactly these names in variables.md.

### Household Tracker
`HOUSEHOLD_TRACKER_ID`

| Column | Type | Options |
|---|---|---|
| Bill (title) | Title | |
| Type | Select | Payment, Reminder, Receipt, Renewal, Form/Admin, Schedule Change, Statement, Unknown |
| Vendor | Relation → Vendor Table | |
| Member | Relation → Household Members | |
| Amount | Number | SGD |
| Due Date | Date | |
| Recurrence | Select | One-off, Monthly, Per term, Annual |
| Action Required | Text | |
| Payment Link | URL | |
| UEN/PayNow | Text | |
| Insurance | Relation → Insurance Policies | |
| Status | Select | Pending, Paid, Done, Needs Family Input, Cancelled |
| Question for Family | Text | |
| Calendar Event ID | Text | |
| Source File | Files | |
| Notes | Text | |

### Vendor Table
`VENDOR_DATABASE_ID`

| Column | Type | Options |
|---|---|---|
| Vendor Name | Title | |
| Aliases | Text | Comma-separated alternate names as they appear on invoices |
| Category | Select | Bills, Subscriptions, School, Enrichment, Medical, Insurance, Household, Government |
| Status | Select | Active, Cancelled, On Hold |
| UEN/PayNow | Text | |
| Payment Link | URL | |
| Typical Amount | Number | |
| Recurrence | Select | Monthly, Quarterly, Annual, Per Term, One-off |
| Account Number | Text | |
| Preferred Payment Card | Text | |
| Vendor Email | Email | |
| Vendor Phone | Phone | |
| Notes | Text | |

**Populate the Vendor Table during onboarding** — see [ON CALL] Step 9.

### Household Members
`MEMBERS_DATABASE_ID`

| Column | Type | |
|---|---|---|
| Full Name | Title | |
| Role | Select | Parent, Child, Grandparent, Helper, Driver, Other |
| Date of Birth | Date | |
| Contact Number | Phone | |
| Email | Email | |
| Emergency Contact | Text | |
| Medical Notes | Text | |
| Doctor/Clinic | Text | |
| Insurance Policy | Text | |
| School/Employer | Text | |
| Notes | Text | |

Add a row for each household member: parents, children, involved grandparents, helpers, drivers.

### Documents
`DOCUMENTS_DATABASE_ID`

One row per document. Linked to Household Members.

| Column | Type | Options |
|---|---|---|
| Document Name | Title | e.g. "Passport — Singapore" |
| Holder | Relation → Household Members | |
| Document Type | Select | Passport, IC/NRIC, Birth Certificate, Driving Licence, Work Permit, Employment Pass, S Pass, Dependent's Pass, Long-Term Visit Pass, FIN, Other |
| Country | Text | |
| Document Number | Text | |
| Issue Date | Date | |
| Expiry Date | Date | |
| Status | Select | Valid, Expired, Renewed, Cancelled |
| Calendar Event IDs | Text | IDs of any renewal alerts already created |
| Question for Family | Text | |
| Notes | Text | |

**Populate via CSV import only — never paste into Claude chat.** Documents contain IC numbers, passport numbers, and FIN numbers.

### Insurance Policies
`INSURANCE_POLICIES_ID`

| Column | Type | Options |
|---|---|---|
| Policy Name | Title | e.g. "AIA Life — Lionel" |
| Holder | Relation → Household Members | |
| Insurer | Text | |
| Policy Number | Text | |
| Type | Select | Life, Health, Home, Motor, Travel, Helper, Other |
| Premium Amount | Number | |
| Premium Frequency | Select | Monthly, Annual, Per Term |
| Next Due Date | Date | |
| Status | Select | Active, Lapsed, Claimed, Cancelled |
| Question for Family | Text | |
| Notes | Text | |

### Schedule
`SCHEDULE_DATABASE_ID`

| Column | Type | |
|---|---|---|
| Event (title) | Title | |
| Member | Relation → Household Members | |
| Date | Date | |
| Time | Text | |
| Location | Text | |
| Items Needed | Text | |
| Who Does Pickup | Text | |
| Status | Select | Confirmed, Cancelled, Rescheduled |
| Notes | Text | |

### Medical Records
`MEDICAL_RECORDS_ID`

| Column | Type | |
|---|---|---|
| Record (title) | Title | |
| Member | Relation → Household Members | |
| Date | Date | |
| Clinic/Doctor | Text | |
| Diagnosis/Notes | Text | |
| Prescription | Text | |
| Follow-up Date | Date | |
| Status | Select | Active, Resolved, Follow-up Needed |

### Payments
`PAYMENTS_DATABASE_ID`

| Column | Type | |
|---|---|---|
| Payment ID (title) | Title | e.g. "SP Group — 7 May 2026" |
| Bill | Relation → Household Tracker | |
| Date Paid | Date | |
| Amount Paid | Number | |
| Payment Method | Select | Credit Card, Debit Card, PayNow, Bank Transfer, Cash, Other |
| Card Used | Text | |
| Paid By | Relation → Household Members | |
| Source | Select | Manual, Receipt, Statement |
| Notes | Text | |

### School Calendar Events
`SCHOOL_CALENDAR_ID`

| Column | Type | |
|---|---|---|
| Event (title) | Title | |
| School | Text | |
| Child | Relation → Household Members | |
| Date | Date | |
| End Date | Date | |
| Type | Select | Holiday, Exam, Activity, Sports Day, Parent Meeting, Open House, Other |
| Action Required | Text | |
| Status | Select | Confirmed, Tentative, Cancelled |
| Notes | Text | |

### Renewal Procedures
`RENEWAL_PROCEDURES_DATABASE` *(name only — this database lives in your operator Notion workspace, not the client's)*

**Maintained by the operator across all clients.** Claude reads this when creating document renewal calendar events. One row per document type.

| Column | Type | |
|---|---|---|
| Document Type | Title | Must match exactly: e.g. "Work Permit — Singapore" |
| Renewal URL | URL | |
| Required Documents | Text | One item per line |
| Processing Time | Text | e.g. "4–6 weeks" |
| Issuing Authority | Text | |
| Steps | Text | Numbered list |
| Notes | Text | Warnings, seasonal delays, exceptions |
| Last Updated | Date | |

Starter rows to add if not already present:
- Work Permit — Singapore → mom.gov.sg/passes-and-permits/work-permit-for-foreign-worker/renew
- Employment Pass — Singapore → mom.gov.sg/passes-and-permits/employment-pass/renew
- Dependent's Pass — Singapore → mom.gov.sg/passes-and-permits/dependants-pass/renew
- Passport — Singapore → ica.gov.sg/documents/passport/renew-singapore-passport
- IC/NRIC — Singapore → ica.gov.sg/documents/ic/update-nric

After building all databases, copy each 32-character ID from Notion into `clients/[Dashboard Name] — [Month Year]/variables.md`.

---

## [PRE-CALL] 7. Verify MCP packages (5 min)

**Do not proceed to MCP connection until this step passes.**

Open `setup/mcp-packages.md` and confirm the status of each package:

- **Notion** (`@notionhq/notion-mcp-server`) — verified. Safe to connect.
- **Google Calendar** — check current status. If marked `UNVERIFIED`, resolve before the call.
- **Gmail** — check current status. Same rule applies.

If either Google package is unverified on the day of the call: connect Notion only, complete the WhatsApp intake test, and schedule a follow-up to connect the Google MCPs once verified.

---

## [ON CALL] 8. Parse existing household spreadsheet (15 min, if applicable)

If the client has an existing Excel or CSV file, this step replaces most manual data entry.
Open `prompts/intake/excel-intake.md` and follow the data handling rule there before proceeding.

**Non-sensitive data (via Claude):**
1. Ask the client to place their spreadsheet in the shared Google Drive folder
2. Export or copy only the vendor/bills and activity schedule columns — no personal info
3. Share that sanitised extract into the Claude chat
4. Run the prompt in `prompts/intake/excel-intake.md`
5. Review output, correct vendor names and aliases, copy into Notion Vendor Table
6. Copy activities reference into household.md

**Sensitive data (directly into Notion — never through Claude):**
7. Open Notion Household Members database and the client's Excel side by side
8. Enter manually: names, DOBs, IC/FIN/passport numbers and expiries, contact numbers, medical notes, insurance policies, work permit details for helpers
9. The Excel file stays in Google Drive as the source document — do not paste into Claude

---

## [ON CALL] 9. Top up household.md (10 min)

Open `clients/[Dashboard Name] — [Month Year]/household.md` (generated by /onboard-client).

Confirm with the client:
- **Activities Reference** — every regular activity per child: day, time, location, items needed, who does pickup. This drives departure alerts and pickup routing — don't skip it.
- **Pickup days** for grandparents (if variable week to week, leave as "variable — triage will ask")
- **Helper departure lead time** (default 30 min — confirm with client)

---

## [ON CALL] 10. Populate the Vendor Table (15 min)

In Notion, add a row for every regular bill and expense:

- Utilities (electricity, water, internet, phone)
- School fees — one row per school
- Enrichment and tuition — one row per vendor
- Subscriptions (Netflix, Spotify, etc.)
- Insurance (home, car, life, helper)
- Condo/estate management
- Helper agency (if on monthly plan)
- Medical (regular clinic, dental)
- Government (season parking, road tax, etc.)

For each row, get:
- Canonical vendor name (exactly as it appears on invoices)
- Aliases (every other name it appears as in emails or screenshots)
- UEN/PayNow number (check a past invoice)
- Typical amount and recurrence
- Account number (customer/account number with the vendor)
- Preferred payment card (for points tracking)

**Do not skip aliases.** This is the hallucination guardrail. "SP Group", "SP Services", and "Singapore Power" must all resolve to one row.

---

## [ON CALL] 11. Populate the Household Members table (10 min)

Add a row for each household member: parents, children, involved grandparents, helpers, drivers.

For helpers: work permit number and expiry date — this triggers the 60-day renewal reminder.
For grandparents and children: IC number and expiry if applicable.
Medical notes: allergies, regular medications, known conditions.

Sensitive data — confirm the client is comfortable with this being in Notion before entering.

---

## [ON CALL] 12. Set up Gmail filter (5 min)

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

## [ON CALL] 13. Set up Google Calendar sub-calendars (5 min)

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

Get the Calendar ID for each: Settings → select the sub-calendar → scroll to "Calendar ID" → copy. Enter these in variables.md.

---

## [CLIENT MAC] 14. Install Claude Desktop (5 min)

**On the client's Mac:**
1. Go to claude.ai/download → download and install the Mac version
2. Open Claude Desktop → sign in with the shared household Anthropic account
   (Create one at anthropic.com if needed — use the forwarding email address or a dedicated household email)

**On both parents' phones:**
1. Download the Claude app (iOS or Android)
2. Sign in to the same shared household account

---

## [CLIENT MAC] 15. Set up the Claude project (10 min)

**Claude Desktop:**
1. Click **Projects** in the left sidebar → **New Project**
2. Name it: `[DASHBOARD_NAME]`
3. Set the project folder to the `.within-reach` folder on the client's machine
4. Claude will read `CLAUDE.md` and load the plugin automatically
5. Confirm by typing: `What files have you loaded?` — Claude should list variables.md, household.md, and the context files

**Paste Dispatch instructions:**
1. Open `clients/[Dashboard Name] — [Month Year]/dispatch-instructions.md` on your machine
2. In Claude Desktop → the project → **Project Instructions**
3. Paste the full contents of dispatch-instructions.md
4. Save

The mobile Claude app uses these project instructions since it cannot read local files. Both desktop and mobile now share the same configuration.

---

## [CLIENT MAC] 16. Connect MCPs (10 min)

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
- Connect → authenticate with the forwarding inbox account (not the client's personal Gmail)
- Confirm access

---

## [CLIENT MAC] 17. Install Morning Scan (5 min)

Morning Scan is the scheduled agent that runs at 5am daily. It is generated per-client by /onboard-client — do not use the template directly.

1. Open `clients/[Dashboard Name] — [Month Year]/morning-scan-instructions.md` on your machine
2. In Claude Desktop → **Scheduled** → **New scheduled task**
3. Paste the full contents as the task prompt
4. Set schedule: daily at 5:00am (client's local time)
5. Name the task: `Morning Scan — [DASHBOARD_NAME]`
6. Click **Run now** once to pre-approve all MCP tool calls — the first automated run will not pause for permissions
7. Confirm the run completes without errors (empty inbox is fine)

---

## [CLIENT MAC] 18. Test run (15 min)

**Do not sign off until all four tests pass cleanly.**

### Test 1 — WhatsApp intake
1. On the client's phone, open the household project in the Claude app
2. Take a screenshot of any invoice or bill (real or dummy)
3. Share it into the project chat from the Claude app
4. Verify: Claude classifies it, logs a Notion row, creates a calendar reminder
5. Check the Notion Household Tracker — confirm the row is correct

If Claude parses the image but does not log to Notion or create a calendar event, the MCPs are not carrying across to the mobile session. Check that MCPs are configured at the project level (not session level). As a fallback, the client can share screenshots via claude.ai in their phone browser.

### Test 2 — Email intake
1. Forward any invoice to the forwarding address
2. In Claude, type: `check my email`
3. Verify: email parsed, vendor matched, Notion row created, calendar reminder set
4. If vendor is unrecognised: add it to the Vendor Table and re-run

### Test 3 — Morning Scan digest delivery
1. In Claude, type: `run morning scan`
2. Verify: Morning Scan runs to completion
3. Check all three digest surfaces:
   - **Email** — both parent email addresses receive the Family Briefing. If not received within 2 minutes, check spam. Confirm parent email addresses in variables.md are correct.
   - **Google Calendar** — a "📋" event appears on the Family calendar at 7am today
   - **Notion Dashboard** — the intro callout on the Dashboard page shows today's briefing
4. If any surface is missing: note which one and resolve before sign-off (see error handling in morning-scan-instructions.md)

### Test 4 — Document expiry
1. In the Documents table, temporarily set one Expiry Date to a date within 60 days
2. In Claude, type: `run morning scan`
3. Verify: a renewal reminder row appears in Household Tracker and a calendar event is created
4. Reset the test expiry date

---

## [HANDOVER] 19. Brief the client (5 min)

Hand them `setup/client-brief.md` (printed or shared as a PDF).

Walk through:
1. The two actions they need to do — WA screenshot share, email forward
2. Where to find their Notion tracker
3. How to confirm a payment: "Paid the SingTel bill on my DBS card"
4. What to do if something looks wrong: "Correct the [vendor] amount to [X]"
5. Your contact details for anything the assistant can't resolve

---

## Post-onboarding checklist

- [ ] /onboard-client run — variables.md and household.md generated
- [ ] variables.md fully completed (all 10 database IDs, 4 calendar IDs, parent emails, forwarding address)
- [ ] household.md fully completed including all activities
- [ ] variables.md and household.md copied to client machine `.within-reach` root
- [ ] Ten Notion databases created and all IDs entered in variables.md
- [ ] Renewal Procedures database pre-populated (operator workspace)
- [ ] Documents database populated for all household members (CSV import — never through Claude chat)
- [ ] Vendor Table populated with all regular vendors and aliases
- [ ] Gmail filter active and tested
- [ ] Four Google Calendar sub-calendars created and shared; Calendar IDs in variables.md
- [ ] dispatch-instructions.md pasted into Claude project Instructions
- [ ] Three MCPs connected and authenticated
- [ ] Morning Scan installed as scheduled task and pre-approved
- [ ] All four tests passed
- [ ] Client brief handed over
- [ ] Your contact details given to client
