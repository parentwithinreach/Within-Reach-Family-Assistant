# Within Reach — Notion Database Build Instructions

Use this file to build all ten Notion databases for the Within Reach Family Assistant workspace.

You have access to the Notion MCP. Build each database in the order listed — later databases contain Relation fields that link back to earlier ones. Do not skip ahead.

Build all databases inside the same Notion page (the client's dashboard). Ask me for the dashboard page ID before starting if you don't already have it.

---

## Build order and database names

| # | Database name | Key dependency |
|---|---|---|
| 1 | Household Members | — |
| 2 | Vendor DB | — |
| 3 | Documents | → Household Members |
| 4 | Renewal Procedures | — |
| 5 | Household Tracker | → Vendor DB, Household Members |
| 6 | Insurance Policies | → Household Members, Vendor DB, Documents |
| 7 | Schedule | → Household Members, Vendor DB |
| 8 | Medical Records | → Household Members, Vendor DB, Insurance Policies |
| 9 | Payments | → Household Tracker, Household Members |
| 10 | School Calendar Events | → Vendor DB |

---

## Database schemas

### 1. Household Members

| Column | Type | Options / Notes |
|---|---|---|
| Full Name | Title | |
| Role | Select | Parent, Child, Grandparent, Helper, Other |
| Date of Birth | Date | |
| Contact Number | Phone | |
| Email | Email | |
| Emergency Contact | Text | |
| Medical Notes | Text | |
| Doctor/Clinic | Text | |
| Insurance Policy | Text | |
| School/Employer | Text | |
| Notes | Text | |

---

### 2. Vendor DB

| Column | Type | Options / Notes |
|---|---|---|
| Vendor Name | Title | |
| Aliases | Text | Any other names this vendor appears as on invoices or emails |
| Category | Select | Bills, Subscriptions, School, Enrichment, Medical, Insurance, Household, Government |
| Status | Select | Active, Cancelled, On Hold |
| UEN/PayNow | Text | |
| Payment Link | URL | |
| Typical Amount | Number | |
| Recurrence | Select | Monthly, Quarterly, Annual, Per Term, One-off |
| Account Number | Text | Client's customer/account number with this vendor |
| Preferred Payment Card | Text | |
| Vendor Email | Email | |
| Vendor Phone | Phone | |
| Notes | Text | |

---

### 3. Documents

One row per document. Linked to Household Members.

| Column | Type | Options / Notes |
|---|---|---|
| Document Name | Title | e.g. "Passport — Singapore" |
| Holder | Relation | → Household Members |
| Document Type | Select | Passport, IC/NRIC, Birth Certificate, Driving Licence, Work Permit, Employment Pass, S Pass, Dependent's Pass, Long-Term Visit Pass, FIN, Other |
| Country | Text | |
| Document Number | Text | |
| Issue Date | Date | |
| Expiry Date | Date | |
| Status | Select | Valid, Expired, Renewed, Cancelled |
| Notes | Text | |

---

### 4. Renewal Procedures

One row per document type. Operator-maintained — not edited by clients.

| Column | Type | Options / Notes |
|---|---|---|
| Document Type | Title | Must match Documents DB values exactly, e.g. "Work Permit — Singapore" |
| Renewal URL | URL | |
| Required Documents | Text | One item per line |
| Processing Time | Text | e.g. "4–6 weeks" |
| Issuing Authority | Text | |
| Steps | Text | Numbered list |
| Notes | Text | Warnings, seasonal delays, exceptions |
| Last Updated | Date | |

After creating this database, add these starter rows:
- Work Permit — Singapore
- Employment Pass — Singapore
- Dependent's Pass — Singapore
- Passport — Singapore
- IC/NRIC — Singapore

---

### 5. Household Tracker

Main intake log. One row per bill, reminder, receipt, or renewal.

| Column | Type | Options / Notes |
|---|---|---|
| Source | Title | Vendor canonical name + short descriptor, e.g. "SP Group — May electricity" |
| Type | Select | Payment, Reminder, Receipt, Renewal, Form/Admin, Schedule Change |
| Vendor | Relation | → Vendor DB |
| Member | Relation | → Household Members |
| Amount | Number | |
| Due Date | Date | |
| Recurrence | Select | One-off, Monthly, Per term, Annual |
| Action Required | Text | |
| Payment Link | URL | |
| UEN/PayNow | Text | |
| Payment Method | Select | Credit Card, Debit Card, Cash, Bank Transfer, PayNow, Other |
| Card Used | Text | |
| Status | Select | Pending, Paid, Done, Cancelled, Needs Family Input |
| Question for Family | Text | |
| Calendar Event ID | Text | Hidden |
| Source File | Files & Media | Google Drive URL |
| Notes | Text | |

---

### 6. Insurance Policies

One row per policy. Links to Household Members, Vendor DB, Documents, and Medical Records.

| Column | Type | Options / Notes |
|---|---|---|
| Policy Name | Title | e.g. "AIA HealthShield Gold Max — Sarah Lim" |
| Coverage Type | Select | Health, Life, Travel, Home, Motor, Personal Accident, Critical Illness, Helper, Other |
| Insured | Relation | → Household Members |
| Insurer | Relation | → Vendor DB |
| Policy Number | Text | |
| Policy Start | Date | |
| Renewal Date | Date | |
| Annual Premium | Number | |
| Premium Frequency | Select | Monthly, Quarterly, Semi-annual, Annual |
| Riders | Text | One per line, e.g. "Critical Illness Rider $200k" |
| Beneficiaries | Text | Name + percentage, one per line |
| Coverage Amount | Number | |
| Agent Name | Text | |
| Agent Contact | Text | Phone or email |
| Claim Process | Text | |
| Claim Contact | Text | |
| Policy Document | Relation | → Documents |
| Claims | Relation | → Medical Records |
| Premium Charges | Relation | → Household Tracker |
| Status | Select | Active, Lapsed, Pending Renewal, Cancelled, Needs Family Input |
| Question for Family | Text | |
| Calendar Event ID | Text | Hidden |
| Last Synced | Date | Hidden |
| Notes | Text | Exclusions, special conditions |

---

### 7. Schedule

One row per recurring activity. Links to Household Members and Vendor DB.

| Column | Type | Options / Notes |
|---|---|---|
| Activity | Title | e.g. "Ethan — Swimming (SAFRA)" |
| Child | Relation | → Household Members |
| Day | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun |
| Start Time | Text | e.g. "7:30am" |
| End Time | Text | |
| Location | Text | |
| Map Link | URL | |
| Category | Select | School, Enrichment, Sports, Medical, Family, Other |
| Recurrence | Select | Weekly, Bi-weekly, Monthly, Per Term, One-off |
| Term | Multi-select | Term 1, Term 2, Term 3, Term 4, School Holiday, Year-round |
| Items to Bring | Text | |
| Pickup By | Relation | → Household Members |
| Vendor | Relation | → Vendor DB |
| Next Session | Date | Auto-updated to next upcoming occurrence |
| Status | Select | Active, Paused, Cancelled, Needs Family Input |
| Question for Family | Text | |
| Calendar Event ID | Text | Hidden — recurring series ID |
| Last Synced | Date | Hidden |
| Notes | Text | |

---

### 8. Medical Records

One row per visit or medical event. Links to Household Members, Vendor DB, and Insurance Policies.

| Column | Type | Options / Notes |
|---|---|---|
| Record | Title | e.g. "Ethan — GP visit 2026-06-01" |
| Patient | Relation | → Household Members |
| Date | Date | |
| Type | Select | Consultation, Vaccination, Specialist Referral, Emergency, Annual Check, Invoice, Dental, Other |
| Clinic | Relation | → Vendor DB |
| Diagnosis / Notes | Text | |
| Amount | Number | |
| Insurance Claim | Select | Not Applicable, Pending, Submitted, Approved, Rejected |
| Insurance Policy | Relation | → Insurance Policies |
| Follow-up Date | Date | |
| Follow-up Notes | Text | |
| Receipt | Files & Media | |
| Status | Select | Logged, Needs Family Input, Resolved |
| Question for Family | Text | |
| Calendar Event ID | Text | Hidden — for follow-up calendar event |
| Last Synced | Date | Hidden |
| Notes | Text | |

---

### 9. Payments

One row per confirmed payment. Links to Household Tracker and Household Members.

| Column | Type | Options / Notes |
|---|---|---|
| Payment ID | Title | e.g. "SP Group — 2026-06-01" |
| Bill | Relation | → Household Tracker |
| Date Paid | Date | |
| Amount Paid | Number | |
| Payment Method | Select | Credit Card, Debit Card, Cash, Bank Transfer, PayNow, Other |
| Source | Select | Email confirmation, WA screenshot, Statement, Manual entry |
| Paid By | Relation | → Household Members |
| Card Used | Text | For points tracking, e.g. "DBS Altitude Visa" |
| Receipt | Files & Media | |
| Bill Source File | Rollup | Relation: Bill → Target: Source File (from Household Tracker) |
| Notes | Text | |

---

### 10. School Calendar Events

One row per school event. Schools are stored as vendors in Vendor DB.

| Column | Type | Options / Notes |
|---|---|---|
| Event | Title | e.g. "Sparkletots — Parent-Teacher Conference" |
| Type | Select | Term, Holiday, Sports Day, Speech Day, PSLE, Open House, Parent Meeting, Examination, Other |
| School | Relation | → Vendor DB |
| Start Date | Date | |
| End Date | Date | Same as Start Date for single-day events |
| Description | Text | |
| Calendar Event ID | Text | Hidden |
| Last Synced | Date | Hidden |

---

## Dashboard page

Create this after all ten databases are built. The dashboard is a single Notion page that links to the databases via inline filtered views.

### Page setup

1. Create a new page inside the client's workspace. Title: `[Surname] Family Dashboard`
2. Set the page icon to 🏠 (or any house/home emoji)

---

### Section 1 — Daily briefing callout (top of page)

Add a **callout block** at the very top with a 📋 icon and gray background. Paste this placeholder text — the morning scan will overwrite it each day:

```
Briefing not yet run. The morning scan will populate this section at 5am.
```

Add a **divider** below the callout.

---

### Section 2 — Two-column triage row

Create a **2-column** layout. Each column contains a callout with a 💡 icon and gray background.

**Left column callout — ❓ Needs You**
Inside the callout, add the heading: `❓ Needs You`
Subtext: `Anything where the agent processed something but needs a decision from you`
Below the subtext, embed an **inline view of Household Tracker** filtered to: `Status = Needs Family Input`

**Right column callout — 📅 Today + Coming Up**
Inside the callout, add the heading: `📅 Today + Coming Up`
Subtext: `Bills, renewals, and forms due in the next 7 days.`
Below the subtext, embed an **inline view of Household Tracker** filtered to: `Due Date is on or before [today + 7 days]` and `Status is not Paid` and `Status is not Cancelled`

Add a **divider** below the two-column section.

---

### Section 3 — Bills calendar

Add heading: `💰 Bills & Renewals — Calendar`
Subtext: `All dated obligations on a month grid.`
Embed an **inline calendar view of Household Tracker** with the calendar grouped by `Due Date`.

---

### Section 4 — Schedule

Add subtext: `Kids' activities, pickups, and family events.`
Embed an **inline calendar view of Schedule** with the calendar grouped by `Next Session`. Filter to `Status = Active`.

---

### Section 5 — School term dates

Add heading: `🏫 School Term Dates`
Subtext: `Term starts, holidays, exams, sports days.`
Embed an **inline view of School Calendar Events** sorted by `Start Date` ascending.

---

### Section 6 — Four-column reference panels

Create a **4-column** layout with these headings (one per column):

| Column | Heading | Embed |
|---|---|---|
| 1 | 📄 Documents Expiring Soon | Inline view of Documents, filtered: Expiry Date within 180 days, sorted by Expiry Date ascending |
| 2 | 🛡️ Insurance — Renewing Soon | Inline view of Insurance Policies, filtered: Renewal Date within 90 days, sorted by Renewal Date ascending |
| 3 | 🩺 Medical Follow-ups | Inline view of Medical Records, filtered: Follow-up Date is set and Status = Logged, sorted by Follow-up Date ascending |
| 4 | 👥 Household Members | Inline view of Household Members, no filter, grouped by Role |

---

### Section 7 — Reference databases

Create a **3-column** layout:

| Column | Heading | Embed |
|---|---|---|
| 1 | 🏪 Vendors | Inline view of Vendor DB, filtered: Status = Active, sorted by Vendor Name |
| 2 | 🏥 Clinic Contacts | Inline view of Vendor DB, filtered: Category = Medical, Status = Active |
| 3 | 🏫 Schools | Inline view of Vendor DB, filtered: Category = School, Status = Active |

---

### Section 8 — Usage instructions

Add a **divider**, then paste this block at the bottom:

```
## How to use this dashboard

- **Mornings:** open the page, scan top to bottom. Anything in ❓ Needs You needs a reply or decision before the agent's next run.
- **To mark a bill paid:** open the row in Today + Coming Up, change Status → Paid. Add the payment record in the linked Payments section if it isn't already auto-logged.
- **To answer a question:** click the row, type your answer in the Question for Family field, change Status → the relevant next status. The agent picks up the change on its next run.
- **For real-time reminders:** Google Calendar on your phone is the alerting surface. This dashboard is for planning and triage, not pings.
```

---

### After creating the dashboard

Copy the 32-character ID from the dashboard page URL and give it to me so I can record it as `DASHBOARD_PAGE_ID` in variables.md.

---

## After all databases are built

Once all ten databases exist, copy the 32-character ID from each database URL and provide them to me. I will record them in variables.md.

IDs needed:
- Household Tracker ID → `HOUSEHOLD_TRACKER_ID`
- Vendor DB ID → `VENDOR_DATABASE_ID`
- Household Members ID → `MEMBERS_DATABASE_ID`
- Documents ID → `DOCUMENTS_DATABASE_ID`
- Insurance Policies ID → `INSURANCE_POLICIES_ID`
- Schedule ID → `SCHEDULE_DATABASE_ID`
- Medical Records ID → `MEDICAL_RECORDS_ID`
- Payments ID → `PAYMENTS_DATABASE_ID`
- School Calendar Events ID → `SCHOOL_CALENDAR_ID`
- Dashboard page ID → `DASHBOARD_PAGE_ID`

(Renewal Procedures is accessed by name — no ID needed.)
