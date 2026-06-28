# Client Onboarding Guide

Written for the operator. Complete every step in order. Do not go live until the test run in Step 13 passes cleanly.

Estimated time: 60–90 minutes per client.

---

## Step 1 — Install the assistant software on the client's Mac

The Within Reach repo is the operator software. It installs to a hidden folder on the client's machine — they never interact with it directly.

Open Terminal on the client's Mac:

```bash
git clone https://github.com/parentwithinreach/Within-Reach-Family-Assistant.git ~/.within-reach
```

If prompted for credentials: username is `parentwithinreach`, password is your personal access token (generate one in GitHub → Settings → Developer settings → Personal access tokens if needed).

This installs the full assistant — all context files, prompts, and skills — to `~/.within-reach`. The client does not need to know this folder exists.

---

## Step 2 — Set the working directory in Claude Code

In the client's Claude Code, set the working directory to `~/.within-reach`. This is what Claude reads on every session start.

In Claude Code settings or on first launch, point the project folder to:
```
/Users/[client username]/.within-reach
```

---

## Step 3 — Create the client's config files

Two files are client-specific and must be created from the templates. Run in Terminal:

```bash
cp ~/.within-reach/variables.template.md ~/.within-reach/variables.md
cp ~/.within-reach/household.template.md ~/.within-reach/household.md
```

These are the only files the client (or operator) will ever edit. Everything else in `~/.within-reach` is read-only operator config — do not modify it per-client.

---

## Step 4 — Fill in variables.md

Open `~/.within-reach/variables.md` and complete all fields. You will need the Notion database IDs from Step 5 and calendar IDs from Step 6 — leave those blank for now and return to fill them in after those steps.

Fields to complete now:

| Variable | What to enter |
|---|---|
| HOUSEHOLD_NAME | Family surname or identifier, e.g. "The Smiths" |
| CLIENT_WORKSPACE_FOLDER | `/Users/[client username]/.within-reach` |
| EMAIL_PROVIDER | Gmail or Outlook |
| EMAIL_FORWARDING_ADDRESS | The dedicated inbox address (create in Step 9) |
| PARENT1_EMAIL | Parent 1's personal email |
| PARENT2_EMAIL | Parent 2's personal email |
| POINTS_TRACKING_OPT_IN | false (change to true if client opts in) |

Leave all Notion IDs and Calendar IDs blank until Steps 7 and 8 are complete. Return to fill them in at Step 10.

---

## Step 5 — Fill in household.md

Go through `~/.within-reach/household.md` with the client on the call. Fill in:

- **Children** — name, school, year for each child
- **Parents** — names, confirm default notification and ownership settings, add or remove options as needed
- **Grandparents** — names, assigned pickup days, notification preferences
- **Helper** — name, departure lead time (default 30 minutes)
- **Activities Reference** — every regular activity per child: day, time, location, items needed, who does pickup

This section takes the most time. Do it live with the client — they know their schedule, you configure it.

---

## Step 6 — Connect the Notion MCP

In the client's Claude Code session, connect the Notion MCP first — you need it to build the databases in the next step.

Claude Code → Settings → MCP → Add → Notion → authenticate with the client's Notion account → confirm active.

---

## Step 7 — Build the Notion databases

The demolimfamily workspace is the reference template. Because Notion does not allow cross-workspace duplication via MCP, Claude creates all databases fresh in the client's workspace using the demolimfamily schemas below.

In the client's Claude Code session, paste:

> "Create the following 9 databases and a dashboard page in my Notion workspace, using these exact names and schemas. Create databases without relation fields first, then wire the relations once all databases exist. After each database is created, give me the database ID from the URL."

**Creation order** (to avoid relation dependency errors): Payments → Household Tracker → Vendor DB → Members → Documents → Insurance Policies → Schedule → Medical Records → School Calendar Events. Then wire relations. Then create the dashboard page.

---

### 1. Household Tracker

Title field: **Bill**

