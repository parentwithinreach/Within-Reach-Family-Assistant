# Within Reach — Notion Database Build Instructions

Use this file to build all fifteen Notion databases for the Within Reach Family Assistant workspace.

You have access to the Notion MCP. Build each database in the order listed — later databases contain Relation fields that link back to earlier ones. Do not skip ahead.

Build all databases inside the same Notion page (the client's dashboard). Ask me for the dashboard page ID before starting if you don't already have it.

**Schema source of truth:** All schemas below are verified against the Lim Family demo workspace, with corrections from a live production onboarding (session 13 — see `setup/changelog.md`). Back-relations (fields that auto-appear in a DB when another DB links to it) are noted but do not need to be built manually — see the ⚠ notes on Household Tracker and Vendors below for two places this distinction was previously wrong in this file.

**Universal invariant — Needs Family Input:** every client-facing database (all fifteen except
Renewal Procedures, which is operator-maintained and never shown to the client) must carry a
`Needs Family Input` option on its `Status` select and a `Question for Family` text field. Any
workflow touching any of these fourteen databases can flag a row this way — it is not limited to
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
| 15 | Personnel | → Household Members, Vendors |

---

## Database schemas and views

---

### 1. Household Members

| Column | Type | Options / Notes |
|---|---|---|
| Full Name | Title | |
| Chinese Name | Text | Name in Chinese characters, if applicable — checked during member matching (self-resolution.md SR4) alongside Full Name |
| Alias | Text | Nickname or informal address term (e.g. "Gong Gong," "Ah Ma") — one per line if more than one. Checked during member matching (self-resolution.md SR4) alongside Full Name and Chinese Name. Added post-launch, confirmed real via a live production client's Notion workspace (same treatment as Personnel, session 13) — not designed speculatively. |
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
| Category | Select | Bills, Subscriptions, School, Enrichment, Movement, Medical, Insurance, Household, Government, Helper Agency, Other |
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

⚠ **Session 13 fix:** do not build a "Members Linked" relation column here — it is a
back-relation, not a native field. It appears automatically once Household Members' "Vendors"
relation (Step 11, after all databases exist) is built. Building it manually here creates a
second, duplicate relation pair between the same two databases.

**Back-relations (auto-created):** Insurance Policies as Insurer (← Insurance Policies), Medical Records as Clinic (← Medical Records), Schedule (← Schedule), School Calendar Events (← School Calendar Events), Tracker Entries (← Household Tracker "Vendor"), Doctor/Clinic Members (← Household Members "Doctor/Clinic"), School/Employer Members (← Household Members "School/Employer"), Members Linked (← Household Members "Vendors"), Personnel (Primary) (← Personnel "Vendor [Primary]"), Personnel (Secondary) (← Personnel "Vendor [Secondary]")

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
| Needs Input | Table | Status = Needs Family Input | — | — |

---

### 3. Stores

One row per store or supplier used for household shopping. Linked to Household Essentials and Gift Tracker.

| Column | Type | Options / Notes |
|---|---|---|
| Store Name | Title | |
| Aliases | Text | One per line, lowercase OK. Statement/receipt name variants (e.g. "NTUC FP", "FAIRPRICE FINEST XTRA") — used for fuzzy matching by agent (context/store-lookup.md). |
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
| Status | Select | Valid, Expired, Cancelled, Needs Family Input |
| Google Drive Link | URL | Or 1Password URL to the actual file |
| Medical Record Link | Relation | → Medical Records — dual (other side: "Document Link" on Medical Records). **Not a back-relation — build this explicitly.** Links a filed Medical Record-type document to its Medical Records row (`context/document-vault-workflow.md` Step 7). |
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
| Vendor | Relation | → Vendors — dual (other side: "Tracker Entries" on Vendors). **Not a back-relation — build this explicitly.** Every workflow that logs a bill links it here (see `context/whatsapp-workflow.md` / `context/email-workflow.md`: "link it to the Vendor record by adding the new row to the Vendor's Tracker Entries relation") — without this field the logging step has nothing to link. |
| Member | Relation | → Household Members — dual (other side: "Bills & Obligations" on Household Members). **Not a back-relation — build this explicitly**, same reasoning as Vendor above. |
| Medical Record Link | Relation | → Medical Records — dual (other side: "Household Tracker Link" on Medical Records). **Not a back-relation — build this explicitly.** Set only for rows where the linked Vendor's Category = Medical (`context/medical-crosslink.md`). |

**After Payments (database #10) exists, add one more field here:**

| Column | Type | Options / Notes |
|---|---|---|
| Total Paid | Rollup | Relation: Payments → Target property: Amount Paid, function `sum`. `ADD COLUMN "Total Paid" ROLLUP('Payments', 'Amount Paid', 'sum')` |

**Back-relations (auto-created):** Insurance (← Insurance Policies "Premium Charges"), Payments (← Payments "Bill")

⚠ **Session 13 fix:** this schema previously omitted the Vendor and Member columns entirely, listing them only as "back-relations (auto-created)" — but nothing in Vendors' or Household Members' own schemas created a relation pointing at Household Tracker, so the back-relations could never actually appear. Confirmed via `context/whatsapp-workflow.md`/`context/email-workflow.md`, which already assumed a "Tracker Entries" relation existed on Vendors. If you're building from an older checkout that still shows Vendor/Member as back-relations only, add them as explicit relation columns per the table above before building Insurance Policies or Payments.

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
| Category | Select | School, Enrichment, Movement, Medical, Family, Other |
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
| Type | Select | Consultation, Vaccination, Specialist Referral, Emergency, Annual Check, Invoice, Dental, Observation, Other |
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

**Back-relations (auto-created):** Allergies (← Household Members "Allergies" — records linked as allergy documentation for a member), Document Link (← Documents "Medical Record Link"), Household Tracker Link (← Household Tracker "Medical Record Link")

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
| Bill Source File | Rollup | Relation: Bill → Target property: Source File (from Household Tracker) — auto-pulls original invoice. `ADD COLUMN "Bill Source File" ROLLUP('Bill', 'Source File', 'show_original')` |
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

### 15. Personnel

**Added session 13.** Not part of the original database set — confirmed real via a live production
client's Notion workspace, not designed speculatively. One row per individual contact the family
interacts with who is neither a household member nor a vendor organization itself: therapists,
tutors, coaches, teachers, and children's school friends (with the friend's parent contact info).
Distinct from the Household Members Role options added for family-office households (Nanny,
Personal Assistant, Executive Assistant, Driver) — those are people who work *in* the household;
Personnel is an address book of people *outside* it. Links to Household Members (who the contact is
connected to) and Vendors (the organization they work through, if any — e.g. a therapist's primary
clinic).

| Column | Type | Options / Notes |
|---|---|---|
| Full Name | Title | |
| Email | Email | |
| Household Members | Relation | → Household Members — dual (other side: "Personnel" on Household Members) |
| Vendor [Primary] | Relation | → Vendors — dual (other side: "Personnel (Primary)" on Vendors). The org this contact primarily works through, e.g. a therapist's main clinic. |
| Vendor [Secondary] | Relation | → Vendors — dual (other side: "Personnel (Secondary)" on Vendors). A second affiliated org, if any. |
| Parent Contact | Text | Name + number, e.g. "Claire: 97373394" — for a child's school friend, whichever parent is the go-to contact |
| Parent Name | Text | e.g. "Mother: Claire Father: Edwin" |
| Phone | Phone | This contact's own number |
| Role | Select | Therapist, School Friend, Tutor, Coach, Teacher, Other |
| Status | Select | Active, Needs Family Input |
| Question for Family | Text | Populated when Status = Needs Family Input |
| Notes | Text | |

**Views to create after building the schema:**

| View name | Type | Filter | Sort | Group |
|---|---|---|---|---|
| All Personnel | Table | — | Full Name A→Z | — |
| By Role | Table | — | Full Name A→Z | Group by Role |
| Needs Input | Table | Status = Needs Family Input | — | — |

**Sensitive data note:** Phone numbers and parent names/numbers here fall under the same
live-with-client, never-through-Claude handling as Household Members' sensitive fields
(operator-runbook.md Step 9) — populate on the call, not from any pre-shared document.

---

## Dashboard page

Create this after all fifteen databases are built. The dashboard is a single Notion page that links to the databases via inline filtered views.

### Page setup

1. Create a new page inside the client's workspace. Title: `[Surname] Family Dashboard`
2. Set the page icon to 🏠 (or any house/home emoji)

---

### Implementation notes — building inline views via the Notion MCP (session 13)

Confirmed by direct testing while building a live client dashboard. The Notion MCP's page-content
markdown and its dedicated view tool behave in specific, non-obvious ways — read this before
building Sections 2–7 below, since the wrong approach either errors outright or silently produces
a page of dead links instead of live data.

1. **You cannot create a brand-new inline database embed by writing a `<database>` tag directly
   into page content.** The API rejects it: `<database>` tags in content markdown only *preserve or
   reorder blocks that already exist on the page* — they are not a way to add one. Attempting this
   returns a `validation_error` telling you to use `<mention-database>` or a normal link instead.
2. **`<mention-database url="...">` creates a clickable link, not a live embedded table.** Useful
   for a "jump to this view" reference, useless for a dashboard that's supposed to show data at a
   glance.
3. **The only way to create a genuine live inline view is `notion-create-view` with
   `parent_page_id` set to the dashboard page.** This *always appends the new block at the current
   end of the page* — there is no way to target a specific position, column, or callout at creation
   time.
4. **However, once a block exists (from step 3), you CAN move it anywhere on the page — including
   nesting it inside a `<column>` or `<callout>` — by referencing its exact `<database url="...">`
   tag in `notion-update-page` with `update_content` or `replace_content`.** The API treats a
   matching tag as "place this existing block here," not "create a new one," so moving it out of
   its old position and into a new one (even nested inside columns/callouts) works cleanly and does
   not duplicate it. **Practical build order per section: create the view via `create_view` (it
   lands at page-end), fetch the page to get its resulting block URL, then move that tag into its
   real position via `update_content`.**
5. **To add a second tab to an already-created inline view (e.g. a Board tab alongside a Calendar
   tab on the same embed) rather than creating a second, separate block, call `notion-create-view`
   again with `database_id` set to the block's own URL** (the URL you got back in step 4 — not the
   original database's ID). This attaches as a new view tab on that same embed. Confirmed working
   for combinations like a Calendar + Board (grouped by Day) pair on one Schedule embed, and a full
   table + filtered "Upcoming" pair on one School Calendar Events embed.
6. Given points 3–5, **Sections 6 and 7's 4-column and 3-column grids are fully achievable as true
   nested embeds**, not just links — don't settle for a flattened, sequential layout unless you hit
   a specific blocker. (One real onboarding did flatten them for time reasons; that's a shortcut,
   not a documented limitation.)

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

**Session 13 revision:** a Notion inline database view block is bound to a single data source, so
this callout stacks one filtered view per database rather than a single combined view — that part
is unchanged. What changed is the mechanism and the label style, confirmed against a real client
dashboard reference: below the subtext, add a **bold text label** (just the category name, e.g.
`**Bills**`) followed immediately by a genuine **live embedded table** (built per the
Implementation Notes above — create via `create_view` + `parent_page_id`, then move the resulting
tag into this callout), filtered to `Status = Needs Family Input`, repeated for every client-facing
database (all fifteen except Renewal Procedures, which is operator-only and never shown here) — in
this order:

1. **Bills** — Household Tracker, filter `Status = Needs Family Input`
2. **Documents** — Documents, filter `Status = Needs Family Input`
3. **Insurance** — Insurance Policies, filter `Status = Needs Family Input`
4. **Schedule** — Schedule, filter `Status = Needs Family Input`
5. **Medical** — Medical Records, filter `Status = Needs Family Input`
6. **Vendors** — Vendors, filter `Status = Needs Family Input`
7. **Household Members** — Household Members, filter `Status = Needs Family Input`
8. **Payments** — Payments, filter `Status = Needs Family Input`
9. **School Events** — School Calendar Events, filter `Status = Needs Family Input`
10. **Household Essentials** — Household Essentials, filter `Status = Needs Family Input`
11. **Stores** — Stores, filter `Status = Needs Family Input`
12. **Vehicles** — Vehicle Schedule, filter `Status = Needs Family Input`
13. **Gifts** — Gift Tracker, filter `Status = Needs Family Input`
14. **Personnel** — Personnel, filter `Status = Needs Family Input`

Keep each embed's shown properties minimal (title + Question for Family, roughly) rather than the
view's full default column set — a 14-table stack reads as noise otherwise. Notion's per-view
"collapse to title bar" toggle is a UI-only setting with no exposed API property as of this writing,
so an empty category currently still shows as an empty table rather than collapsing automatically;
if that changes, prefer it.

**Right column callout — 📅 Today + Coming Up**
Inside the callout, add the heading: `📅 Today + Coming Up`
Subtext: `Bills, renewals, and forms due in the next 7 days.`
Below the subtext, embed a genuine **live table of Household Tracker**, filtered to: `Due Date is on or before [today + 7 days]` and `Status is not Paid` and `Status is not Cancelled` — same build-then-move mechanism as above, not a link.

Add a **divider** below the two-column section.

---

### Section 3 — Bills calendar

Add heading: `💰 Bills & Renewals — Calendar`
Subtext: `All dated obligations on a month grid.`
Embed a live inline view of Household Tracker (build-then-move per the Implementation Notes above)
with **two tabs on the same embed**, confirmed against a real client reference:
1. **This Month** — Calendar view, grouped by `Due Date`
2. **Due This Week** — Table view, filter `Due Date is on or before [today + 7 days]` and `Status is not Paid` and `Status is not Cancelled`, sorted by `Due Date` ascending

---

### Section 4 — Schedule

Add subtext: `Kids' activities, pickups, and family events.`
Embed a live inline view of Schedule with **two tabs**:
1. **Weekly Rhythm (recurring)** — Board view, grouped by `Day` (a multi-select — an activity spanning multiple days will appear in each day's column, which is correct), filtered to `Status = Active`, showing `Start Time`, `End Time`, `Location`, `Child`, `Pickup By`
2. **This Week** — Calendar view, grouped by `Next Session`, filtered to `Status = Active`

---

### Section 5 — School term dates

Add heading: `🏫 School Term Dates`
Subtext: `Term starts, holidays, exams, sports days.`
Embed a live inline view of School Calendar Events with **two tabs**:
1. **School Term Dates** — Table view, all columns, sorted by `Start Date` ascending
2. **Upcoming** — Table view, filter `Start Date is on or after today`, sorted by `Start Date` ascending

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

Household Members is built first (Step 1), but six of its relation fields point to databases that don't exist yet at that point. Now that all fifteen databases exist, add these fields to Household Members.

Open the Household Members database → **+** to add a property → Relation for each:

| Field | Type | Target | Direction |
|---|---|---|---|
| Doctor / Clinic | Relation | Vendors | Dual — show back-relation on Vendors as "Doctor/Clinic Members" |
| School / Employer | Relation | Vendors | Dual — show back-relation on Vendors as "School/Employer Members" |
| Insurance Policies | Relation | Insurance Policies | Dual — show back-relation on Insurance Policies as "Insured" |
| Vendors | Relation | Vendors | Dual — show back-relation on Vendors as "Members Linked" |
| Allergies | Relation | Medical Records | Dual — show back-relation on Medical Records as "Allergies" |
| Emergency Contact | Relation | Household Members | One-way — no back-relation |

This step is run by the onboarding agent after all fifteen databases are built. The client does not do this manually. (Household Members also picks up a seventh, unlisted relation automatically: "Personnel" — the back-relation from Personnel's own "Household Members" field, built during Personnel's own creation in Step 15. Nothing to build here for it.)

---

### Step 12 — Record database IDs

Once all fifteen databases exist, retrieve the **collection URL** for each database from the Notion MCP (it appears as `collection://...` in the data-source response when you fetch a database). These are more reliable than page IDs. Provide them to me and I will record them in variables.md.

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
- Personnel → `PERSONNEL_DATABASE_URL`
- Dashboard page ID → `DASHBOARD_PAGE_ID`

(Renewal Procedures — leave blank until it is created and confirmed.)
