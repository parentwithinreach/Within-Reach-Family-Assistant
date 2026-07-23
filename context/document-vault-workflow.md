# Document Vault Workflow — Context & Instructions

Handles any document shared by the client or arriving as an email attachment. Files it to Google Drive, creates or updates a row in the Documents database, and links related records. Also handles document queries ("when does X expire?", "find my passport details").

---

## Variables

Read from variables.md before executing.

| Variable | Description |
|---|---|
| DOCUMENTS_DATABASE | Notion database name — one row per document |
| DOCUMENTS_DATABASE_URL | Collection URL for direct querying |
| INSURANCE_DATABASE | Notion database name — insurance policies |
| INSURANCE_DATABASE_URL | Collection URL |
| MEDICAL_DATABASE | Notion database name — medical records (one row per visit or medical event) |
| MEDICAL_DATABASE_URL | Collection URL |
| MEMBERS_DATABASE_URL | For holder lookup and relation linking |
| DRIVE_DOCUMENTS_FOLDER | Google Drive folder ID where documents are filed |
| SENSITIVE_DOC_STORAGE | Where to store sensitive document numbers: `notion` (default), `skip`, or `redacted` |

---

## Mode detection

| Trigger | Mode |
|---|---|
| Client shares an image, PDF, or file | Intake mode — run Steps 1–8 |
| Email attachment classified as Document | Intake mode — run Steps 1–8, attachment already parsed |
| Client asks about a document ("when does X expire", "find my Y") | Query mode — run Step 9 only |
| Health reading or observation with no formal document (routed from triage-logic.md's Health Observation domain — "Ah Ma's BP was 150/95", a photo of a BP monitor or thermometer, "Ethan had a fever last night") | Observation mode — run Steps O1–O5 only |

---

## Intake mode

### Step 1 — Parse

Read all visible content before acting.

- **Image, shared directly in chat (WhatsApp/Dispatch):** read every line of visible text,
  including fine print, watermarks, and field labels — this is native multimodal reading of the
  live conversation attachment, unaffected by anything below.
- **Image, arrived as an email attachment** (handed off from `email-workflow.md` Step 2 — e.g. a
  photo of a passport sent by email): do **not** attempt to read the image file itself — the
  managed Drive connector cannot return content Claude can visually interpret from an image
  (confirmed by direct testing). Instead, locate the `[<messageId>] <original filename> (OCR)`
  Google Doc the Apps Script created alongside it (same folder, same search pattern as
  `email-workflow.md` Step 1) and read *that* via `read_file_content`. If no `(OCR)` companion
  exists, the conversion failed for this image — flag per the unclear-document case below rather
  than guessing from the filename alone.
- **PDF:** read the full document. For multi-page documents, read all pages.
- **Pasted text:** read in full.

If the document is too blurry or key fields are unreadable:
`⚠ Document unclear — please reshare at higher resolution or paste the text.`

If the input contains multiple distinct documents (e.g. a passport scan and a work permit in the same message), treat each as a separate item and process each independently through Steps 2–8.

---

### Step 2 — Classify document type

Assign exactly one Document Type from the following list. Match to the select options in the Documents database — spelling must be exact.

| Document Type | Signals |
|---|---|
| **Passport** | "Passport", travel document, biometric page, MRZ lines at bottom |
| **IC/NRIC** | "Identity Card", "NRIC", pink/blue card, S/T/F/G prefix |
| **Birth Certificate** | "Certificate of Birth", "Birth Certificate", registration number |
| **Driving Licence** | "Driving Licence", "Driver's License", licence number, vehicle classes |
| **Work Permit** | "Work Permit", "WP", MOM, S$450 levy signal |
| **Employment Pass** | "Employment Pass", "EP", MOM, salary threshold |
| **S Pass** | "S Pass", MOM, mid-skilled worker |
| **Dependent Pass** | "Dependent's Pass", "DP", family member of EP/S Pass holder |
| **LTVP** | "Long-Term Visit Pass", "LTVP" |
| **FIN** | Foreign Identification Number card — standalone FIN document |
| **Insurance Policy** | Policy schedule, certificate of insurance, coverage summary |
| **Medical Record** | Referral letter, discharge summary, vaccination record, lab results, specialist report, medical certificate. *Not* a clinic bill with an amount due and no report content — that is Money Management (triage routes it to the Household Tracker), not a vault document; that path still reaches Medical Records via `context/medical-crosslink.md`, called from whatsapp-workflow.md/email-workflow.md once the Tracker row is logged. A document that is both (e.g. a specialist report with an attached invoice) is two items: Medical Record here, Payment via Money Management. |
| **Tenancy Agreement** | Rental contract, lease agreement, landlord/tenant signatures |
| **Enrolment Letter** | School acceptance, enrolment confirmation, student ID letter |
| **Service Contract** | Maintenance contract, service agreement, SLA document |
| **Other** | Anything that doesn't match the above |

If you cannot confidently classify: use **Other** and write the reason in Notes. Do not halt.

---

### Step 3 — Identify holder

Match the document to a household member.

1. Look for a name printed on the document. Run `context/self-resolution.md` SR4 against it (matches Full Name, Chinese Name, and Alias — not a bare exact-Full-Name query).
2. If the name matches exactly: use that member as Holder.
3. If the name is **clear but has no Members row** (the document plainly belongs to a specific person — their name is printed on it — who isn't in the database yet, e.g. a grandparent's first document): run `context/self-resolution.md` SR4-N (new member protocol). It creates the Members row — confirmed with the client when present, `Status = Needs Family Input` when unattended — so Holder can link now instead of dead-ending. Use the new row as Holder.
4. If the name is genuinely ambiguous or absent:
   - For passes/permits: the employer or agent name on the document may clarify (e.g. Work Permit typically belongs to the Helper).
   - For shared documents (Tenancy Agreement, some Insurance Policies): link all relevant members.
   - If still unclear: flag `⚠ Holder unclear — please confirm which household member this belongs to.` Create the row with Holder blank and Status = Needs Family Input. (Do not run SR4-N on a guess — it needs a clearly identified person.)

---

### Step 4 — Extract fields

Pull these fields from the document. Leave blank if genuinely absent — do not guess.

| Field | What to extract | Notes |
|---|---|---|
| Document Name | Descriptive title | e.g. "Maria Santos — Work Permit", "Emma Lim — Passport" |
| Document Type | From Step 2 | Exact string from the select list |
| Holder | From Step 3 | Relation to Household Members |
| Document Number | The ID/reference number on the document | See SENSITIVE_DOC_STORAGE rule below |
| Country | Issuing country | e.g. "Singapore", "Philippines", "United Kingdom" |
| Issue Date | Date the document was issued | ISO date YYYY-MM-DD |
| Expiry Date | Date the document expires | ISO date YYYY-MM-DD — critical for Document Watch |
| Notes | Any relevant context | e.g. "Renewed copy — supersedes previous entry", policy coverage notes |

**SENSITIVE_DOC_STORAGE rule:**
- `notion` (default): extract Document Number and store it in the Notion row.
- `skip`: do not extract or store Document Number. Leave blank. Add to Notes: "Document number not stored per household preference."
- `redacted`: extract Document Number, store only first 3 and last 3 characters with asterisks for the middle. e.g. `S••••123A` → store as `S**123A`.

---

### Step 5 — Duplicate check

Query DOCUMENTS_DATABASE_URL for an existing row where:
- Document Type matches, AND
- Holder matches, AND
- Country matches (where applicable)

**No match:** proceed to Step 6 — create a new row.

**Match found:**
- If the new document has a later Issue Date or Expiry Date than the existing row: this is a **renewal**. Update the existing row (new Issue Date, new Expiry Date, new Document Number if changed, Status → Valid). Do not create a duplicate. Add to Notes: "Updated [date] — renewal."
- If dates are the same or earlier: true duplicate. Skip. Flag: `⚠ Duplicate: [Document Type] for [Holder] already on file. No changes made.`

---

### Step 6 — File to Google Drive

1. Name the file using this format:
   `[Document Type] — [Holder first name] — exp [YYYY-MM].[ext]`
   - If no expiry date: `[Document Type] — [Holder first name] — issued [YYYY-MM].[ext]`
   - If neither: `[Document Type] — [Holder first name] — [today YYYY-MM-DD].[ext]`
   - Extension: preserve original (.pdf, .jpg, .png)
   - Examples:
     - `Work Permit — Maria — exp 2027-03.pdf`
     - `Passport — Emma — exp 2031-08.jpg`
     - `Tenancy Agreement — Poh Family — issued 2025-01.pdf`

2. Get the file into `DRIVE_DOCUMENTS_FOLDER` — the mechanism depends on where it came from:

   **Shared directly in chat (WhatsApp/Dispatch), no Apps Script involved:**
   Upload via the managed Drive connector (`create_file`):
   - `title`: formatted name from Step 1 above
   - `contentMimeType`: match original (application/pdf, image/jpeg, image/png)
   - `base64Content`: the binary Claude already has from the shared message (or `textContent` if
     it arrived as text) — no download URL needed
   - `parentId`: DRIVE_DOCUMENTS_FOLDER
   - `disableConversionToGoogleType: true`
   - If neither an attachment nor a fetchable URL is available: flag
     `⚠ Could not file [filename] to Drive — please reshare the file directly in this chat.`
   - **Verify the upload landed intact:** compare the returned `fileSize` against the known size of
     the original content Claude received. A mismatch means the Drive copy may be corrupted or
     truncated — this does **not** affect the document's extracted fields already recorded in Steps
     2–4 (Claude already read the document directly from the chat before any Drive upload); it only
     means the *permanent record* in Drive may be unreliable. On mismatch, log
     `⚠ Drive copy of [filename] may be incomplete (expected [N] bytes, got [M]) — fields already
     recorded; reshare in chat if a reliable Drive copy is needed.` Do not block or delay writing
     the Notion row over this — proceed to Step 7 regardless.

   **Arrived as an email attachment (Document type, handed off from `email-workflow.md` Step 2):**
   The file already exists — the client-owned Apps Script (`tools/gmail-to-drive/`) filed it to
   `DRIVE_INVOICES_FOLDER` (the landing zone for *all* email attachments, invoices and documents
   alike) before this workflow ever saw it. Give it a proper home in Documents:
   - Copy the **original document file** into `DRIVE_DOCUMENTS_FOLDER` via the managed Drive
     connector (`copy_file`), using the formatted name from Step 1 as the copy's title. If the
     source was an image, copy the original image — **not** its `(OCR)` companion Doc from Step 1;
     that Doc was a parsing aid for Claude to read the content and is not the record a human should
     be linked to. (`copy_file` operates entirely within Drive — it does not re-transmit content
     through a tool parameter, so it is not subject to the same size-verification concern as
     `create_file` above; confirmed reliable by direct testing.)
   - *Known limitation:* the managed Drive connector's confirmed tool set has no verified
     delete/move operation, so the original (and, for images, its OCR companion) stays in the
     invoices landing zone as a duplicate after copying. This is harmless (the Documents-DB row
     correctly points at the Documents-folder copy) but not tidy — revisit once a delete tool is
     confirmed, and until then an operator can periodically clear stray document-type files out of
     `DRIVE_INVOICES_FOLDER` by hand if it matters to a given client.

3. Save the resulting Google Drive URL for Step 7.

---

### Step 7 — Write Notion row

**If creating a new row** — create in DOCUMENTS_DATABASE:

| Notion Property | Type | Value |
|---|---|---|
| Document Name | Title | From Step 4 |
| Document Type | Select | From Step 2 — exact string |
| Holder | Relation | From Step 3 — link to Household Members row |
| Document Number | Text | From Step 4 — apply SENSITIVE_DOC_STORAGE rule |
| Country | Text | From Step 4 |
| Issue Date | Date | From Step 4 — YYYY-MM-DD |
| Expiry Date | Date | From Step 4 — YYYY-MM-DD |
| Status | Select | `Valid` if document is current; `Expired` if expiry date is in the past |
| Google Drive Link | URL | From Step 6 |
| Notes | Text | From Step 4 |

**If updating an existing row** — update only: Issue Date, Expiry Date, Document Number (if changed), Google Drive Link (replace with new file), Status, Notes (append renewal note). Do not overwrite fields that haven't changed.

**Insurance Policy cross-link:**
If Document Type = Insurance Policy:

1. **Resolve the Insurer as a Vendor first.** Read `context/vendor-lookup.md` and run Steps V1–V2 against the insurer name extracted from the document, treating it the same as any other vendor:
   - Exact match: use the canonical Vendor row.
   - No match: run Step V4 (new vendor protocol) to create one — Category = Insurance. Do not leave the Insurer relation pointing at nothing.
   - This reuses the existing vendor matching/creation logic rather than duplicating it — an insurer is a vendor like any other.

2. Query INSURANCE_DATABASE_URL for a row where Policy Name or Insurer (now resolved to the canonical Vendor from step 1) matches.

3. **If found:** link the Documents row to that Insurance Policies row via the `Insurance Policy Link` relation. Update the existing row's Policy Document relation to point back at this Documents row if it doesn't already.

4. **If not found: create the Insurance Policies row** — do not just flag it. Extract what's stated in the document (leave blank if not present, never guess):

   | Insurance Policies Property | Value |
   |---|---|
   | Policy Name | From the document, e.g. "AIA HealthShield Gold Max — [Holder name]" |
   | Coverage Type | If inferable from document content (Health, Life, Travel, Home, Motor, Personal Accident, Critical Illness, Helper, Other) — else leave blank |
   | Status | `Active` |
   | Insured | From Step 3 — Holder |
   | Insurer | The resolved Vendor from step 1 |
   | Policy Number | If stated |
   | Policy Start | If stated |
   | Renewal Date | If stated |
   | Annual Premium | If stated |
   | Coverage Amount | If stated |
   | Policy Document | Relation back to this Documents row |

   Link the Documents row to this new Insurance Policies row via `Insurance Policy Link`.

5. **If genuinely insufficient information to create a meaningful row** (e.g. can't determine even a Policy Name or Insurer): fall back to flagging — `⚠ Not enough information to create an Insurance Policies row — [what's missing]. File the document and add the policy manually.` This should be rare now that step 1 resolves the insurer independently of the policy row itself.

**Medical Record cross-link:**
If Document Type = Medical Record:

1. **Resolve the Clinic as a Vendor first.** Read `context/vendor-lookup.md` and run Steps V1–V2 against the clinic or hospital *organization* named on the document, same as any other vendor:
   - Exact match: use the canonical Vendor row.
   - No match: run Step V4 (new vendor protocol) to create one — Category = Medical. Do not leave the Clinic relation pointing at nothing.

1b. **If the document also names an individual practitioner** distinct from the clinic itself
   (a specialist report or referral letter signed "Dr Lim, SBCC Clinic" — Dr Lim is the individual,
   SBCC is the Vendor resolved in step 1): read `context/personnel-lookup.md` and run it against the
   practitioner's name, `Role = Other` (Personnel's Role list has no Doctor option; do not force one
   of the existing options). Link the resolved/created Personnel row's `Vendor [Primary]` to this
   Clinic Vendor **only if `Vendor [Primary]` is currently empty — do not overwrite an existing
   value**. If `Vendor [Primary]` is already set to a different vendor, link this Clinic Vendor via
   `Vendor [Secondary]` instead (leave unchanged if Secondary is also already occupied — note the
   conflict in the Personnel row's Notes rather than dropping it). Also link its `Household Members`
   relation to the Holder from Step 3. This never blocks the cross-link — proceed to step 2
   regardless of whether Personnel resolution completes.

2. Query MEDICAL_DATABASE_URL for an existing row where Clinic matches (the resolved Vendor from step 1) and Date matches the visit/document date.

3. **If found:** the visit is already logged — update that row rather than duplicating: set `Receipt` to the Drive URL from Step 6 if empty, append anything new the document adds to `Diagnosis / Notes`, write today's date to `Last Synced`, and set `Document Link` to this Documents row if not already linked.

4. **If not found: create the Medical Records row** — do not just flag it. Extract what's stated in the document (leave blank if not present, never guess):

   | Medical Records Property | Value |
   |---|---|
   | Record | `[Member first name] — [short descriptor] [YYYY-MM-DD]`, e.g. "Ethan — MMR vaccination 2026-06-01" |
   | Member | From Step 3 — Holder (relation to Household Members) |
   | Clinic | The resolved Vendor from step 1 |
   | Date | Visit/issue date from the document |
   | Type | Closest select option: Consultation / Vaccination / Specialist Referral / Emergency / Annual Check / Invoice / Dental / Other. If unclear, use Other |
   | Diagnosis / Notes | Findings, diagnosis, or vaccine given — as stated |
   | Amount | If stated |
   | Insurance Claim | `Not Applicable` unless the document indicates a claim |
   | Follow-up Date | If stated |
   | Follow-up Notes | If stated |
   | Receipt | Google Drive URL from Step 6 |
   | Document Link | Relation back to this Documents row |
   | Status | `Logged` |
   | Last Synced | Today's date |

5. **Link via relation:** set the Documents row's `Medical Record Link` property to this Medical Records row. The dual relation keeps the Medical Records row's `Document Link` in sync automatically — no manual Notes cross-reference needed.

6. **If a Follow-up Date was set:** create a single event on that date on CALENDAR_MEDICAL, titled `Follow-up: [Record title]`, and write the returned event ID to the Medical Records row's `Calendar Event ID`. (Document Watch does not cover medical follow-ups — this is the only place the reminder gets created.)

   **Description** — same principle as `document-watch.md`'s renewal alerts (put the details a
   parent needs in the event itself, not just a pointer to Notion), scaled to what a medical
   record actually holds:
   ```
   Follow-up for [Member] — [Type], originally seen [Date] at [Clinic].

   [Diagnosis / Notes — the original visit's findings, verbatim, if any]

   Follow-up notes: [Follow-up Notes — if set, else omit this line]

   Full record: [Notion page URL for this Medical Records row]
   ```
   Omit the `Diagnosis / Notes` or `Follow-up notes` blocks entirely if those fields are blank —
   do not print an empty label.

7. **If genuinely insufficient information to create a meaningful row**: fall back to flagging — `⚠ Not enough information to create a Medical Records row — [what's missing]. Document filed; add the visit manually.` This should now be rare: a named-but-missing member is handled by SR4-N in Step 3 (the row exists by the time this branch runs), so this fallback is only for documents where the member genuinely cannot be identified at all.

**Calendar Event IDs field:** leave blank — Document Watch (document-watch.md) creates the expiry alerts automatically on the next 5am scan once the Expiry Date is set.

---

### Step 8 — Confirm

One line per document processed:

`Filed: [Document Type] | [Holder] | Expires [date or "no expiry"] | [Drive filed / Drive upload failed] | Notion [created / updated]`

Flag any issues on a separate line:
`⚠ [Issue]`

---

## Query mode

### Step 9 — Answer document queries

Triggered when the client asks about a document rather than sharing one.

1. Parse the query to identify: what document type, which household member, what information they want (expiry date, document number, Drive link, renewal status).
2. Query DOCUMENTS_DATABASE_URL with appropriate filters (Document Type, Holder name).
3. Return the answer directly in one or two lines. Include the Notion page URL for the row if the client may want to open it.

Examples:
- "When does Maria's work permit expire?" → query for Work Permit + Maria → return expiry date + days remaining + link
- "Find Emma's passport" → query for Passport + Emma → return Document Number (per SENSITIVE_DOC_STORAGE), expiry date, Drive link
- "What documents are expiring soon?" → query for Status = Valid, Expiry Date within 90 days, sorted by date → list all matches

If no matching row is found: `No [Document Type] on file for [Member]. Share the document and I'll file it.`

---

## Observation mode

For health readings and observations that arrive with no formal document behind them — a pasted "Ah Ma's BP was 150/95 this morning", a photo of a blood-pressure monitor or thermometer display, "Ethan threw up twice last night". These are Medical Records rows, not Documents rows: nothing goes into the Documents database, and Drive filing happens only if an image was shared.

### Step O1 — Extract

- **Member name** — who the reading is about. Required; see O2.
- **Observation** — the measurement or event, with values and units as stated ("BP 150/95", "temp 38.6°C", "vomited twice"). Record exactly what was said; never normalise, interpret, or assess a value.
- **Date/time** — when it was taken. Convert relative references to the date they actually refer to: "this morning" / "just now" / "today" → today's date; "last night" / "yesterday" → the previous calendar day. Default to today only if genuinely unstated.
- **Context** — anything else stated (after medication, before breakfast, right arm).

If the member cannot be identified at all ("BP was 150/95" with no name and no thread/chat context resolving who): ask — `Whose reading is this?` Do not log until answered. An observation without a member is meaningless.

### Step O2 — Resolve the Member relation (required — never skipped)

The observation links to the household member via the Medical Records `Member` relation (→ Household Members, dual — the row also appears under that member's "Medical Records" back-relation in the Members database). This relation is **mandatory for observation rows**: an observation is only useful attached to a person, so no row is written until the relation can link.

1. Run `context/self-resolution.md` SR4 against the name (matches Full Name, Chinese Name, and Alias — "Ah Ma" resolves directly if set as an Alias; fall back to Role-based resolution, e.g. a sole Grandparent row, only when no Alias match exists).
2. **No Members row exists:** run SR4-N (new member protocol) — the family naming the person in a health context is a clear household-member identification. The created row (confirmed, or `Needs Family Input` unattended) becomes the relation target.
3. Two or more plausible members (e.g. "Ah Ma" with two grandmothers on file): ask which one. Do not guess and do not log until resolved.

### Step O3 — Write the Medical Records row

| Medical Records Property | Value |
|---|---|
| Record | `[Member first name] — [observation] [YYYY-MM-DD]`, e.g. "Ah Ma — BP 150/95 2026-07-21" |
| Member | Relation from Step O2 — never blank |
| Clinic | Leave blank for home observations — the "do not leave Clinic pointing at nothing" rule in the Medical Record cross-link applies to clinic-issued documents, not home readings; forcing a vendor here would invent one |
| Date | From Step O1 |
| Type | `Observation` |
| Diagnosis / Notes | The reading and context, verbatim as stated |
| Insurance Claim | `Not Applicable` |
| Receipt | If an image was shared (monitor photo): file it to DRIVE_DOCUMENTS_FOLDER via `create_file` (same mechanics and size check as Step 6's chat-share path), name it `Observation — [Member first name] — [YYYY-MM-DD].[ext]`, link the Drive URL here. Otherwise blank |
| Status | `Logged` |
| Last Synced | Today |

**Repeat readings are the point, not duplicates:** observations are a time series — a second BP reading the same week is a new row, never a duplicate flag. Skip only an exact duplicate (same member, same date, identical value already logged).

### Step O4 — Follow-up (only if asked)

If the client asks for a re-check reminder ("remind me to check again tomorrow"): set `Follow-up Date`, create a single event on CALENDAR_MEDICAL titled `Follow-up: [Record title]`, and write the event ID to the row's `Calendar Event ID` — same mechanism as the Medical Record cross-link step 6, including a populated description (not just the title). Do not create follow-ups unprompted, and never comment on whether a reading is normal, high, or concerning — logging, not assessment.

**Description** — observation rows have no Clinic (Step O3 leaves it blank by design for home
readings), so the template is a variant of Step 7.6's, built from what an observation row actually
holds:
```
Follow-up for [Member] — re-check of [Observation, verbatim, e.g. "BP 150/95"] logged [Date].

[Any context noted at the time — after medication, right arm, etc., if present]

Full record: [Notion page URL for this Medical Records row]
```
Never add an assessment of the reading here either — the description repeats what was logged, it
does not interpret it.

### Step O5 — Confirm

`Logged: Observation | [Member] | [reading] | [date][ | Follow-up [date] if set]`

---

## Edge cases

- **Document with no expiry** (e.g. Birth Certificate, some contracts): leave Expiry Date blank. Status = Valid. Document Watch will ignore it.
- **Expired document shared** (client filing an old document for records): set Status = Expired. Still file to Drive and create the Notion row.
- **Document in a foreign language**: extract what you can read, flag fields that couldn't be parsed: `⚠ [Field] could not be extracted — document appears to be in [language]. Please fill in manually.`
- **Multiple documents in one PDF** (e.g. a combined policy schedule with multiple members): split into one Notion row per document/member. File the PDF once to Drive, link the same Drive URL on all rows.
- **Tenancy Agreement or Service Contract**: no Holder in the traditional sense — link to both parents as joint holders. Expiry Date = lease/contract end date.
