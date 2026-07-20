# Within Reach — Notion Database Build Instructions

Use this file to build all fourteen Notion databases for the Within Reach Family Assistant workspace.

You have access to the Notion MCP. Build each database in the order listed — later databases contain Relation fields that link back to earlier ones. Do not skip ahead.

Build all databases inside the same Notion page (the client's dashboard). Ask me for the dashboard page ID before starting if you don't already have it.

**Schema source of truth:** All schemas below are verified against the Lim Family demo workspace. Back-relations (fields that auto-appear in a DB when another DB links to it) are noted but do not need to be built manually.

**Universal invariant — Needs Family Input:** every client-facing database (all fourteen except
Renewal Procedures, which is operator-maintained and never shown to the client) must carry a
`Needs Family Input` option on its `Status` select and a `Question for Family` text field. Any
workflow touching any of these thirteen databases can flag a row this way — it is not limited to
Household Tracker. This is what lets a genuinely new kind of ambiguity (a Vendor needing
completion, a Gift Tracker entry with an unclear recipient, a Vehicle Schedule conflict) surface to
the family the same way a bill does, without a workflow having to invent its own ad hoc flagging
scheme. See `context/self-resolution.md` for when to set it and `skills/morning-scan/morning-scan.template.md`
Step 10 for how it's collected into the daily digest.

---

## Build order and database names

| # | Database name | Key dependency |
|---|---|---|
| 1 | Household Members | — |
| 2 | Vendors | — |
| 3 | Stores | — |
| 4 | Documents | → Household Members |
| 5 | Renewal Procedures | — |
| 6 | Household Tracker | → Vendors, Household Members |
| 7 | Insurance Policies | → Household Members, Vendors, Documents |
| 8 | Schedule | → Household Members, Vendors |
| 9 | Medical Records | → Vendors, Insurance Policies |
| 10 | Payments | → Household Tracker, Household Members |
| 11 | School Calendar Events | → Vendors |
| 12 | Household Essentials | → Stores |
| 13 | Vehicle Schedule | — |
| 14 | Gift Tracker | → Schedule, Stores |

---

## Database schemas and views

---

### 1. Household Members

| Column | Type | Options / Notes |
|---|---|---|
| Full Name | Title | |
| Chinese Name | Text | Name in Chinese characters, if applicable — checked during member matching (self-resolution.md SR4) alongside Full Name |
| Grade / Year | Text | e.g. "P3", "K2" — school grade or year, child-specific. Used for member inference on emails whose subject contains only a grade tag, not the child's name (e.g. "K2 Mango Class — Excursion Form") |
| Role | Select | Parent, Child, Grandparent, Helper, Other |
| Date of Birth | Date | |
| Contact Number | Phone | |
| Email | Email | |
| Emergency Contact | Relation | → Household Members (self) — one-way, no back-relation needed |
| Doctor / Clinic | Relation | → Vendors — dual |
| School / Employer | Relation | → Vendors — dual |
| Insurance Policies | Relation | → Insurance Policies — dual (other side: "Insured" on Insurance Policies) |
| Vendors | Relation | → Vendors — dual (other side: "Members Linked" on Vendors) |
| Allergies | Relation | → Medical Records — dual (link to allergy-related medical records) |
| Dietary Preferences | Text | e.g. halal, vegetarian, nut-free |
| Medical Notes | Text | Conditions, regular medications |
| Notes | Text | |
| Color | Select | Lavender, Sage, Grape, Flamingo, Banana, Tangerine, Peacock, Graphite, Blueberry, Basil, Tomato — Google Calendar color tag for this member |
| Notify | Multi-select | Daily Digest, Bills, Renewals, Schedule Changes, Document Expiry, Pickup Reminders, Medical, Forms Due, Grocery |
| Off Days | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun — Helper-specific |
| Pickup Days | Multi-select | Mon, Tue, Wed, Thu, Fri, Sat, Sun — Helper or grandparent: days they cover pickups |
| Departure Lead Time | Number | Helper-specific: minutes before departure for prep alert |
| Status | Select | Active, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input — e.g. ambiguous member match, conflicting Pickup Days |
| Calendar Event IDs | Text | **Hidden** — school term events created on calendar |
| Last Synced | Date | **Hidden** — last agent sync timestamp |

**Back-relations (auto-created — do not build manually):** Activities (← Schedule), Bills & Obligations (← Household Tracker), Documents (← Documents), Medical Records (← Medical Records "Member"), Payments Made (← Payments), Pickup Duties (← Schedule)

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Members | Table | — | Role | — |
| By Role | Table | — | — | Group by Role |
| Children | Table | Role = Child | Full Name A→Z | — |
| Helpers | Table | Role = Helper | — | — |
| Parents | Table | Role = Parent | — | — |
| Needs Input | Table | Status = Needs Family Input | — | — |

---

### 2. Vendors

| Column | Type | Options / Notes |
|---|---|---|
| Vendor Name | Title | |
| Aliases | Text | One per line, lowercase OK. Used for fuzzy matching by agent. |
| Category | Select | Bills, Subscriptions, School, Enrichment, Medical, Insurance, Household, Government, Helper Agency, Other |
| Status | Select | Active, Cancelled, On Hold, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input — e.g. incomplete new-vendor entry, partial match awaiting confirmation |
| UEN/PayNow | Text | |
| Payment Link | URL | |
| Typical Amount | Number | |
| Billing Currency | Select | SGD, USD, EUR, GBP, MYR, AUD, JPY, Other — default currency for invoices from this vendor |
| Recurrence | Select | Weekly, Fortnightly, Monthly, Quarterly, Annual, Per Term, One-off |
| Account Number | Text | Client's customer/account number with this vendor |
| Preferred Payment Card | Text | |
| Vendor Email | Email | |
| Vendor Phone | Phone | |
| Address | Text | |
| Website | URL | |
| Notes | Text | For clinics: doctor name, specialty, opening hours, subsidy/panel info |
| Expected Document Type | Multi-select | Insurance Policy, Medical Record, Enrolment Letter, Work Permit, Tenancy Agreement, Service Contract, None — what document the agent expects for this vendor type |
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

### 3. Stores

One row per store or supplier used for household shopping. Linked to Household Essentials and Gift Tracker.

| Column | Type | Options / Notes |
|---|---|---|
| Store Name | Title | |
| Type | Select | Online, Physical, Wet Market, Specialty |
| Purchase Tier | Select | Recurring, Weekly Planned, Ad Hoc |
| URL | URL | Store homepage or app link |
| Address | Text | |
| Preferred Branch | Text | |
| Cart Sub-Agent | Checkbox | Whether a cart sub-agent is configured for this store |
| Status | Select | Active, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input |
| Notes | Text | |

**Back-relations (auto-created):** Primary Store (← Household Essentials), Where to Buy (← Gift Tracker)

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Stores | Table | — | Store Name A→Z | — |
| By Type | Table | — | Store Name A→Z | Group by Type |
| Recurring | Table | Purchase Tier = Recurring | Store Name A→Z | — |
| Needs Input | Table | Status = Needs Family Input | — | — |

---

### 4. Documents

One row per document. Linked to Household Members.

| Column | Type | Options / Notes |
|---|---|---|
| Document Name | Title | e.g. "Passport — Singapore" |
| Holder | Relation | → Household Members |
| Document Type | Select | Passport, IC/NRIC, Birth Certificate, Driving Licence, Work Permit, Employment Pass, S Pass, Dependent Pass, LTVP, FIN, Insurance Policy, Medical Record, Tenancy Agreement, Enrolment Letter, Service Contract, Other |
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

### 5. Renewal Procedures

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

### 6. Household Tracker

Main intake log. One row per bill, reminder, receipt, or renewal.

| Column | Type | Options / Notes |
|---|---|---|
| Bill | Title | Vendor canonical name + short descriptor, e.g. "SP Group — May electricity" |
| Type | Select | Payment, Reminder, Renewal, Form/Admin, Receipt |
| Status | Select | Pending, Paid, Done, Cancelled, Needs Family Input |
| Amount | Number | |
| Currency | Select | SGD, USD, EUR, GBP, MYR, AUD, JPY, Other — auto-filled from vendor's Billing Currency; never aggregate across currencies |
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

**Back-relations (auto-created):** Vendor (← Vendors), Member (← Household Members), Insurance (← Insurance Policies), Payments (← Payments), Total Paid rollup (← Payments via Bill relation)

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

### 7. Insurance Policies

One row per policy. Links to Household Members, Vendors, Documents, and Medical Records.

| Column | Type | Options / Notes |
|---|---|---|
| Policy Name | Title | e.g. "AIA HealthShield Gold Max — Sarah Lim" |
| Coverage Type | Select | Health, Life, Travel, Home, Motor, Personal Accident, Critical Illness, Helper, Other |
| Status | Select | Active, Lapsed, Pending Renewal, Cancelled, Needs Family Input |
| Insured | Relation | → Household Members |
| Insurer | Relation | → Vendors |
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

### 8. Schedule

One row per recurring activity. Links to Household Members and Vendors.

| Column | Type | Options / Notes |
|---|---|---|
| Activity | Title | e.g. "Ethan — Swimming (SAFRA)" |
| Child | Relation | → Household Members |
| Pickup By | Relation | → Household Members |
| Vendor | Relation | → Vendors |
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

### 9. Medical Records

One row per visit or medical event. Links to Vendors and Insurance Policies.

| Column | Type | Options / Notes |
|---|---|---|
| Record | Title | e.g. "Ethan — GP visit 2026-06-01" |
| Member | Relation | → Household Members — dual (other side: "Medical Records" on Household Members). Required by the By Member view below and by the document-vault Medical Record branch |
| Clinic | Relation | → Vendors |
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

### 10. Payments

One row per confirmed payment. Links to Household Tracker and Household Members.

| Column | Type | Options / Notes |
|---|---|---|
| Payment ID | Title | e.g. "SP Group — 2026-06-01" |
| Bill | Relation | → Household Tracker |
| Paid By | Relation | → Household Members |
| Date Paid | Date | |
| Amount Paid | Number | |
| Currency | Select | SGD, USD, EUR, GBP, MYR, AUD, JPY, Other — inherited from linked Household Tracker row |
| Payment Method | Select | Credit Card, Debit Card, Cash, Bank Transfer, PayNow, Other |
| Source | Select | Email confirmation, WA screenshot, Statement, Manual entry |
| Card Used | Text | For points tracking, e.g. "DBS Altitude Visa" |
| Receipt | Files & Media | |
| Bill Source File | Rollup | Relation: Bill → Target property: Source File (from Household Tracker) — auto-pulls original invoice |
| Status | Select | Confirmed, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input — e.g. unclear who paid, ambiguous statement match |
| Notes | Text | |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Payments | Table | — | Date Paid desc | — |
| This Month | Table | Date Paid is this month | Date Paid desc | — |
| By Card | Table | Payment Method = Credit Card | Date Paid desc | Group by Card Used |
| By Method | Table | — | Date Paid desc | Group by Payment Method |
| Needs Input | Table | Status = Needs Family Input | — | — |

---

### 11. School Calendar Events

One row per school event. Schools are stored as vendors in Vendors.

| Column | Type | Options / Notes |
|---|---|---|
| Event | Title | e.g. "Sparkletots — Parent-Teacher Conference" |
| Type | Select | Term, Holiday, Sports Day, Speech Day, PSLE, Open House, Parent Meeting, Examination, Other |
| School | Relation | → Vendors |
| Start Date | Date | |
| End Date | Date | Same as Start Date for single-day events |
| Description | Text | |
| Status | Select | Confirmed, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input — e.g. conflicting term dates from two sources |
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
| Needs Input | Table | Status = Needs Family Input | — | — |

---

### 12. Household Essentials

One row per regularly purchased item. Links to Stores.

| Column | Type | Options / Notes |
|---|---|---|
| Item Name | Title | |
| Category | Select | Fresh Food, Meat & Seafood, Dairy & Eggs, Bakery & Bread, Beverages, Pantry & Dry Goods, Snacks & Confectionery, Frozen Food, Personal Care, Health & Wellness, Household & Cleaning, Baby & Kids, Pet Care, Alcohol |
| Status | Select | Regular, Due, Overdue, On Order, Paused, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input — e.g. unclear brand/size preference, price alert needing a decision |
| Primary Store | Relation | → Stores |
| Alternate Stores | Text | |
| Brand | Text | |
| Pack Size | Text | e.g. "6 x 1L" |
| Unit of Measure | Select | kg, L, ml, pieces, rolls, packets, boxes, bottles, bags, sachets |
| Standard Order Qty | Number | |
| Typical Reorder Interval (days) | Number | |
| Last Purchased | Date | |
| Last Purchase Price | Number | |
| Per Unit Price | Number | |
| Reorder Link | URL | Direct product URL |
| Price Alert | Checkbox | Flag if price changes significantly |
| RedMart Cart Sub-Agent | Checkbox | Whether item is on the RedMart auto-cart list |
| Packaging Image | Files & Media | |
| Storage Photo (Pre-Use) | Files & Media | |
| In-Use Location Photo | Files & Media | |
| Notes | Text | |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Items | Table | — | Item Name A→Z | Group by Category |
| Due / Overdue | Table | Status = Due or Status = Overdue | — | — |
| On Order | Table | Status = On Order | — | — |
| By Store | Table | — | Item Name A→Z | Group by Primary Store |
| Needs Input | Table | Status = Needs Family Input | — | — |

---

### 13. Vehicle Schedule

One row per vehicle.

| Column | Type | Options / Notes |
|---|---|---|
| Vehicle | Title | e.g. "Honda CR-V — SGX1234A" |
| Type | Select | Car, Van, Motorcycle |
| Registration | Text | |
| Default Driver | Text | |
| Currently Available | Checkbox | |
| Monday | Text | Who has it and typical window, e.g. "Mum — school run 7–8am" |
| Tuesday | Text | |
| Wednesday | Text | |
| Thursday | Text | |
| Friday | Text | |
| Saturday | Text | |
| Sunday | Text | |
| Exceptions / Notes | Text | One-off deviations from the weekly pattern |
| Status | Select | Active, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input — e.g. two members claim the same vehicle on the same day |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Vehicles | Table | — | Vehicle A→Z | — |
| Available | Table | Currently Available = true | — | — |
| Needs Input | Table | Status = Needs Family Input | — | — |

---

### 14. Gift Tracker

One row per gift idea or gift given/received. Links to Schedule (birthday events) and Stores.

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
| Storage Location Photo | Files & Media | |
| Gifting History | Text | Who received this gift and when |
| Status | Select | Active, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input — e.g. unclear recipient or budget |
| Notes | Text | |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Gifts | Table | — | Item Name A→Z | — |
| In Stash | Table | In Stash = true | — | — |
| Outgoing | Table | Direction = Outgoing | — | Group by Recipient / Sender |
| Incoming | Table | Direction = Incoming | — | — |
| Needs Input | Table | Status = Needs Family Input | — | — |

---

## Dashboard page

Create this after all fourteen databases are built. The dashboard is a single Notion page that links to the databases via inline filtered views.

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

A Notion inline database view block is bound to a single data source, so this callout stacks one
filtered view per database rather than a single combined view. Below the subtext, add a small text
label followed by an inline view filtered to `Status = Needs Family Input`, repeated for every
client-facing database (all fourteen except Renewal Procedures, which is operator-only and never
shown here) — in this order:

1. `Household Tracker` — inline view, filter `Status = Needs Family Input`
2. `Documents` — inline view, filter `Status = Needs Family Input`
3. `Insurance Policies` — inline view, filter `Status = Needs Family Input`
4. `Schedule` — inline view, filter `Status = Needs Family Input`
5. `Medical Records` — inline view, filter `Status = Needs Family Input`
6. `Vendors` — inline view, filter `Status = Needs Family Input`
7. `Household Members` — inline view, filter `Status = Needs Family Input`
8. `Payments` — inline view, filter `Status = Needs Family Input`
9. `School Calendar Events` — inline view, filter `Status = Needs Family Input`
10. `Household Essentials` — inline view, filter `Status = Needs Family Input`
11. `Stores` — inline view, filter `Status = Needs Family Input`
12. `Vehicle Schedule` — inline view, filter `Status = Needs Family Input`
13. `Gift Tracker` — inline view, filter `Status = Needs Family Input`

Collapse each view to its title bar by default (Notion's "collapse" toggle on inline views) so an
empty view reads as a single quiet line rather than an empty table — the family should be able to
scan the column and see at a glance which of the thirteen have anything in them today.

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
| 1 | 🏪 Vendors | Inline view of Vendors, filtered: Status = Active, sorted by Vendor Name |
| 2 | 🏥 Clinic Contacts | Inline view of Vendors, filtered: Category = Medical, Status = Active |
| 3 | 🏫 Schools | Inline view of Vendors, filtered: Category = School, Status = Active |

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

Household Members is built first (Step 1), but six of its relation fields point to databases that don't exist yet at that point. Now that all fourteen databases exist, add these fields to Household Members.

Open the Household Members database → **+** to add a property → Relation for each:

| Field | Type | Target | Direction |
|---|---|---|---|
| Doctor / Clinic | Relation | Vendors | Dual — show back-relation on Vendors as "Doctor/Clinic Members" |
| School / Employer | Relation | Vendors | Dual — show back-relation on Vendors as "School/Employer Members" |
| Insurance Policies | Relation | Insurance Policies | Dual — show back-relation on Insurance Policies as "Insured" |
| Vendors | Relation | Vendors | Dual — show back-relation on Vendors as "Members Linked" |
| Allergies | Relation | Medical Records | Dual — show back-relation on Medical Records as "Allergies" |
| Emergency Contact | Relation | Household Members | One-way — no back-relation |

This step is run by the onboarding agent after all fourteen databases are built. The client does not do this manually.

---

### Step 12 — Record database IDs

Once all fourteen databases exist, retrieve the **collection URL** for each database from the Notion MCP (it appears as `collection://...` in the data-source response when you fetch a database). These are more reliable than page IDs. Provide them to me and I will record them in variables.md.

Collection URLs needed:
- Household Tracker → `NOTION_DATABASE_URL`
- Vendors → `VENDOR_DATABASE_URL`
- Household Members → `MEMBERS_DATABASE_URL`
- Stores → `STORES_DATABASE_URL`
- Documents → `DOCUMENTS_DATABASE_URL`
- Insurance Policies → `INSURANCE_DATABASE_URL`
- Schedule → `SCHEDULE_DATABASE_URL`
- Medical Records → `MEDICAL_DATABASE_URL`
- Payments → `PAYMENTS_DATABASE_URL`
- School Calendar Events → `SCHOOL_CALENDAR_DATABASE_URL`
- Household Essentials → `HOUSEHOLD_ESSENTIALS_DATABASE_URL`
- Vehicle Schedule → `VEHICLE_SCHEDULE_DATABASE_URL`
- Gift Tracker → `GIFT_TRACKER_DATABASE_URL`
- Dashboard page ID → `DASHBOARD_PAGE_ID`

(Renewal Procedures — leave blank until it is created and confirmed.)
