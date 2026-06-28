# Within Reach — Notion Databases

All databases built by the onboarding assistant via Notion MCP. Build in the order listed — later databases contain Relation fields that link back to earlier ones.

This file is the single source of truth for database names, build order, and schemas. Update it when new databases are added.

**Current count: 14**

---

## Build order

| # | Database | Key dependencies |
|---|---|---|
| 1 | Household Members | — |
| 2 | Vendors | — |
| 3 | Stores | — |
| 4 | Documents | → Household Members |
| 5 | Renewal Procedures | — |
| 6 | Household Tracker | → Vendors, Household Members |
| 7 | Insurance Policies | → Household Members, Vendors, Documents |
| 8 | Schedule | → Household Members, Vendors |
| 9 | Medical Records | → Household Members, Vendors, Insurance Policies |
| 10 | Payments | → Household Tracker, Household Members |
| 11 | School Calendar Events | → Vendors |
| 12 | Household Essentials | → Stores |
| 13 | Vehicle Schedule | — |
| 14 | Gift Tracker | → Schedule, Stores |

---

## Schemas

---

### 1. Household Members

| Column | Type | Options / Notes |
|---|---|---|
| Full Name | Title | |
| Role | Select | Parent, Child, Grandparent, Great-grandparent, Helper, Other |
| Date of Birth | Date | |
| Contact Number | Phone | |
| Email | Email | |
| Emergency Contact | Relation | → Household Members (self) — one-way |
| Doctor / Clinic | Relation | → Vendors — dual |
| School / Employer | Relation | → Vendors — dual |
| Insurance Policies | Relation | → Insurance Policies — dual |
| Vendors | Relation | → Vendors — dual (other side: "Members Linked") |
| Allergies | Relation | → Medical Records — dual |
| Dietary Preferences | Text | |
| Medical Notes | Text | Conditions, regular medications |
| Notes | Text | |
| Color | Select | Lavender, Sage, Grape, Flamingo, Banana, Tangerine, Peacock, Graphite, Blueberry, Basil, Tomato |
| Notify | Multi-select | Daily Digest, Bills, Renewals, Schedule Changes, Document Expiry, Pickup Reminders, Medical, Forms Due, Grocery |
| Off Days | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun — helper-specific |
| Pickup Days | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun — helper/grandparent pickup coverage |
| Departure Lead Time | Number | Helper-specific: minutes before departure for prep alert |
| Calendar Event IDs | Text | Hidden |
| Last Synced | Date | Hidden |

**Back-relations (auto-created):** Activities (← Schedule), Bills & Obligations (← Household Tracker), Documents (← Documents), Payments Made (← Payments), Pickup Duties (← Schedule)

---

### 2. Vendors

| Column | Type | Options / Notes |
|---|---|---|
| Vendor Name | Title | |
| Aliases | Text | One per line, lowercase. Used for fuzzy matching. |
| Category | Select | Bills, Subscriptions, School, Enrichment, Medical, Insurance, Household, Government, Helper Agency, Other |
| Status | Select | Active, Cancelled, On Hold |
| UEN/PayNow | Text | |
| Payment Link | URL | |
| Typical Amount | Number | |
| Recurrence | Select | Weekly, Fortnightly, Monthly, Quarterly, Annual, Per Term, One-off |
| Account Number | Text | |
| Preferred Payment Card | Text | |
| Vendor Email | Email | |
| Vendor Phone | Phone | |
| Address | Text | |
| Website | URL | |
| Members Linked | Relation | → Household Members — dual |
| Expected Document Type | Multi-select | Insurance Policy, Enrolment Letter, Work Permit, Tenancy Agreement, Service Contract, None |
| CCAs | Text | School-only |
| Form Teacher | Text | School-only: name + email |
| Subject Teachers | Text | School-only: one per line |
| Principal | Text | School-only |
| Notes | Text | For clinics: doctor name, specialty, opening hours, subsidy/panel info |

---

### 3. Stores

| Column | Type | Options / Notes |
|---|---|---|
| Store Name | Title | |
| Type | Select | Online, Physical, Wet Market, Specialty |
| Purchase Tier | Select | Recurring, Weekly Planned, Ad Hoc |
| URL | URL | |
| Address | Text | |
| Preferred Branch | Text | |
| Cart Sub-Agent | Checkbox | Whether a cart sub-agent is configured for this store |
| Notes | Text | |