| Column | Type | Options |
|---|---|---|
| Type | Select | Payment, Reminder, Renewal, Form/Admin, Receipt |
| Amount | Number | |
| Due Date | Date | |
| Recurrence | Select | One-off, Weekly, Fortnightly, Monthly, Quarterly, Per Term, Annual |
| Status | Select | Pending, Paid, Done, Cancelled, Needs Family Input |
| Action Required | Text | |
| Payment Link | URL | |
| UEN/PayNow | Text | |
| Source File | File | |
| Question for Family | Text | |
| Notes | Text | |
| Calendar Event ID | Text | Hidden |
| Last Synced | Date | Hidden |
| Vendor | Relation → Vendor DB | |
| Member | Relation → Members | |
| Insurance | Relation → Insurance Policies | |
| Payments | Relation → Payments | |

---

### 2. Vendor DB

Title field: **Vendor Name**

| Column | Type | Options |
|---|---|---|
| Category | Select | Bills, Subscriptions, School, Enrichment, Medical, Insurance, Household, Government, Helper Agency, Other |
| Status | Select | Active, Cancelled, On Hold |
| Aliases | Text | One per line, lowercase. Used for fuzzy matching. |
| UEN/PayNow | Text | |
| Payment Link | URL | |
| Typical Amount | Number | |
| Recurrence | Select | Weekly, Fortnightly, Monthly, Quarterly, Annual, Per Term, One-off |
| Account Number | Text | |
| Preferred Payment Card | Text | |
| Vendor Email | Email | |
| Vendor Phone | Phone | |
| Website | URL | |
| Address | Text | |
| Notes | Text | For clinics: doctor name, specialty, opening hours, panel info |
| Expected Document Type | Multi-select | Insurance Policy, Enrolment Letter, Work Permit, Tenancy Agreement, Service Contract, None |
| Form Teacher | Text | School-only: Name + email |
| Subject Teachers | Text | School-only: One per line |
| Principal | Text | School-only |
| CCAs | Text | School-only |
| Tracker Entries | Relation → Household Tracker | |
| Members Linked | Relation → Members | Children attending / patients / helpers from agency |
| Insurance Policies (as Insurer) | Relation → Insurance Policies | |
| Medical Records (as Clinic) | Relation → Medical Records | |
| Schedule | Relation → Schedule | |
| School Calendar Events | Relation → School Calendar Events | |

**Populate Vendor DB during onboarding.** Go through every regular bill and expense: utilities, school fees, enrichment, subscriptions, insurance, condo management, helper agency, medical clinics. Add a row for each. Get UEN numbers from past invoices. This prevents hallucinations during intake.

---

### 3. Members

Title field: **Full Name**

| Column | Type | Options |
|---|---|---|
| Role | Select | Parent, Child, Grandparent, Helper, Other |
| Date of Birth | Date | |
| Contact Number | Phone | |
| Email | Email | |
| Emergency Contact | Text | |
| Medical Notes | Text | Allergies, conditions, regular medications |
| Notes | Text | |
| Color | Select | Lavender, Sage, Grape, Flamingo, Banana, Tangerine, Peacock, Graphite, Blueberry, Basil, Tomato |
| Notify | Multi-select | Daily Digest, Bills, Renewals, Schedule Changes, Document Expiry, Pickup Reminders, Medical, Forms Due, Grocery |
| Pickup Days | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun |
| Off Days | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun — helper-specific |
| Departure Lead Time | Number | Helper-specific: minutes before departure for prep alert |
| Calendar Event IDs | Text | Hidden |
| Last Synced | Date | Hidden |
| Activities | Relation → Schedule | |
| Pickup Duties | Relation → Schedule | |
| Bills & Obligations | Relation → Household Tracker | |
| Payments Made | Relation → Payments | |
| Insurance Policies | Relation → Insurance Policies | |
| Medical Records | Relation → Medical Records | |
| Documents | Relation → Documents | |
| Vendors | Relation → Vendor DB | |

Add a row for each household member: both parents, all children, involved grandparents, helper(s).

---

### 4. Documents

Title field: **Document Name**

