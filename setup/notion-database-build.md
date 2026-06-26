# Within Reach — Notion Database Build Instructions

Use this file to build all ten Notion databases for the Within Reach Family Assistant workspace.

You have access to the Notion MCP. Build each database in the order listed — later databases contain Relation fields that link back to earlier ones. Do not skip ahead.

Build all databases inside the same Notion page (the client's dashboard). Ask me for the dashboard page ID before starting if you don't already have it.

**Schema source of truth:** All schemas below are verified against the Lim Family demo workspace as at 2026-06-25. Back-relations (fields that auto-appear in a DB when another DB links to it) are noted but do not need to be built manually.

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

## Database schemas and views

---

### 1. Household Members

| Column | Type | Options / Notes |
|---|---|---|
| Full Name | Title | |
| Role | Select | Parent, Child, Grandparent, Helper, Other |
| Date of Birth | Date | |
| Contact Number | Phone | |
| Email | Email | |
| Emergency Contact | Relation | → Household Members (self) — one-way, no back-relation needed |
| Doctor / Clinic | Relation | → Vendor DB — dual |
| School / Employer | Relation | → Vendor DB — dual |
| Insurance Policies | Relation | → Insurance Policies — dual (other side: "Insured" on Insurance Policies) |
| Vendors | Relation | → Vendor DB — dual (other side: "Members Linked" on Vendor DB) |
| Allergies | Relation | → Medical Records — dual (link to allergy-related medical records) |
| Dietary Preferences | Text | e.g. halal, vegetarian, nut-free |
| Medical Notes | Text | Conditions, regular medications |
| Notes | Text | |
| Color | Select | Lavender, Sage, Grape, Flamingo, Banana, Tangerine, Peacock, Graphite, Blueberry, Basil, Tomato — Google Calendar color tag for this member |
| Notify | Multi-select | Daily Digest, Bills, Renewals, Schedule Changes, Document Expiry, Pickup Reminders, Medical, Forms Due, Grocery |
| Off Days | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun — Helper-specific |
| Pickup Days | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun — Helper or grandparent: days they cover pickups |
| Departure Lead Time | Number | Helper-specific: minutes before departure for prep alert |
| Calendar Event IDs | Text | **Hidden** — school term events created on calendar |
| Last Synced | Date | **Hidden** — last agent sync timestamp |

**Back-relations (auto-created — do not build manually):** Activities (← Schedule), Bills & Obligations (← Household Tracker), Documents (← Documents), Payments Made (← Payments), Pickup Duties (← Schedule)

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Members | Table | — | Role | — |
| By Role | Table | — | — | Group by Role |
| Children | Table | Role = Child | Full Name A→Z | — |
| Helpers | Table | Role = Helper | — | — |
| Parents | Table | Role = Parent | — | — |

---

### 2. Vendor DB

| Column | Type | Options / Notes |
|---|---|---|
| Vendor Name | Title | |
| Aliases | Text | One per line, lowercase OK. Used for fuzzy matching by agent. |
| Category | Select | Bills, Subscriptions, School, Enrichment, Medical, Insurance, Household, Government, Helper Agency, Other |
| Status | Select | Active, Cancelled, On Hold |
| UEN/PayNow | Text | |
| Payment Link | URL | |
| Typical Amount | Number | |
| Recurrence | Select | Weekly, Fortnightly, Monthly, Quarterly, Annual, Per Term, One-off |
| Account Number | Text | Client's customer/account number with this vendor |
| Preferred Payment Card | Text | |
| Vendor Email | Email | |
| Vendor Phone | Phone | |
| Address | Text | |
| Website | URL | |
| Notes | Text | For clinics: doctor name, specialty, opening hours, subsidy/panel info |
| Expected Document Type | Multi-select | Insurance Policy, Enrolment Letter, Work Permit, Tenancy Agreement, Service Contract, None — what document the agent expects for this vendor type |
| CCAs | Text | School-only |
| Form Teacher | Text | School-only: Name + email |
| Subject Teachers | Text | School-only: one per line, name + email |
| Principal | Text | School-only |
| Members Linked | Relation | → Household Members — children attending school / patients of clinic / helpers from this agency |

**Back-relations (auto-created):** Insurance Policies as Insurer (← Insurance Policies), Medical Records as Clinic (← Medical Records), Schedule (← Schedule), School Calendar Events (← School Calendar Events), Tracker Entries (← Household Tracker), Doctor/Clinic Members (← Household Members "Doctor/Clinic"), School/Employer Members (← Household Members "School/Employer")

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Vendors | Table | — | Vendor Name A→Z | — |
| Active | Table | Status = Active | Vendor Name A→Z | — |
| By Category | Table | Status = Active | — | Group by Category |
| Schools | Table | Category = School, Status = Active | Vendor Name A→Z | — |
| Medical | Table | Category = Medical, Status = Active | Vendor Name A→Z | — |
| Insurance | Table | Category = Insurance, Status = Active | Vendor Name A→Z | — |
| Helper Agencies | Table | Category = Helper Agency, Status = Active | — | — |

---

### 3. Documents

One row per document. Linked to Household Members.

| Column | Type | Options / Notes |
|---|---|---|
| Document Name | Title | e.g. "Passport — Singapore" |
| Holder | Relation | → Household Members |
| Document Type | Select | Passport, IC/NRIC, Birth Certificate, Driving Licence, Work Permit, Employment Pass, S Pass, Dependent Pass, LTVP, FIN, Insurance Policy, Tenancy Agreement, Enrolment Letter, Service Contract, Other |
| Country | Text | |
| Document Number | Text | Optional — sensitive numbers should live in 1Password instead |
| Issue Date | Date | |
| Expiry Date | Date | |
| Status | Select | Valid, Expired, Renewed, Cancelled, Needs Family Input |
| Google Drive Link | URL | Or 1Password URL to the actual file |
| Notes | Text | |
| Question for Family | Text | Populated when Status = Needs Family Input |
| Calendar Event IDs | Text | **Hidden** — 180/60/2 day alert event IDs |
| Last Synced | Date | **Hidden** |

**Back-relations (auto-created):** Insurance Policy Link (← Insurance Policies)

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Documents | Table | — | Expiry Date | — |
| Valid | Table | Status = Valid | Expiry Date | — |
| Expiring Soon | Table | Expiry Date within 180 days, Status = Valid | Expiry Date | — |
| Expired | Table | Status = Expired | Expiry Date desc | — |
| Needs Input | Table | Status = Needs Family Input | — | — |
| By Holder | Table | — | — | Group by Holder |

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
- Dependent Pass — Singapore
- Passport — Singapore
- IC/NRIC — Singapore

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Procedures | Table | — | Document Type A→Z | — |

---

### 5. Household Tracker

Main intake log. One row per bill, reminder, receipt, or renewal.

| Column | Type | Options / Notes |
|---|---|---|
| Bill | Title | Vendor canonical name + short descriptor, e.g. "SP Group — May electricity" |
| Type | Select | Payment, Reminder, Renewal, Form/Admin, Receipt |
| Status | Select | Pending, Paid, Done, Cancelled, Needs Family Input |
| Amount | Number | |
| Due Date | Date | |
| Recurrence | Select | One-off, Weekly, Fortnightly, Monthly, Quarterly, Per Term, Annual |
| Action Required | Text | |
| Payment Link | URL | |
| UEN/PayNow | Text | |
| Question for Family | Text | |
| Source File | Files & Media | Original email or screenshot for audit |
| Calendar Event ID | Text | **Hidden** |
| Last Synced | Date | **Hidden** |
| Notes | Text | |

**Back-relations (auto-created):** Vendor (← Vendor DB), Member (← Household Members), Insurance (← Insurance Policies), Payments (← Payments), Total Paid rollup (← Payments via Bill relation)

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Items | Table | — | Due Date | — |
| Pending | Table | Status = Pending | Due Date | — |
| Due This Week | Table | Due Date within 7 days, Status ≠ Paid, Status ≠ Cancelled | Due Date | — |
| Needs Input | Table | Status = Needs Family Input | Due Date | — |
| Paid | Table | Status = Paid | Due Date desc | — |
| Calendar | Calendar | — | — | Group by Due Date |
| Recurring | Table | Recurrence ≠ One-off, Status ≠ Cancelled | Due Date | Group by Recurrence |

---

### 6. Insurance Policies

One row per policy. Links to Household Members, Vendor DB, Documents, and Medical Records.

| Column | Type | Options / Notes |
|---|---|---|
| Policy Name | Title | e.g. "AIA HealthShield Gold Max — Sarah Lim" |
| Coverage Type | Select | Health, Life, Travel, Home, Motor, Personal Accident, Critical Illness, Helper, Other |
| Status | Select | Active, Lapsed, Pending Renewal, Cancelled, Needs Family Input |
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
| Question for Family | Text | |
| Calendar Event ID | Text | **Hidden** |
| Last Synced | Date | **Hidden** |
| Notes | Text | Exclusions, special conditions |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Policies | Table | — | Renewal Date | — |
| Active | Table | Status = Active | Renewal Date | — |
| Renewing Soon | Table | Status = Active, Renewal Date within 90 days | Renewal Date | — |
| By Coverage Type | Table | Status = Active | — | Group by Coverage Type |
| By Insured | Table | Status = Active | — | Group by Insured |
| Needs Input | Table | Status = Needs Family Input | — | — |
| Lapsed / Cancelled | Table | Status = Lapsed or Status = Cancelled | Renewal Date desc | — |

---

### 7. Schedule

One row per recurring activity. Links to Household Members and Vendor DB.

| Column | Type | Options / Notes |
|---|---|---|
| Activity | Title | e.g. "Ethan — Swimming (SAFRA)" |
| Child | Relation | → Household Members |
| Pickup By | Relation | → Household Members |
| Vendor | Relation | → Vendor DB |
| Day | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun |
| Start Time | Text | e.g. "7:30am" |
| End Time | Text | |
| Location | Text | |
| Map Link | URL | |
| Category | Select | School, Enrichment, Sports, Medical, Family, Other |
| Recurrence | Select | Weekly, Bi-weekly, Monthly, Per Term, One-off |
| Term | Multi-select | Term 1, Term 2, Term 3, Term 4, School Holiday, Year-round |
| Items to Bring | Text | |
| Next Session | Date | Auto-updated to next upcoming occurrence |
| Status | Select | Active, Paused, Cancelled, Needs Family Input |
| Question for Family | Text | |
| Calendar Event ID | Text | **Hidden** — recurring series ID |
| Last Synced | Date | **Hidden** |
| Notes | Text | |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Activities | Table | — | Next Session | — |
| Active | Table | Status = Active | Next Session | — |
| By Child | Table | Status = Active | — | Group by Child |
| By Day | Table | Status = Active | Start Time | Group by Day |
| Calendar | Calendar | Status = Active | — | Group by Next Session |
| Needs Input | Table | Status = Needs Family Input | — | — |

---

### 8. Medical Records

One row per visit or medical event. Links to Vendor DB and Insurance Policies.

| Column | Type | Options / Notes |
|---|---|---|
| Record | Title | e.g. "Ethan — GP visit 2026-06-01" |
| Clinic | Relation | → Vendor DB |
| Insurance Policy | Relation | → Insurance Policies |
| Date | Date | |
| Type | Select | Consultation, Vaccination, Specialist Referral, Emergency, Annual Check, Invoice, Dental, Other |
| Diagnosis / Notes | Text | |
| Amount | Number | |
| Insurance Claim | Select | Not Applicable, Pending, Submitted, Approved, Rejected |
| Follow-up Date | Date | |
| Follow-up Notes | Text | |
| Receipt | Files & Media | |
| Status | Select | Logged, Needs Family Input, Resolved |
| Question for Family | Text | |
| Calendar Event ID | Text | **Hidden** — for follow-up calendar event |
| Last Synced | Date | **Hidden** |
| Notes | Text | |

**Back-relations (auto-created):** Allergies (← Household Members "Allergies" — records linked as allergy documentation for a member)

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Records | Table | — | Date desc | — |
| Follow-ups Pending | Table | Follow-up Date is set, Status = Logged | Follow-up Date | — |
| Insurance Pending | Table | Insurance Claim = Pending or Insurance Claim = Submitted | Date desc | — |
| Needs Input | Table | Status = Needs Family Input | — | — |
| By Member | Table | — | Date desc | Group by Member |

---

### 9. Payments

One row per confirmed payment. Links to Household Tracker and Household Members.

| Column | Type | Options / Notes |
|---|---|---|
| Payment ID | Title | e.g. "SP Group — 2026-06-01" |
| Bill | Relation | → Household Tracker |
| Paid By | Relation | → Household Members |
| Date Paid | Date | |
| Amount Paid | Number | |
| Payment Method | Select | Credit Card, Debit Card, Cash, Bank Transfer, PayNow, Other |
| Source | Select | Email confirmation, WA screenshot, Statement, Manual entry |
| Card Used | Text | For points tracking, e.g. "DBS Altitude Visa" |
| Receipt | Files & Media | |
| Bill Source File | Rollup | Relation: Bill → Target property: Source File (from Household Tracker) — auto-pulls original invoice |
| Notes | Text | |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Payments | Table | — | Date Paid desc | — |
| This Month | Table | Date Paid is this month | Date Paid desc | — |
| By Card | Table | Payment Method = Credit Card | Date Paid desc | Group by Card Used |
| By Method | Table | — | Date Paid desc | Group by Payment Method |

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
| Calendar Event ID | Text | **Hidden** |
| Last Synced | Date | **Hidden** |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Events | Table | — | Start Date | — |
| Upcoming | Table | Start Date is on or after today | Start Date | — |
| Terms & Holidays | Table | Type = Term or Type = Holiday | Start Date | — |
| Exams & Key Dates | Table | Type = Examination or Type = Sports Day or Type = Speech Day or Type = Parent Meeting | Start Date | — |
| By School | Table | — | Start Date | Group by School |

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
| 1 | 📄 Documents Expiring Soon | Inline view of Documents, filtered: Expiry Date within 180 days, Status = Valid, sorted by Expiry Date ascending |
| 2 | 🛡️ Insurance — Renewing Soon | Inline view of Insurance Policies, filtered: Renewal Date within 90 days, Status = Active, sorted by Renewal Date ascending |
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

### Step 11 — Complete Household Members relation fields

Household Members is built first (Step 1), but six of its relation fields point to databases that don't exist yet at that point. Now that all ten databases exist, add these fields to Household Members.

Open the Household Members database → **+** to add a property → Relation for each:

| Field | Type | Target | Direction |
|---|---|---|---|
| Doctor / Clinic | Relation | Vendor DB | Dual — show back-relation on Vendor DB as "Doctor/Clinic Members" |
| School / Employer | Relation | Vendor DB | Dual — show back-relation on Vendor DB as "School/Employer Members" |
| Insurance Policies | Relation | Insurance Policies | Dual — show back-relation on Insurance Policies as "Insured" |
| Vendors | Relation | Vendor DB | Dual — show back-relation on Vendor DB as "Members Linked" |
| Allergies | Relation | Medical Records | Dual — show back-relation on Medical Records as "Allergies" |
| Emergency Contact | Relation | Household Members | One-way — no back-relation |

This step is run by the onboarding agent after the ten databases are built. The client does not do this manually.

---

### Step 12 — Record database IDs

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