**Back-relations (auto-created):** Household Essentials (← Household Essentials · Primary Store), Gift Tracker (← Gift Tracker · Where to Buy)

---

### 4. Documents

| Column | Type | Options / Notes |
|---|---|---|
| Document Name | Title | e.g. "Passport — Singapore" |
| Holder | Relation | → Household Members |
| Document Type | Select | Passport, IC/NRIC, Birth Certificate, Driving Licence, Work Permit, Employment Pass, S Pass, Dependent Pass, LTVP, FIN, Insurance Policy, Tenancy Agreement, Enrolment Letter, Service Contract, Other |
| Country | Text | |
| Document Number | Text | |
| Issue Date | Date | |
| Expiry Date | Date | |
| Status | Select | Valid, Expired, Renewed, Cancelled, Needs Family Input |
| Google Drive Link | URL | |
| Notes | Text | |
| Question for Family | Text | |
| Calendar Event IDs | Text | Hidden |
| Last Synced | Date | Hidden |

---

### 5. Renewal Procedures

One row per document type. Operator-maintained — not client-facing. Claude reads this when creating calendar renewal events.

| Column | Type | Notes |
|---|---|---|
| Document Type | Title | Must match exactly: e.g. "Work Permit — Singapore", "Passport — United Kingdom" |
| Renewal URL | URL | |
| Required Documents | Text | One item per line |
| Processing Time | Text | e.g. "4–6 weeks" |
| Issuing Authority | Text | |
| Steps | Text | Numbered list |
| Notes | Text | Warnings, seasonal delays, exceptions |
| Last Updated | Date | |

Pre-populate before going live: Work Permit — Singapore, Employment Pass — Singapore, Dependent's Pass — Singapore, Passport — Singapore, IC/NRIC — Singapore.

---

### 6. Household Tracker

| Column | Type | Options / Notes |
|---|---|---|
| Bill | Title | e.g. "SP Group — Jun electricity" |
| Type | Select | Payment, Reminder, Receipt, Renewal, Form/Admin |
| Status | Select | Pending, Paid, Done, Cancelled, Needs Family Input |
| Amount | Number | |
| Due Date | Date | |
| Recurrence | Select | One-off, Weekly, Fortnightly, Monthly, Quarterly, Per Term, Annual |
| Action Required | Text | |
| Payment Link | URL | |
| UEN/PayNow | Text | |
| Question for Family | Text | |
| Source File | Files & Media | |
| Calendar Event ID | Text | Hidden |
| Last Synced | Date | Hidden |
| Notes | Text | |

---

### 7. Insurance Policies

| Column | Type | Options / Notes |
|---|---|---|
| Policy Name | Title | |
| Coverage Type | Select | Health, Life, Travel, Home, Motor, Personal Accident, Critical Illness, Helper, Other |
| Insured | Relation | → Household Members — dual |
| Insurer | Relation | → Vendors — dual |
| Policy Number | Text | |
| Policy Start | Date | |
| Renewal Date | Date | |
| Annual Premium | Number | |
| Premium Frequency | Select | Monthly, Quarterly, Semi-annual, Annual |
| Riders | Text | One per line |
| Beneficiaries | Text | Name + percentage, one per line |
| Coverage Amount | Number | |
| Agent Name | Text | |
| Agent Contact | Text | |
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

### 8. Schedule

| Column | Type | Options / Notes |
|---|---|---|
| Activity | Title | |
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
| Vendor | Relation | → Vendors |
| Next Session | Date | Auto-updated to next upcoming occurrence |
| Status | Select | Active, Paused, Cancelled, Needs Family Input |
| Question for Family | Text | |
| Calendar Event ID | Text | Hidden — recurring series ID |
| Last Synced | Date | Hidden |
| Notes | Text | |

---

### 9. Medical Records