| Column | Type | Options |
|---|---|---|
| Document Type | Select | Passport, IC/NRIC, Birth Certificate, Driving Licence, Work Permit, Employment Pass, S Pass, Dependent Pass, LTVP, FIN, Insurance Policy, Tenancy Agreement, Enrolment Letter, Service Contract, Other |
| Status | Select | Valid, Expired, Renewed, Cancelled, Needs Family Input |
| Expiry Date | Date | |
| Issue Date | Date | |
| Document Number | Text | Optional — sensitive numbers should live in 1Password |
| Country | Text | |
| Google Drive Link | URL | Or 1Password URL to the actual file |
| Notes | Text | |
| Question for Family | Text | |
| Calendar Event IDs | Text | Hidden: 180/60/2 day alert event IDs |
| Last Synced | Date | Hidden |
| Holder | Relation → Members | |
| Insurance Policy Link | Relation → Insurance Policies | |

---

### 5. Insurance Policies

Title field: **Policy Name**

| Column | Type | Options |
|---|---|---|
| Coverage Type | Select | Health, Life, Travel, Home, Motor, Personal Accident, Critical Illness, Helper, Other |
| Status | Select | Active, Lapsed, Pending Renewal, Cancelled, Needs Family Input |
| Policy Number | Text | |
| Annual Premium | Number | |
| Coverage Amount | Number | |
| Premium Frequency | Select | Monthly, Quarterly, Semi-annual, Annual |
| Policy Start | Date | |
| Renewal Date | Date | |
| Agent Name | Text | |
| Agent Contact | Text | Phone or email |
| Claim Contact | Text | |
| Claim Process | Text | |
| Beneficiaries | Text | Name + percentage, one per line |
| Riders | Text | One per line, e.g. Critical Illness Rider $200k |
| Notes | Text | Exclusions, special conditions |
| Question for Family | Text | |
| Calendar Event ID | Text | Hidden |
| Last Synced | Date | Hidden |
| Insured | Relation → Members | |
| Insurer | Relation → Vendor DB | |
| Policy Document | Relation → Documents | |
| Premium Charges | Relation → Household Tracker | |
| Claims | Relation → Medical Records | |

---

### 6. Schedule

Title field: **Activity**

| Column | Type | Options |
|---|---|---|
| Category | Select | School, Enrichment, Sports, Medical, Family, Other |
| Status | Select | Active, Paused, Cancelled, Needs Family Input |
| Day | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun |
| Start Time | Text | e.g. 7:30am |
| End Time | Text | |
| Location | Text | |
| Map Link | URL | |
| Items to Bring | Text | |
| Recurrence | Select | Weekly, Bi-weekly, Monthly, Per Term, One-off |
| Term | Multi-select | Term 1, Term 2, Term 3, Term 4, School Holiday, Year-round |
| Next Session | Date | Auto-updated to next upcoming occurrence |
| Notes | Text | |
| Question for Family | Text | |
| Calendar Event ID | Text | Hidden: recurring series ID |
| Last Synced | Date | Hidden |
| Child | Relation → Members | |
| Pickup By | Relation → Members | |
| Vendor | Relation → Vendor DB | |

---

### 7. Medical Records

Title field: **Record**

| Column | Type | Options |
|---|---|---|
| Type | Select | Consultation, Vaccination, Specialist Referral, Emergency, Annual Check, Invoice, Dental, Other |
| Status | Select | Logged, Needs Family Input, Resolved |
| Date | Date | |
| Amount | Number | |
| Diagnosis / Notes | Text | |
| Follow-up Date | Date | |
| Follow-up Notes | Text | |
| Insurance Claim | Select | Not Applicable, Pending, Submitted, Approved, Rejected |
| Notes | Text | |
| Question for Family | Text | |
| Receipt | File | |
| Calendar Event ID | Text | Hidden: for follow-up calendar event |
| Last Synced | Date | Hidden |
| Patient | Relation → Members | |
| Clinic | Relation → Vendor DB | |
| Insurance Policy | Relation → Insurance Policies | |

---

### 8. Payments

Title field: **Payment ID**

| Column | Type | Options |
|---|---|---|
| Amount Paid | Number | |
| Payment Method | Select | Credit Card, Debit Card, Cash, Bank Transfer, PayNow, Other |
| Date Paid | Date | |
| Card Used | Text | For points tracking, e.g. DBS Altitude Visa |
| Source | Select | Email confirmation, WA screenshot, Statement, Manual entry |
| Notes | Text | |
| Receipt | File | |
| Bill | Relation → Household Tracker | |
| Paid By | Relation → Members | |

