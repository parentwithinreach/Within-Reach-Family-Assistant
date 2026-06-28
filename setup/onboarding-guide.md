# Client Onboarding Guide

Written for the operator. Complete every step in order. Do not go live until the test run in Step 9 passes cleanly.

Estimated time: 60–90 minutes per client.

---

## Step 1 — Create the client's Google Drive folder

In your Google Drive, create a new folder:
`Within Reach — [Household Name]`

Share it with the client's Google account so both you and the client have access.
This folder is the working directory for their entire plugin. All config files live here.

---

## Step 2 — Clone the plugin repo into the folder

Open Terminal. Navigate to the client's Google Drive folder:

```
cd ~/Google\ Drive/My\ Drive/Within\ Reach\ —\ [Household\ Name]
git clone https://github.com/parentwithinreach/Within-Reach-Family-Assistant.git .
```

The `.` at the end clones into the current folder rather than creating a subfolder.

If prompted for credentials: username is `parentwithinreach`, password is your personal access token.

---

## Step 3 — Fill in variables.md

Copy the template and fill in all fields:

```
cp variables.template.md variables.md
```

Open variables.md and complete:

| Variable | What to enter |
|---|---|
| HOUSEHOLD_NAME | Family surname or identifier, e.g. "The Smiths" |
| CLIENT_WORKSPACE_FOLDER | Full path to this Google Drive folder |
| NOTION_DATABASE | Exact name of the bill/deadline tracker (create in Step 5) |
| VENDOR_DATABASE | Exact name of the Vendors database (create in Step 5) |
| MEMBERS_DATABASE | Exact name of the Household Members database (create in Step 5) |
| CALENDAR_FAMILY | Name of the Family sub-calendar (create in Step 6) |
| CALENDAR_KIDS | Name of the Kids sub-calendar |
| CALENDAR_HOUSEHOLD | Name of the Household sub-calendar |
| CALENDAR_MEDICAL | Name of the Medical sub-calendar |
| FIRST_REMINDER_DAYS | Default: 7 |
| SECOND_REMINDER_DAYS | Default: 2 |
| ID_EXPIRY_REMINDER_DAYS | Default: 60 |
| EMAIL_PROVIDER | Gmail or Outlook |
| EMAIL_MODE | forwarding (default) |
| EMAIL_FORWARDING_ADDRESS | The dedicated inbox address (create in Step 7) |
| POINTS_TRACKING_OPT_IN | false (change to true if client opts in) |

---

## Step 4 — Populate Household Members and Schedule in Notion

`household.md` is a universal query guide checked into the repo — do not copy or edit it. All household data lives in Notion.

With the client on the call, populate two databases directly in their Notion workspace:

**Household Members** — one row per person:
- Add parents, children, grandparents, helper
- Fill in: Full Name, Role, Contact Number, Email, Notify (multi-select), Pickup Days (grandparents/helper), Off Days (helper), Departure Lead Time (helper)

**Schedule** — one row per recurring activity:
- Add every regular activity per child: school, enrichment, sports
- Fill in: Activity, Child (relation), Day, Start Time, End Time, Location, Items to Bring, Pickup By (relation), Vendor (relation), Recurrence, Status

This section takes the most time. Do it live with the client — they know their schedule.

Refer to `setup/notion-database-build.md` for the full field schemas if any column is unclear.

---

## Step 5 — Build all Notion databases

Create all ten in the client's Notion workspace. Use exact names matching variables.md.

Refer to `setup/notion-database-build.md` for the full build order, schemas, and views.
In summary:

### Bill / Deadline Tracker (NOTION_DATABASE)

| Column | Type | Options |
|---|---|---|
| Type | Select | Payment, Reminder, Receipt, Renewal, Form/Admin, Schedule Change |
| Source | Title | |
| Amount | Text | |
| Due Date | Date | |
| Recurrence | Select | One-off, Monthly, Per term, Annual |
| Action Required | Text | |
| Payment Link | URL | |
| UEN / PayNow | Text | |
| Payment Method | Select | Credit Card, Debit Card, Cash, Bank Transfer, PayNow, Other |
| Card Used | Text | |
| Status | Select | Pending, Paid, Done, Cancelled |
| Notes | Text | |

### Vendors (VENDOR_DATABASE)

| Column | Type | Options |
|---|---|---|
| Vendor Name | Title | |
| Aliases | Text | Comma-separated alternate names as they appear on invoices |
| Category | Select | Bills, Subscriptions, School, Enrichment, Medical, Insurance, Household, Government |
| Status | Select | Active, Cancelled, On Hold |
| UEN / PayNow | Text | |
| Payment Link | URL | |
| Typical Amount | Number | |
| Recurrence | Select | Monthly, Quarterly, Annual, Per Term, One-off |
| Account Number | Text | |
| Preferred Payment Card | Text | |
| Vendor Email | Email | |
| Vendor Phone | Phone | |
| Notes | Text | |

**Populate Vendors during onboarding.** Go through the client's regular bills and expenses — school fees, utilities, subscriptions, enrichment classes, insurance, condo management, domestic helper agency. Add a row for each. Get the UEN numbers where possible (check past invoices). This database is what prevents hallucinations during intake.

### Household Members (MEMBERS_DATABASE)

| Column | Type |
|---|---|
| Full Name | Title |
| Role | Select: Parent, Child, Grandparent, Helper, Other |
| Date of Birth | Date |
| ID Number | Text |
| ID Expiry | Date |
| Contact Number | Phone |
| Email | Email |
| Emergency Contact | Text |
| Medical Notes | Text |
| Doctor / Clinic | Text |
| Insurance Policy | Text |
| School / Employer | Text |
| Work Permit Number | Text (helpers only) |
| Work Permit Expiry | Date (helpers only) |
| Agency | Text (helpers only) |
| Notes | Text |

Add a row for each household member: both parents, all children, grandparents who are regularly involved, helper(s).

---

## Step 6 — Set up Google Calendar sub-calendars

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

## Step 7 — Set up the email forwarding inbox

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

## Step 8 — Connect MCPs

In the client's Claude Code session, connect:

| MCP | Purpose |
|---|---|
| Notion | All database logging |
| Google Calendar | Reminder and event creation |
| Gmail (forwarding address) | Email intake scan |

For each MCP: follow the connection flow in Claude settings, authenticate with the relevant account, confirm the connection is active.

---

## Step 9 — Test run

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
1. In Household Members, temporarily set one ID Expiry to a date within 60 days
2. Trigger manually: type "run the member expiry check"
3. Confirm a Notion renewal reminder row is created and a calendar event is set
4. Reset the test expiry date

---

## Step 10 — Activate the scheduled task

The 5:30am daily scan is already configured. Confirm it is active:
- Open Claude → Scheduled tasks (sidebar) → `within-reach-email-intake` → status should show as active
- Click **Run now** to pre-approve all MCP tool calls the task needs. This prevents the first automated run from pausing on permission prompts.

---

## Step 11 — Brief the client

Walk the client through the two things they need to do:

1. **WhatsApp intake** — screenshot or forward any bill, invoice, notice, or schedule update directly to Claude. That's it.
2. **Email** — forward any invoice or bill to their household address (`smiths.withinreach@gmail.com`). Claude scans it every morning at 5:30am automatically.

Confirm they know how to reach you if something doesn't log correctly.