| Column | Type | Options / Notes |
|---|---|---|
| Record | Title | |
| Clinic | Relation | → Vendors |
| Insurance Policy | Relation | → Insurance Policies |
| Date | Date | |
| Type | Select | Consultation, Vaccination, Specialist Referral, Emergency, Annual Check, Invoice, Dental, Other |
| Diagnosis / Notes | Text | |
| Amount | Number | |
| Insurance Claim | Select | Not Applicable, Pending, Submitted, Approved, Rejected |
| Follow-up Date | Date | |
| Follow-up Notes | Text | |
| Receipt | File | |
| Status | Select | Logged, Needs Family Input, Resolved |
| Question for Family | Text | |
| Calendar Event ID | Text | Hidden |
| Last Synced | Date | Hidden |
| Notes | Text | |

---

### 10. Payments

| Column | Type | Options / Notes |
|---|---|---|
| Payment ID | Title | e.g. "SP Group — 2026-06-01" |
| Bill | Relation | → Household Tracker |
| Date Paid | Date | |
| Amount Paid | Number | |
| Payment Method | Select | Credit Card, Debit Card, Cash, Bank Transfer, PayNow, Other |
| Source | Select | Email confirmation, WA screenshot, Statement, Manual entry |
| Paid By | Relation | → Household Members |
| Card Used | Text | e.g. "DBS Altitude Visa" |
| Receipt | File | |
| Notes | Text | |

---

### 11. School Calendar Events

| Column | Type | Options / Notes |
|---|---|---|
| Event | Title | e.g. "Sparkletots — Parent-Teacher Conference" |
| Type | Select | Term, Holiday, Sports Day, Speech Day, PSLE, Open House, Parent Meeting, Examination, Other |
| School | Relation | → Vendors |
| Start Date | Date | |
| End Date | Date | Same as Start Date for single-day events |
| Description | Text | |
| Calendar Event ID | Text | Hidden |
| Last Synced | Date | Hidden |

---

### 12. Household Essentials

| Column | Type | Options / Notes |
|---|---|---|
| Item Name | Title | |
| Category | Select | Fresh Food, Meat & Seafood, Dairy & Eggs, Bakery & Bread, Beverages, Pantry & Dry Goods, Snacks & Confectionery, Frozen Food, Personal Care, Health & Wellness, Household & Cleaning, Baby & Kids, Pet Care, Alcohol |
| Status | Select | Regular, Due, Overdue, On Order, Paused |
| Primary Store | Relation | → Stores |
| Alternate Stores | Text | |
| Brand | Text | |
| Pack Size | Text | |
| Unit of Measure | Select | kg, L, ml, pieces, rolls, packets, boxes, bottles, bags, sachets |
| Standard Order Qty | Number | |
| Typical Reorder Interval (days) | Number | |
| Last Purchased | Date | |
| Last Purchase Price | Number | |
| Per Unit Price | Number | |
| Reorder Link | URL | |
| Price Alert | Checkbox | Flag if price changes |
| RedMart Cart Sub-Agent | Checkbox | |
| Packaging Image | File | |
| Storage Photo (Pre-Use) | File | |
| In-Use Location Photo | File | |
| Notes | Text | |

---

### 13. Vehicle Schedule

| Column | Type | Options / Notes |
|---|---|---|
| Vehicle | Title | |
| Type | Select | Car, Van, Motorcycle |
| Registration | Text | |
| Default Driver | Text | |
| Currently Available | Checkbox | |
| Monday | Text | Who has it and typical window |
| Tuesday | Text | |
| Wednesday | Text | |
| Thursday | Text | |
| Friday | Text | |
| Saturday | Text | |
| Sunday | Text | |
| Exceptions / Notes | Text | One-off deviations from the weekly pattern |

---

### 14. Gift Tracker

| Column | Type | Options / Notes |
|---|---|---|
| Item Name | Title | |
| Direction | Select | Outgoing, Incoming |
| Category | Select | Books, Craft, Outdoor, STEM, Games, Clothing, Toys, Other |
| Age Band | Select | 0–2, 3–5, 6–9, 10–12, Teen |
| Gender | Select | Neutral, Girl, Boy |
| Given By / To | Text | Name of child giving or receiving |
| Recipient / Sender | Text | Name of the birthday child or gift giver |
| Price Min | Number | |
| Price Max | Number | |
| Brand | Text | |
| Where to Buy | Relation | → Stores |
| Linked Birthday Event | Relation | → Schedule |
| In Stash | Checkbox | Item already purchased and stored |
| Storage Location Photo | File | |
| Gifting History | Text | Who received this gift and when |
| Notes | Text | |