---

### 9. School Calendar Events

Title field: **Event**

| Column | Type | Options |
|---|---|---|
| Type | Select | Term, Holiday, Sports Day, Speech Day, PSLE, Open House, Parent Meeting, Examination, Other |
| Start Date | Date | |
| End Date | Date | Same as Start Date for single-day events |
| Description | Text | |
| Calendar Event ID | Text | Hidden |
| Last Synced | Date | Hidden |
| School | Relation → Vendor DB | |

---

### Dashboard page

After all 9 databases are created, create a new Notion page titled **[Household Name] Dashboard** (e.g. "Lim Family Dashboard").

Add linked database views for each of the 9 databases. The layout — column arrangement, filtered views, groupings — is set up manually to match the demolimfamily dashboard. Refer to the demolimfamily workspace for the exact view configuration.

---

## Step 8 — Set up Google Calendar sub-calendars

In the client's Google Calendar account:

1. Create four sub-calendars: **Family**, **Kids**, **Household**, **Medical**
2. Share calendars with the right people:

| Calendar | Share with |
|---|---|
| Family | All household members |
| Kids | Parents, Helper, involved Grandparents |
| Household | Parents, Helper |
| Medical | Parents only |

To share: click the three dots next to each calendar → Settings and sharing → Share with specific people → add their Google account email.

For grandparents and helpers who don't have Google accounts, share via a Google account you create for them, or use the public calendar link (view-only).

---

## Step 9 — Set up the email forwarding inbox

### Create the forwarding address

Create a Gmail account for this client: e.g. `smiths.withinreach@gmail.com`
This is the address Claude monitors. Enter it in `EMAIL_FORWARDING_ADDRESS` in variables.md.

### Set up the Gmail filter on the client's personal email

In the client's Gmail:
1. Settings → See all settings → Filters and Blocked Addresses → Create a new filter
2. In **Has the words**, enter:
   ```
   invoice OR receipt OR bill OR statement OR "due date" OR "payment due" OR renewal OR "amount due" OR fee
   ```
3. Click **Create filter**
4. Check **Forward it to** → enter the forwarding address
5. Optionally check **Skip the Inbox**
6. Save

Repeat for the second parent's email if they manage separate accounts.

**For Outlook clients:**
Rules → New Rule → Apply to messages where subject or body contains the keywords above → Forward to the forwarding address.

---

## Step 10 — Complete variables.md with IDs

Now that Notion databases and calendars exist, fill in the remaining fields in `~/.within-reach/variables.md`.

**Notion database IDs** — in Notion, open each database. Copy the 32-character ID from the URL (the string after the last `/` and before any `?`). Fill in:
- `HOUSEHOLD_TRACKER_ID`, `VENDOR_DATABASE_ID`, `MEMBERS_DATABASE_ID`, `DOCUMENTS_DATABASE_ID`, and all other database IDs

**Notion database names** — fill in the exact display names:
- `NOTION_DATABASE`, `VENDOR_DATABASE`, `MEMBERS_DATABASE`, `DOCUMENTS_DATABASE`, `RENEWAL_PROCEDURES_DATABASE`

**Calendar IDs** — in Google Calendar, go to Settings → click each sub-calendar → scroll to "Integrate calendar" → copy the Calendar ID. Fill in:
- `CALENDAR_FAMILY_ID`, `CALENDAR_KIDS_ID`, `CALENDAR_HOUSEHOLD_ID`, `CALENDAR_MEDICAL_ID`

---

## Step 11 — Connect remaining MCPs

Notion is already connected (Step 6). Connect the remaining two:

| MCP | Purpose |
|---|---|
| Google Calendar | Reminder and event creation |
| Gmail (forwarding address) | Email intake scan |

Claude Code → Settings → MCP → Add → authenticate with the relevant account → confirm active.

---

## Step 12 — Install the Gmail attachment reader

The Gmail attachment reader is a local MCP server that lets Claude read email attachments (PDFs, images). It is not part of the repo clone — it must be installed separately on each client machine.

### 12a — Install Node.js

Check if Node.js is installed: open Terminal (Mac) or Command Prompt (Windows) and run `node --version`.

If not installed: download from **nodejs.org** → LTS version → install with defaults.

### 12b — Copy the server files

From your machine, copy these files from `tools/gmail-attachment-reader/` to the client machine at the same relative path inside their `.within-reach` folder:

- `server.mjs`
- `auth-setup.mjs`
- `package.json`
- `credentials.json` ← reusable across clients, do not regenerate

Do **not** copy `token.json` (demolimfamily credentials) or `node_modules` (rebuild on client).

**Mac client path:** `~/.within-reach/tools/gmail-attachment-reader/`
**Windows client path:** `C:\Users\[username]\.within-reach\tools\gmail-attachment-reader\`

### 12c — Install dependencies

On the client machine, in Terminal or Command Prompt:

**Mac:**
```bash
cd ~/.within-reach/tools/gmail-attachment-reader
npm install
```

**Windows:**
```
cd C:\Users\[username]\.within-reach\tools\gmail-attachment-reader
npm install
```

### 12d — Authenticate with the client's forwarding inbox

Run the auth flow on the client machine. This generates a `token.json` specific to their Gmail forwarding address:

**Mac:**
```bash
node auth-setup.mjs
```

**Windows:**
```
node auth-setup.mjs
```

A browser window opens. Sign in as the household forwarding inbox (e.g. `smiths.withinreach@gmail.com`) and click Allow. `token.json` is written automatically.

If port 3000 is in use, something else is running on that port — stop it and retry.

### 12e — Register in Claude Desktop config

**Mac** — open `~/Library/Application Support/Claude/claude_desktop_config.json`

**Windows** — open `%APPDATA%\Claude\claude_desktop_config.json`

Add to the `mcpServers` block:

**Mac:**
```json
"gmail-attachment-reader": {
  "command": "node",
  "args": ["/Users/[username]/.within-reach/tools/gmail-attachment-reader/server.mjs"]
}
```

**Windows:**
```json
"gmail-attachment-reader": {
  "command": "node",
  "args": ["C:\\Users\\[username]\\.within-reach\\tools\\gmail-attachment-reader\\server.mjs"]
}
```

Restart Claude Desktop after saving.

### 12f — Verify

In Claude, type:

> Use the `health_check` tool in gmail-attachment-reader

Expected: "Gmail attachment reader is healthy. OAuth credentials loaded."

---

## Step 13 — Test run

Do not go live without a clean pass on both tests.

### WhatsApp intake test
1. Share a dummy WhatsApp screenshot with Claude (a fake invoice or school notice)
2. Confirm: triage classifies correctly, vendor lookup runs, fields extract accurately, Notion row created, calendar reminder set
3. Check the Notion row — all fields populated as expected

### Email intake test
1. Forward a real or dummy invoice to the forwarding address
2. Trigger manually: type "check my email" in Claude
3. Confirm: email parsed, vendor matched, Notion row created, calendar reminder set

### Member expiry test
1. In the members table, temporarily set one ID Expiry to a date within 60 days
2. Trigger manually: type "run the member expiry check"
3. Confirm a Notion renewal reminder row is created and a calendar event is set
4. Reset the test expiry date

---

## Step 14 — Activate the scheduled task

The 5:30am daily scan is already configured. Confirm it is active:
- Open Claude → Scheduled tasks (sidebar) → `within-reach-email-intake` → status should show as active
- Click **Run now** to pre-approve all MCP tool calls the task needs. This prevents the first automated run from pausing on permission prompts.

---

## Step 15 — Brief the client

Walk the client through the two things they need to do:

1. **WhatsApp intake** — screenshot or forward any bill, invoice, notice, or schedule update directly to Claude. That's it.
2. **Email** — forward any invoice or bill to their household address (`smiths.withinreach@gmail.com`). Claude scans it every morning at 5:30am automatically.

Confirm they know how to reach you if something doesn't log correctly.
