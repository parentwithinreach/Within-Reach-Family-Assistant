# Changelog — Within Reach Family Assistant

---

## 2026-07-22 (session 17)

### Documents/Household Tracker ↔ Medical Records — Notes-text cross-links replaced with real relations

**Problem:** `document-vault-workflow.md` Step 7 and `medical-crosslink.md` Step MC3 linked Medical
Records to Documents and to Household Tracker by writing matching free-text into each side's
`Notes` field ("Medical Records entry: [Record title]" / "Filed in Documents: [Document Name]" /
"Filed in Household Tracker: [Bill title]"), because no relation existed between those databases.
Two independent text fields with no structural guarantee they stay in sync — the exact
copy-instead-of-link failure mode the rest of the schema avoids everywhere else (Vendor,
Insurance, Member are all real relations).

**Changes — live Notion schema (Aiwen's Dashboard workspace):**
- Documents gains `Medical Record Link` → Medical Records (dual)
- Household Tracker gains `Medical Record Link` → Medical Records (dual)
- Medical Records gains the two dual back-relations: `Document Link`, `Household Tracker Link`

**Changes — workflow docs, now linking via relation instead of appending Notes text:**
- `context/document-vault-workflow.md` Step 7 (Medical Record cross-link)
- `context/medical-crosslink.md` Step MC3
- `clients/Aiwen's Dashboard — July 2026/morning-scan-instructions.md` Step 6B (deployed instance —
  was independently duplicating medical-crosslink.md's logic; updated in place, not yet
  consolidated to reference the shared file — still open)

**Changes — onboarding schema docs, so future builds include these relations from the start:**
- `setup/operator-runbook.md` — Documents, Household Tracker, Medical Records column lists
- `setup/notion-database-build.md` — same three sections, plus back-relations line

**Notes-dupe cleanup:** searched all three databases (Documents, Household Tracker, Medical
Records) for the old cross-reference text pattern — zero rows found using it. The workflow steps
that would have written it apparently never fired against a row that survived to today (Medical
Records' visit history here is a bulk import, not workflow-generated), so there was nothing to
strip. Did find and fix a different, unrelated issue while checking: two pairs of Medical Records
rows shared an identical title (`Evan - KKH (2025-02-24)`, `Bryan - KKH (2025-02-24)`) — on
inspection these are distinct real visits (different Amount, different Notes), not duplicates, so
not deleted. Retitled with `A`/`B` suffixes to match the disambiguation convention already used
elsewhere in this database (e.g. `... (2020-08-24) A` / `... (2020-08-24) B`).

**Open finding — orphaned build log:** `log/resolved-actions.md` (130 lines, last entry
2026-06-25) is not referenced by any file in the repo — not this changelog, not CLAUDE.md, not
README. `setup/changelog.md` (this file) is the one actually wired in (referenced from README.md,
operator-runbook.md, notion-database-build.md, mcp-packages.md, coherence-check/SKILL.md) and the
one with the current entry. Neither file is in CLAUDE.md's "On every session start" list, so even
the wired-in one isn't automatically read at session start. Not resolved this session — flagging
for a decision: merge resolved-actions.md's unique content into this file and remove it, or keep
both for a reason not yet documented.

---

## 2026-07-21 (session 16)

### Store lookup utility — Stores DB had no fuzzy-match counterpart to vendor lookup

**Problem:** vendor lookup (`context/vendor-lookup.md`) resolved billing vendors via canonical
name + Aliases, but the Stores database had no equivalent. Consequences: (1) grocery receipts,
order confirmations, and statement charges from shops ("FAIRPRICE FINEST XTRA", "SHOPEE*2384-SG")
failed vendor lookup and surfaced as false "unrecognised vendor" flags or unmatched-statement
noise; (2) Stores was effectively half-wired — named in the data-sources table and digest but
never matched against by any workflow; (3) the Stores schema had no Aliases field to match
against in the first place.

**Changes:**
- `context/store-lookup.md` — new shared utility (S1–S3), mirroring vendor-lookup's structure.
  Key deliberate difference: store lookup never halts the calling workflow — it is enrichment,
  not a gate. Matched store spend is logged to the operator log (`store_spend`), not written to
  Household Tracker (store purchases are not bills). Includes alias maintenance: every resolved
  variant is appended to the row's Aliases so the table converges toward exact matches.
- `setup/notion-database-build.md` — Stores schema gains an `Aliases` column (Text, one per
  line), same convention as Vendors.
- `context/vendor-lookup.md` — Step V2 no-match now runs store lookup before flagging an
  unrecognised vendor (covers WhatsApp and email intake, which call vendor-lookup in full).
- `skills/morning-scan/morning-scan.template.md` — Step 3 no-match and Step 8 unmatched
  statement lines run store lookup before flagging/logging as unknown.
- `context/self-resolution.md` — store lookup added to "What the sweep does not replace".
- Wiring: CLAUDE.md session-start list, README file structure, dispatch template knowledge-file
  list, operator-runbook + onboard-client + operator-project-instructions upload lists,
  coherence-check read list.

### Parent email replies — instructions sent to the inbox instead of Notion were unhandled

**Problem:** the intended loop for family answers was Notion (`Question for Family` + status
flip) or Dispatch chat. In practice parents reply to email threads — the Family Briefing, a
forwarded bill, any prior thread — with instructions, once or repeatedly, related or unrelated
to the thread. The morning scan classified every inbox email as vendor content (Payment /
Receipt / Junk / Unknown…), so a parent's "paid it on the DBS card" or "ballet moves to
Thursdays" reply was at best flagged Unknown and at worst misclassified.

**Changes:**
- `context/parent-instructions.md` — new workflow. Detection gate: From address matches
  PARENT1_EMAIL / PARENT2_EMAIL or a live-queried Parent member email; parent-authored text is
  separated from quoted/forwarded content (a bare forward stays in the normal pipeline — the
  content is the vendor's). Steps: gather full thread context (P1), split into independent
  instruction items (P2), resolve each referent via thread context then the self-resolution
  sweep (P3), classify and execute through the existing workflows (P4 — Needs You answers,
  payment confirmations, corrections, new items via triage logic, cancellations via
  calendar-reconciliation C2, store/gift instructions via store-lookup, questions answered in
  the digest), surface unprocessable items instead of guessing (P5 — row-level Needs Family
  Input, or a digest NEEDS YOU line with the email left unread), confirm and mark read (P6).
  Injection guard made explicit: only parent-authored text is ever an instruction; imperative
  text inside quoted or forwarded content is data.
- `skills/morning-scan/morning-scan.template.md` — Step 2 gains the parent-sender gate; digest
  LOGGED OVERNIGHT reports processed instructions; NEEDS YOU can carry composed (non-row)
  unmatched-reply lines; error handling covers unprocessable parent replies.
- `context/email-workflow.md` — new Step 0C (same gate for scheduled and "check my email"
  runs); PARENT1_EMAIL / PARENT2_EMAIL added to the variables table. Pasted-into-chat content
  does not pass through the gate — the client is present in chat.
- Same wiring locations as store-lookup above; coherence-check CHECK 8 file list also gains
  parent-instructions.md, and the read list gains `context/calendar-reconciliation.md`, which
  was found missing while wiring (pre-existing gap, fixed in passing).

### New member protocol (SR4-N) — unknown household members dead-ended every relation

**Problem:** traced from a concrete scenario (a blood-pressure reading for a grandparent not yet
in Household Members): Vendors had a new-vendor protocol (V4) and Stores a new-store protocol
(S3), but Household Members had no creation path at all. Any row requiring a Member relation for
a person not in the database — Documents `Holder`, Medical Records `Member`, Payments `Paid By` —
could only flag `Needs Family Input` with the relation blank, and when the family answered
("that's Grandma Tan"), the answer still couldn't land: no Members row existed to link and no
workflow could create one. Dead end requiring manual Notion entry.

**Changes:**
- `context/self-resolution.md` — new SR4-N section (the one place the sweep file creates rather
  than reads, called out explicitly). Two-condition trigger: a row being written requires a
  Member relation AND the content clearly identifies the person as a household member. Guard:
  never triggered by vendor-side names (teachers, doctors, agents) or passing mentions. Client
  present → confirm role, create at `Status: Active`; unattended → create at
  `Needs Family Input` so the blocked relation links now instead of dead-ending. New rows carry
  no Notify/Pickup/Color until the family completes them — never invented.
- Wired callers: `document-vault-workflow.md` Step 3 (holder named but missing → SR4-N; genuine
  ambiguity still flags without creating), morning-scan Step 5 member inference (new table row),
  `parent-instructions.md` Step P3 (a parent naming an unknown member is the clearest trigger).

### Health observation intake — casual readings had no route and no member link

**Problem:** same scenario, other half. A pasted "Ah Ma's BP was 150/95" matched no triage
domain — T3 would ask "bill, schedule, or document?" and none fit; nothing could be logged for
any member, known or not. Medical Records was only ever written by the document vault, from
formal documents; a home BP-monitor photo would classify as Document Type "Other" and never
produce a Medical Records row at all. Per operator direction, the fix had to link readings to
the member via a **relation**, not free text.

**Changes:**
- `context/document-vault-workflow.md` — new **Observation mode** (Steps O1–O5): extracts
  member/reading/date verbatim (no normalising, no assessment of values), resolves the Medical
  Records `Member` relation (→ Household Members, dual) as a **hard requirement** — SR4 match,
  SR4-N creation if missing, ask if ambiguous, and no row is ever written without the relation.
  Row: Type = `Observation`, Clinic deliberately blank for home readings (the "never leave
  Clinic pointing at nothing" rule applies to clinic-issued documents, not home readings),
  shared monitor photos filed to DRIVE_DOCUMENTS_FOLDER and linked via Receipt. Repeat readings
  are a time series, not duplicates. Follow-up calendar event only if asked.
- `context/triage-logic.md` — new Health Observation domain (T2 signals: BP, temperature,
  fever, glucose, symptoms, monitor photos; clinic-issued reports stay Document Vault), T3
  WhatsApp question gains "or a health note?", T4 routes to observation mode, and Health
  Observation is always its own item (a clinic bill mentioning a reading is two items).
- `setup/notion-database-build.md` + `setup/operator-runbook.md` — Medical Records Type select
  gains `Observation`. **Live schema change owed in each workspace (Lim demo + Pohsers).**
- `skills/whatsapp-intake/SKILL.md` + `skills/dispatch/dispatch.template.md` — Health
  Observation routing branch added.

---

## 2026-07-20 (session 15)

### Gmail-to-Drive script was silently dropping photographed bills sent as real attachments

**Problem:** live-tested during the Ma family onboarding (continuation of session 13's Apps Script
work). A test bill photo, attached via Gmail's own paperclip/"attach file" action (not pasted or
dragged into the body), never got filed or labeled — with no error anywhere. Traced by adding
temporary `Logger.log` calls: `GmailApp.search(SEARCH_QUERY, ...)` found the message fine (matching
`has:attachment` correctly), but `message.getAttachments({includeInlineImages: false, ...})`
returned zero attachments for it. A PDF sent the identical way, from the identical account, in the
identical test, worked correctly.

**Root cause:** Gmail frequently marks an attached *image* as inline
(`Content-Disposition: inline` / `cid:` reference) even when the sender used a genuine "attach
file" action — this is Gmail's own behavior, not something the sender did wrong, and it does not
happen for non-image files like PDFs. `has:attachment` in a Gmail search query matches inline and
true attachments alike, but `getAttachments({includeInlineImages: false})` — the setting this
script shipped with — explicitly excludes inline images. The two behave differently on the exact
same message, which is what made this so hard to isolate: every visible signal (search finds it,
inbox shows a normal-looking attachment chip, no execution errors) looked correct right up until
the attachment-count check specifically.

**Impact if unfixed:** not a Ma-household-specific issue — any client whose family members
photograph and email a bill (rather than scan it as a PDF) could have that bill silently never
filed, with the failure indistinguishable from "no bills today" in both the execution log and the
family's own experience. `includeInlineImages: false` was originally chosen to keep unrelated inline
images (email signature logos, tracking pixels) out of the invoices folder — a reasonable-sounding
intent that turned out to have a much higher real cost than benefit, since `SEARCH_QUERY` already
requires a bill/document keyword match before this check ever runs, making the logo/pixel
false-positive risk low to begin with.

**Changes:**
- `tools/gmail-to-drive/Code.gs` — `includeInlineImages` changed from `false` to `true`, with an
  inline comment explaining why (the PDF-vs-image asymmetry found live, and the search-vs-getAttachments
  discrepancy).
- `tools/gmail-to-drive/README.md` — new Troubleshooting entry for "nothing files, nothing labels,
  no error, even though Gmail's own search finds the email" — walks through the same
  `Logger.log` diagnostic steps used to find this live (thread count, then attachment count),
  and the two distinct root causes they can reveal (Apps Script Gmail-index lag vs. this
  inline-image issue), since both produce identical-looking silent failures and were both
  encountered and ruled out in sequence during this same debugging session.

---

## 2026-07-20 (session 14)

### 1. Add Movement category to Vendors

Fitness and sports vendors (swim school, gymnastics, football club, etc.) were being folded into
"Enrichment," which also covers music, tuition, and language lessons — too broad to filter or
report on separately.

**Changes:** Added `Movement` as a Category option on Vendors in `setup/notion-database-build.md`
and `setup/operator-runbook.md`, and to the V4 new-vendor prompt list in
`context/vendor-lookup.md`. Split the "Enrichment and tuition" prep-list line in
`setup/client-pre-onboarding.md` into separate Enrichment and Movement lines, moving swimming to
the new category.

### 2. Rename Schedule's "Sports" category to "Movement"

Same rationale, applied to the Schedule database's Category field, and renamed rather than added
alongside — Schedule's "Sports" had no separate "Enrichment" overlap problem, just a naming
mismatch with the new Vendors terminology.

**Changes:** Renamed `Sports` → `Movement` in Schedule's Category select in
`setup/notion-database-build.md` and `setup/operator-runbook.md`. No dedicated Category-filtered
view existed for Sports, so no view updates were needed. **Operator note:** for any live client
database already built, rename the option in place via the Category field's option editor in
Notion (rather than deleting "Sports" and adding a new "Movement" option) — an in-place rename
automatically relabels it on every row already set to that value; delete-and-recreate would silently
blank those rows instead.

---

## 2026-07-20 (session 13)

Live production onboarding for the Ma family (dashboard "Aiwen's Dashboard", `clients/Aiwen's
Dashboard — July 2026/`) surfaced several gaps that only show up when actually building against
the Notion MCP rather than reading the spec — documented here so the next onboarding doesn't
rediscover them from scratch.

### 1. Household Tracker was missing its Vendor and Member relation fields entirely

**Problem:** `notion-database-build.md`'s Household Tracker schema table had no relation columns
at all, but its own "Back-relations (auto-created)" note claimed "Vendor (← Vendors), Member (←
Household Members)" — a contradiction, since nothing in Vendors' or Household Members' own schemas
ever created a relation pointing at Household Tracker. `context/whatsapp-workflow.md` and
`context/email-workflow.md` already assumed the field existed ("link it to the Vendor record by
adding the new row to the Vendor's Tracker Entries relation") — the live workflow logic was ahead
of the schema doc. Without this field, no bill could ever be linked to its vendor or the household
member it's for.

**Changes:** `setup/notion-database-build.md` — added `Vendor` (→ Vendors, dual, back-relation
"Tracker Entries") and `Member` (→ Household Members, dual, back-relation "Bills & Obligations") as
explicit relation columns on Household Tracker, with a ⚠ note explaining the previous
back-relations-only description was wrong. Also documented the `Total Paid` rollup (sum of
Payments.Amount Paid) as an explicit build step once Payments exists — previously mentioned only in
prose, no DDL given.

### 2. Vendors' "Members Linked" was documented as a native field — it's a back-relation

**Problem:** same class of bug as #1, opposite direction. Vendors' own schema table listed "Members
Linked | Relation | → Household Members" as if it were a column to build directly. It isn't —
Household Members' own schema already documents its "Vendors" field (dual, built in Step 11) with
"other side: Members Linked on Vendors." Building it again on Vendors directly would have created a
second, duplicate relation pair between the same two databases.

**Changes:** `setup/notion-database-build.md` — removed "Members Linked" from Vendors' schema
table, added a ⚠ note, and added it to Vendors' back-relations list where it belongs. Also added
Vendors' missing "Needs Input" view (present as a Status option per the universal invariant, but
never had a matching view in the Views table) and documented the exact `ROLLUP(...)` DDL for
Payments' "Bill Source File" field.

### 2 additional Household Members Role options for family-office households

**Problem:** the standard Role select (Parent, Child, Grandparent, Helper, Other) doesn't
distinguish a live-in Nanny/Personal Assistant/Executive Assistant/Driver from a generic Helper —
this client's household has all four as distinct staff roles (confirmed via a client-provided org
chart, not guessed). Not written back to `notion-database-build.md` as a required addition — this
is a per-household judgment call, not a universal schema gap. Noted here so the pattern (expand the
Role select rather than building a second table) is available as precedent.

### 3. New database: Personnel (#15)

**Problem:** no database existed for individual contacts who are neither household members nor
vendor organizations — therapists, tutors, coaches, teachers, and children's school friends (with
the friend's parent contact info). Discovered by direct comparison against a second live client's
actual Notion workspace (not designed speculatively) — confirmed via screenshots of real column
structure, not assumed.

**Changes:** `setup/notion-database-build.md` — new "15. Personnel" section: Full Name, Email,
Household Members (relation, dual), Vendor [Primary] / Vendor [Secondary] (relation, dual, two
separate relation pairs to the same Vendors database), Parent Contact, Parent Name, Phone, Role
(Therapist / School Friend / Tutor / Coach / Teacher / Other), Status + Question for Family (per
the universal invariant), Notes. Three views: All Personnel, By Role, Needs Input. Build order
table, Step 11's Household Members note, Step 12's collection-URL list, the dashboard's ❓ Needs You
stack, and `variables.template.md` / `skills/morning-scan/morning-scan.template.md`'s database
tables all updated to include it. Database count updated from 14 to 15 throughout
(`README.md`, `setup/operator-runbook.md`, `skills/onboard-client/SKILL.md`,
`skills/coherence-check/SKILL.md`, `skills/morning-scan/morning-scan.template.md`).

### 4. Dashboard page: corrected the actual Notion MCP mechanics for inline views, and rewrote Sections 2–5 to match

**Problem:** `notion-database-build.md`'s Dashboard section assumed a `<database>` markdown tag
could be used to add a new inline view directly into page content. It can't — confirmed by direct
testing, the API rejects this (`<database>` tags in content markdown only preserve/reorder blocks
that already exist on the page). The only way to create a genuine live inline view is
`notion-create-view` with `parent_page_id`, which always appends at the current end of the page —
there is no way to target a position, column, or callout at creation time. This made the
originally-specified "stack 13 collapsed inline views inside a callout" instruction for Section 2
impossible to follow literally.

**Root cause found:** an already-created inline view block *can* be moved anywhere on the page —
including nested inside a `<column>` or `<callout>` — by referencing its exact tag in a
content-update call; the API treats a matching tag as "place this existing block here," not
"create a new one." Build-then-move, not build-in-place. Also found: a second view can be added as
a *tab* on an already-created embed (not a duplicate block) by calling `create_view` again with
`database_id` set to the embed's own block URL rather than the original database's ID — confirmed
working for a Calendar+Board pair on Schedule and a full-table+filtered-view pair on School
Calendar Events, matching a second live client's actual dashboard reference (screenshotted, not
assumed).

**Changes:** `setup/notion-database-build.md` — new "Implementation notes" subsection under
"Dashboard page" documenting all of the above before Section 2. Section 2 rewritten: ❓ Needs You is
now bold category labels + genuine live embedded tables (build-then-move), not a link list, for all
fourteen client-facing databases including Personnel; 📅 Today + Coming Up is a genuine live table,
not a link. Sections 3–5 rewritten to specify two tabs per embed each (Bills: This Month
calendar + Due This Week table; Schedule: Weekly Rhythm board grouped by Day + This Week calendar;
School Term Dates: full table + Upcoming filter) instead of one view each — matching the confirmed
multi-tab technique and the second client's live reference. Noted that Sections 6–7's 4-column/
3-column grids are fully achievable as true nested embeds given the confirmed technique, not a
documented limitation — one real onboarding flattened them for time, which was a shortcut, not
following a constraint.

---

## 2026-07-20 (session 12)

### 1. Needs Family Input generalised from 5 databases to all 13 client-facing databases

**Problem:** the "Needs You" mechanism — a `Status = Needs Family Input` + `Question for Family`
pair that lets a workflow flag a row for the family instead of guessing — only existed on
Household Tracker, Documents, Insurance Policies, Schedule, and Medical Records. The Family
Briefing digest and the Notion dashboard's ❓ Needs You section only ever looked at those five, even
though nothing about the mechanism is Tracker-specific — any database can hit an ambiguity a
workflow needs to surface.

**Changes:**
- `setup/notion-database-build.md` — added `Needs Family Input` (Status) + `Question for Family`
  (Text) + a "Needs Input" view to the eight databases missing them: Household Members, Vendors,
  Stores, Payments, School Calendar Events, Household Essentials, Vehicle Schedule, Gift Tracker.
  Documented the invariant explicitly: every client-facing database (all fourteen except Renewal
  Procedures, which is operator-only) must carry both fields. Dashboard Section 2's ❓ Needs You
  callout rewritten to stack one filtered view per database (13 total, collapsed by default)
  instead of a single Household Tracker embed.
- `skills/morning-scan/morning-scan.template.md` Step 10 — NEEDS YOU digest section rewritten to
  enumerate all 13 databases by name instead of the previous hardcoded 5.
- `skills/coherence-check/SKILL.md` — added CHECK 10, which audits that every client-facing
  database has the status option, the view, the dashboard slot, and the digest line — so this
  can't silently regress to "5 databases" again the way it apparently already had.

### 2. New shared utility: Calendar Reconciliation

**Problem:** no mechanism existed to detect when a family cancels a recurring subscription by
deleting its calendar event directly, rather than telling the assistant — the Vendor row would
stay `Active` indefinitely.

**Changes:** new `context/calendar-reconciliation.md`. Morning Scan gained Step 8A: for every
recurring Household Tracker row still `Pending` with a `Calendar Event ID`, confirm the event still
exists; if not, flag `Needs Family Input` rather than assuming cancellation. Dispatch's "Answer a
Needs You question" command gained explicit handling for the resulting question — confirmed
cancellation flips both the Tracker row and the linked Vendor row's Status to `Cancelled`; "deleted
by mistake" restores the calendar event. Wired into every place a shared context file needs
registering: `CLAUDE.md` session-start reads, the two project-knowledge upload-list duplicates
(`skills/onboard-client/SKILL.md`, `setup/operator-project-instructions.md`), and `setup/agents.md`'s
Utility Functions section. Scoped deliberately to Household Tracker only — Schedule already has its
own cancellation path via `triage-logic.md` Step T5.

### 3. Fixed a live PII exposure risk: `clients/` was never gitignored

**Problem:** `clients/[Dashboard Name] — [Month] [Year]/` holds real client PII (parent names,
email forwarding address, Notion collection URLs) but `.gitignore` only ever excluded bare
`variables.md`, not the `dispatch-instructions.md` / `morning-scan-instructions.md` files generated
alongside it, nor the `clients/` directory itself. One `git add -A` from committing client PII to
the shared repo. A fix for this had already been written and tested in an abandoned worktree
(`claude/laughing-chebyshev-3dde1a`, commit 82ca5f0) but never merged.

**Changes:** `.gitignore` — added `/clients/`, removed the stale non-matching `client-config/`
entry that predated the actual folder name.

### 4. Reconciled three worktrees' worth of stale-architecture cleanup into main

**Problem:** three abandoned worktrees (`claude/confident-poincare-5b666e`,
`claude/trusting-bartik-621d65`, `claude/exciting-lewin-1fc071`) each independently found and fixed
pieces of the same underlying issue — `README.md`, `setup/operator-runbook.md`, `setup/agents.md`,
`context/triage-logic.md`, `variables.template.md`, and `skills/onboard-client/SKILL.md` still
described the retired per-client Google-Drive-folder-plus-git-clone onboarding model instead of the
current shared-repo-plus-`clients/`-folder model, and `setup/agents.md` still claimed Document
Vault "not yet active" though it's been live since session 11. None of the three were complete or
mutually consistent on their own (two independently deleted `setup/onboarding-guide.md` and rewrote
overlapping sections of `README.md`/`operator-runbook.md` differently; none accounted for the
digest-outbox work that had landed on `operator-runbook.md` in the meantime).

**Changes — synthesised from all three, reconciled against current main, nothing merged
mechanically:**
- `setup/operator-runbook.md` — full rewrite. Steps 1–2 (create Drive folder, `git clone`) removed;
  replaced with `git pull` + `/onboard-client` Round 1. Every step fully renumbered 1–19 (previously
  had three colliding step numbers — two different "Step 4"s, "Step 11"s, and "Step 13"s). Added
  Step 13 (`/onboard-client` Round 2 + file generation, placed after the Notion build and
  calendar/email steps it depends on). Step 15 (Claude project setup) rewritten around pasting
  `dispatch-instructions.md` into Project Instructions and uploading the nine knowledge files,
  instead of pointing a Desktop project at a Google Drive folder that no longer exists. Fixed the
  post-onboarding checklist's "All three test runs passed" (the body has always had four numbered
  tests). All digest-outbox content added since this file was last touched (Step 11's five config
  values, `DRIVE_DIGEST_OUTBOX_FOLDER`, Test 3) preserved verbatim, just renumbered in place.
- `README.md` — "What it does" table, file structure, "Deploying a new client", "Pushing an
  update", and "Tech stack" rewritten to match the current architecture (14 databases, Document
  Vault live, shared repo + `clients/` folders, Apps Script Drive filing and digest sending, no
  per-client Drive clone).
- `setup/agents.md` — Dispatch's Document row corrected from "File locally with timestamp → flag:
  Document Vault not yet active" (stale since session 11) to the real routing. Payment-confirmation
  row corrected to reflect that it writes a Payments row, not nonexistent Household Tracker fields.
  Morning Scan's task list brought in line with the current template (managed Gmail connector,
  Apps-Script-filed attachments read via OCR companion Doc, Document-type routing).
- `setup/onboarding-guide.md` — deleted. A second, independently-drifted operator setup doc
  (documented only 10 databases, a since-abandoned per-client Gmail-account model, flat-text
  Household Members fields) fully superseded by `operator-runbook.md`, with no unique content.
- `variables.template.md`, `context/triage-logic.md`, `skills/onboard-client/SKILL.md`,
  `skills/morning-scan/morning-scan.template.md` — retired `CLIENT_WORKSPACE_FOLDER`, a leftover
  variable from the same per-client-Drive-folder model ("full path to this folder on this
  machine"). Removed from `variables.template.md` entirely; `triage-logic.md`'s two Phase-2 filing
  placeholders repointed at `DRIVE_INVOICES_FOLDER` (the real landing zone every other attachment
  already uses); `onboard-client/SKILL.md`'s overwrite-guard repointed at the real
  `clients/[Dashboard Name] — [Month] [Year]/` path. Morning Scan's Step 8 (statement
  reconciliation) had a genuine bug here, not just a stale variable name: it described saving a
  statement PDF to a local filesystem path that hasn't existed since the session-11 Apps Script
  migration — a statement PDF is an email attachment like any other, already sitting in
  `DRIVE_INVOICES_FOLDER` by the time Step 8 runs. Fixed to fetch its existing Drive URL instead of
  re-saving it, matching Step 6's pattern.
- Naming regression fix: "Vendor Table" (a spelling standardised to "Vendors" back in an earlier
  session per this changelog, since re-drifted) corrected again in `setup/agents.md`,
  `skills/onboard-client/SKILL.md`, and `prompts/intake/excel-intake.md`.

**Decision carried over from `trusting-bartik-621d65`, not re-litigated:** `tools/gmail-attachment-reader/`
and `start-workspace-mcp.sh` stay on disk deliberately as a fallback, never referenced when
onboarding a new client. Re-evaluate physical deletion once 4 clients are fully onboarded on the
managed-connector architecture with none having used the retired servers — 1 onboarded
(`clients/Pohsers — May 2026/`) as of this entry.

### 5. Deleted `household.md` — orphaned, contradicted its own documented architecture

**Problem:** `CLAUDE.md` has said "There is no household.md file to load" since session 11, and
`skills/coherence-check/SKILL.md` already treats any household.md sighting as drift to flag — but
the file itself was never actually removed from the repo root. Content audit (grepped the full repo
for references) confirmed every field it carried is either duplicated by
`setup/notion-database-build.md`'s schemas or superseded by `context/self-resolution.md` /
`context/triage-logic.md` Step T5's live-query logic. One field — Helper departure alerts
(`Departure Lead Time` minutes before an activity's `Start Time`) — is not implemented anywhere;
flagged as an open gap (needs a real trigger point, e.g. a Morning Scan step) rather than silently
dropped.

**Changes:** `household.md` deleted.

---

## 2026-07-14 (session 11)

### 1. Google integration migrated off self-hosted servers to managed connectors + client Apps Script

**Problem:** Gmail, Calendar, and Drive access ran through two self-hosted MCP servers
(`google-workspace`, `gmail-attachment-reader`), both authenticating with a `GOOGLE_REFRESH_TOKEN`
minted from an operator-created GCP OAuth project. In Testing mode that token expired every 7
days; even published, it could be silently revoked with no proactive detection — one dead token
took down Gmail, Drive, and Calendar intake simultaneously, for every client sharing that
architecture. This also meant every client onboarding required the operator to create a GCP
project, enable APIs, and mint per-client credentials — a real barrier to a client running the
assistant independently.

**Root cause:** Claude Desktop's managed Gmail connector has no tool to retrieve attachment
*content* — it returns `attachment_id`s but nothing to exchange them for bytes (confirmed against
the live connector schema; its `create_draft` tool even references a `GetMessageAttachment` RPC
the connector doesn't expose). That one gap was the entire justification for running a self-hosted
server, but the servers ended up carrying far more surface area (Drive filing, PDF parsing, Gmail
body reads) than that one gap required.

**Resolution:** a small Google Apps Script (`tools/gmail-to-drive/Code.gs`) now runs *inside the
client's own Google account* — no GCP project, no OAuth app, no refresh token — on a 30-minute
trigger. It files each email attachment to `DRIVE_INVOICES_FOLDER`, tagging the filename with the
source Gmail message ID (`search_files` has no queryable description field, so correlation had to
be filename-based, not the description-field approach originally drafted). Everything downstream —
reading email bodies, parsing filed PDFs/images, filing WhatsApp/Dispatch shares, calendar events —
now runs on Claude Desktop's managed connectors, authenticated directly by the client on their own
account. This is a genuine two-phase pipeline: the Apps Script (Phase 1) always runs ahead of the
assistant's scan (Phase 2) on the schedule, so there's no race — a not-yet-filed attachment is
simply deferred to the next cycle, logged, and never surfaced to the client as an error.

Document routing was rewritten alongside this: previously `email-workflow.md` had no `Document`
classification at all (only `morning-scan.template.md` did), so a manually-triggered "check my
email" would mishandle an emailed passport/work-permit scan as a bill. Both files now classify
`Document` type consistently and hand off to `context/document-vault-workflow.md`, which copies
the file from the invoices landing zone into `DRIVE_DOCUMENTS_FOLDER` and creates a Documents-DB
row instead of a Household Tracker row. (Known gap: the managed Drive connector's confirmed tool
set has no delete/move operation, so the landing-zone original remains alongside the copy until a
delete tool is confirmed — noted inline in the workflow.)

**Changes:**
- `tools/gmail-to-drive/Code.gs`, `tools/gmail-to-drive/README.md` — new. The Phase-1 script and
  its install guide.
- `tools/gmail-attachment-reader/` — retired (removed; see note below on physical deletion).
- `start-workspace-mcp.sh` — retired (removed).
- `.claude/settings.json` — `google-workspace` and `gmail-attachment-reader` server entries
  removed; only `notion` remains. `_notes` rewritten to describe the managed-connector + Apps
  Script architecture.
- `.claude/settings.local.json` — stale `mcp__gmail-attachment-reader__get_gmail_attachment`
  permission entry removed.
- `context/email-workflow.md` — Step 1 attachment handling rewritten around Drive-file correlation
  by message ID + managed `read_file_content`; added `Document` type to Step 2's classification
  table (previously only in `morning-scan.template.md`); Step 5a rewritten from
  fetch-and-upload to link-the-already-filed-file; `user_google_email` params removed throughout;
  `DRIVE_DOCUMENTS_FOLDER` and `GMAIL_TO_DRIVE_LABEL` added to the Variables table.
- `context/whatsapp-workflow.md` — Step 6a's Drive upload moved from `create_drive_file` (with a
  download-URL dependency that silently failed for native WhatsApp attachments) to the managed
  `create_file` using the binary Claude already has — this also incidentally fixes that old
  no-download-URL gap.
- `context/document-vault-workflow.md` — Step 6 rewritten with two paths: direct managed upload
  for chat-shared documents, and copy-from-landing-zone for email-delivered ones (the routing
  mechanism above).
- `skills/morning-scan/morning-scan.template.md` — Step 1 and Step 6 rewritten to match
  email-workflow.md's model; explicitly documents this scan as Phase 2 of the pipeline; error
  handling and operator-log examples updated from attachment-fetch errors to the
  attachment-pending/deferred model.
- `skills/coherence-check/SKILL.md` — CHECK 8's worked example was itself wrong (it asserted
  `create_drive_file` was a fictitious tool name; it was in fact real, just on a different server
  than assumed) — replaced with a parameter-mismatch example and an instruction to verify against
  the live tool list, not memory. Added a new assertion flagging any reference to the retired
  servers, `get_gmail_attachment_content`, `create_drive_file`, `user_google_email`, or
  `GOOGLE_REFRESH_TOKEN`/`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`.
- `skills/onboard-client/SKILL.md` — added a `GMAIL_TO_DRIVE_LABEL` interview question; the
  confirmation checklist now includes installing the Apps Script and connecting Gmail/Drive as
  managed connectors (previously only mentioned Notion + Calendar).
- `setup/operator-runbook.md` — Step 3's GCP/OAuth credential creation for Google removed entirely
  (kept only Notion); new Step 10a inserted for the Apps Script install; both Step 13s
  (package verification, MCP connection) rewritten — Google has no package to verify, and Drive
  is now an explicit fourth connector alongside Notion/Calendar/Gmail; post-onboarding checklist
  updated to match.
- `setup/mcp-packages.md` — removed the long-unresolved `UNVERIFIED-google-calendar-mcp-package` /
  `UNVERIFIED-gmail-mcp-package` placeholders; documented the managed-connector path and the Apps
  Script's non-MCP nature.
- `variables.template.md` — added `GMAIL_TO_DRIVE_LABEL`; annotated `DRIVE_INVOICES_FOLDER` /
  `DRIVE_DOCUMENTS_FOLDER` with their new landing-zone-vs-destination roles.

**Note on physical file deletion:** `tools/gmail-attachment-reader/` and `start-workspace-mcp.sh`
were removed from tracking in this change; if you're reading this in a checkout where they still
exist on disk, that deletion was pending explicit operator confirmation at the time this entry was
written (an auto-mode safety check blocks deleting pre-existing files without an explicit
in-the-moment go-ahead, separate from the plan approval that named this step) — delete them
manually once confirmed, or re-run the deletion.

### 2. Live verification of the managed-connector migration — found and fixed a real gap in image handling

**Problem:** entry 1 above was designed from tool *schemas*, not tested against the live
connectors. Before trusting it, the design was verified directly: uploaded synthetic PDF/image
test files to the actual connected Drive account (`parentwithin.reach@gmail.com`), read them back,
created and deleted a real Calendar event, and read real Gmail threads.

**Confirmed working, no changes needed:**
- PDF text extraction via `read_file_content` — exact text recovered, twice.
- `copy_file` (the document-routing mechanism in `document-vault-workflow.md`) — exact content
  preserved.
- `create_event` / `get_event` / `delete_event` — created, read back identical, deleted cleanly.
- `search_threads` / `get_thread` — correct results; one edge case noted (a single very
  heavily-formatted marketing email's `FULL_CONTENT` exceeded the harness's returnable size —
  unlikely to affect typical bill emails, not otherwise acted on).

**Confirmed broken — the real finding:** neither `read_file_content` nor `download_file_content`
gives Claude visual/multimodal access to an image file. `read_file_content` returned empty content
even for a byte-perfect small test image; `download_file_content` returns raw base64 as a JSON text
field, not a viewable image block. This directly contradicted the assumption in entry 1 that image
attachments could simply be "read visually" via the managed Drive connector the same way the
retired custom server did.

**Also found, not fully resolved:** `create_file`'s `base64Content` parameter produced
inconsistent, non-deterministic truncation on payloads as small as ~4KB in testing (three
different truncation ratios across three attempts at similar sizes) — but this testing required
manually relaying large base64 strings through Bash into each tool call, so the tool itself cannot
be cleanly separated from that transcription process as the cause. This risk is scoped narrowly:
it only affects the *archival Drive copy* step in `whatsapp-workflow.md`/`document-vault-workflow.md`'s
chat-share paths, not whether Claude can read/classify a chat-shared image (native multimodal
reading in the live conversation is unaffected and was never in question). Resolved with a
self-check rather than further testing (see below).

**Changes:**
- `tools/gmail-to-drive/Code.gs` — added `ocrImageAttachment_`, using the Drive API Advanced
  Service's `ocr: true, convert: true` upload parameters to produce a companion Google Doc with
  recognized text for every image attachment, filed alongside the original. This is the fix for
  the image-reading gap: OCR happens server-side inside the client's own Apps Script execution,
  before the assistant ever needs to touch the image, sidestepping both the visual-read gap and
  the `create_file` write-reliability question (Apps Script's own Drive write is unrelated to that
  MCP tool). Main loop updated to call it for `image/*` attachments; failure here is non-blocking
  (falls back to email body, same as any unreadable attachment).
- `tools/gmail-to-drive/README.md`, `setup/operator-runbook.md` (Step 10a) — added the Drive API
  Advanced Service enable step (one click in the Apps Script editor, no GCP console, no
  credential) and an image-attachment test to the onboarding verification.
- `context/email-workflow.md`, `skills/morning-scan/morning-scan.template.md` — image-attachment
  handling rewritten: look for the `... (OCR)` companion Doc and read that via `read_file_content`
  instead of attempting to read the image directly; explicit fallback to email body if the OCR
  companion is missing.
- `context/whatsapp-workflow.md`, `context/document-vault-workflow.md` (chat-share branch only) —
  added a post-upload size check: compare `create_file`'s returned `fileSize` against the known
  original size; log a non-blocking warning on mismatch rather than silently trusting the upload.
  Does not delay or block logging the bill/document, since Claude already read the content directly
  from the conversation before any Drive upload — only the archival copy is in question.

---

## 2026-06-30 (session 10)

### 1. Self-resolution — assistant must sweep all databases before asking questions

**Problem:** The assistant was correctly parsing attachment content but asking the client questions that existing Notion data could have answered — vendor identity, currency, amount, who paid, pickup person — because the only database being checked before surfacing a question was the Vendors database.

**Root cause:** No systematic sweep existed. Each workflow checked one database (Vendors) and immediately halted on ambiguity.

**Changes:**
- `context/self-resolution.md` — new file. Defines a mandatory pre-question sweep across all 8 relevant databases in priority order (Vendors → Household Tracker → Payments → Household Members → Schedule → Documents → Insurance Policies → Household Essentials). If the sweep resolves the ambiguity, proceed silently. Only ask if the full sweep fails.
- `CLAUDE.md` — Step 8 added: read `context/self-resolution.md` on every session start.
- `context/vendor-lookup.md` — Step V1.5 added: run self-resolution sweep before surfacing any partial-match or no-match question.
- `context/triage-logic.md` — Step T3 updated: run self-resolution sweep before asking "is this a bill, schedule, or document?" on ambiguous WhatsApp input.
- `context/whatsapp-workflow.md` — "Needs Family Input" section updated: full sweep required before this status can be triggered.
- `setup/operator-project-instructions.md` — `context/self-resolution.md` added to knowledge files upload list.
- `skills/onboard-client/SKILL.md` — `context/self-resolution.md` added to step 7 knowledge files list.
- `skills/dispatch/dispatch.template.md` — `context/self-resolution.md` and `context/document-vault-workflow.md` added to knowledge files comment header.
- `skills/coherence-check/SKILL.md` — `context/document-vault-workflow.md` and `context/self-resolution.md` added to files-to-read list.

---

### 2. Schedule DB integration — new activities now create a Schedule row and write Calendar Event ID

**Problem:** When a new Schedule type item arrived (WhatsApp or email), the workflow created a Google Calendar recurring series but never checked or updated the Schedule database. New activities were not being added to Schedule DB. The Calendar Event ID field on Schedule rows was never populated.

**Root cause:** The Schedule workflow only created a calendar series and confirmed to the client. It had no awareness of the Schedule database.

**Changes:**
- `context/whatsapp-workflow.md` — Step 7 Schedule flow rewritten. Now: (1) query SCHEDULE_DATABASE_URL first — if match found, use existing row; if no match, confirm with client then create new row. (2) After creating calendar series, write returned event ID to `Calendar Event ID` and today's date to `Last Synced` on the Schedule row. Payment/admin types write event ID and Last Synced to Household Tracker row. Two paths explicitly separated.
- `context/email-workflow.md` — same fix applied. 5am scan path flags Schedule items for client confirmation before creating series.

---

### 3. Last Synced — now written on every successful Notion row update

**Problem:** `Last Synced` field exists across 7+ databases in the schema but no workflow ever wrote to it.

**Changes:**
- `context/whatsapp-workflow.md` — `Last Synced` added to Household Tracker row schema table. Step 7 writes today's date to `Last Synced` on every successful log or update.
- `context/email-workflow.md` — same additions.
- `skills/morning-scan/morning-scan.template.md` — Step 7 updated: writes `Last Synced` alongside `Calendar Event ID` on Tracker row.

---

### 4. Image attachment handling — morning scan was skipping all images

**Problem:** Morning Scan Step 1 explicitly skipped all `image/*` attachments, falling back to the email body. Invoices arriving as screenshots (blank email body, invoice only in image) were being missed entirely — no data extracted, nothing logged.

**Root cause:** Written with a false assumption that `get_gmail_attachment` cannot handle images. Claude is multimodal and can read image attachments visually.

**Changes:**
- `skills/morning-scan/morning-scan.template.md` — Step 1 rewritten: `get_gmail_attachment` is now called for all attachment types including images. Images are read visually as primary source. The blanket image skip is removed.
- `skills/morning-scan/morning-scan.template.md` — Step 4 note updated: removed "images are skipped" language; replaced with instruction to treat visual image content as primary source.
- `skills/morning-scan/morning-scan.template.md` — Step 6 rewritten: "save the email as a PDF" replaced with a correct three-priority filing order: (1) file actual attachment to Drive, (2) HTML email export as fallback, (3) blank Source File with Notes summary if Drive unavailable.
- `context/email-workflow.md` — Step 1 updated: now explicitly covers image attachments alongside PDFs, with instruction to read visually.
- `context/email-workflow.md` — Step 5a updated: "no attachment" fallback now generates and uploads an HTML email export instead of leaving Source File blank.
- `skills/email-intake/SKILL.md` — description updated to reflect image attachment support and HTML export filing.

---

## 2026-06-28 (session 9)

### Fix payment confirmation — was writing to wrong database

**Problem:** The payment confirmation section in both intake workflows told the assistant to update the Household Tracker row with `Payment Method` and `Card Used`. Those fields don't exist in Household Tracker — they live in the Payments database. The workflow even stated this explicitly one paragraph earlier, then contradicted itself. The result: every payment confirmation would either silently fail to record method/card, or write to non-existent fields.

**Root cause:** The Payments database was added after the payment confirmation flow was originally written. The flow was never updated to use it.

**Changes:**
- `context/whatsapp-workflow.md` — Payment Confirmation rewritten. Now: (1) updates Household Tracker row Status → Paid, then (2) creates a new Payments row with Payment ID (title), Bill (relation to HT row), Date Paid, Amount Paid, Payment Method, Card Used, Paid By (relation to Household Members), Source = "WA screenshot". Sender attribution note updated.
- `context/email-workflow.md` — same fix applied. Source value set to "Email confirmation". Date Paid extracted from confirmation email if present.

---

## 2026-06-28 (sessions 7–8)

### 1. Data/logic separation — household data moved from markdown to Notion

**Problem:** `household.md` was a per-client data file containing hardcoded member names, pickup assignments, and activities. This meant every new client needed a custom-generated `household.md`, and the live data in Notion and the file could drift out of sync. The same data was being maintained in two places.

**Root cause:** The original design predated the Notion databases. When Household Members and Schedule were built in Notion, household.md was never updated to reflect that the data had moved.

**Changes:**
- `household.md` — full rewrite. All hardcoded Lim family data removed. Now a universal query guide (same for all clients, checked into the repo): teaches the assistant how to query the Household Members and Schedule databases, which fields to use, and how to route pickup and notifications. Never generated per client.
- `CLAUDE.md` — Step 2 updated: household.md is described as "a universal query guide checked into the repo. If it does not exist, something is wrong with the installation — flag it and stop." Removed fallback to `household.template.md`.
- `setup/operator-project-instructions.md` — Artifact 2 (per-client `household.md` generation) removed. Artifact count corrected from 4 to 3. Upload list updated: `household.template.md` noted as no longer used.
- `setup/onboarding-guide.md` — Step 4 rewritten: operators now populate Household Members and Schedule in Notion directly rather than copying and filling a template file.

---

### 2. Naming consistency — "Vendors" and "Household Members" standardised across all files

**Problem:** The Vendors database was referred to as "Vendor DB", "vendor table", "Vendor Table", and "Vendors" inconsistently across 8+ files. Household Members was similarly inconsistent. This caused query mismatches and confusion when cross-referencing files.

**Changes (replace_all across every active file):**
- `context/vendor-lookup.md` — "vendor table" → "Vendors database"
- `context/whatsapp-workflow.md` — "Vendor DB" → "Vendors" (2 instances)
- `context/email-workflow.md` — "Vendor DB" → "Vendors database" (2 instances)
- `setup/operator-runbook.md` — "Vendor DB" / "Vendor Table" → "Vendors" throughout
- `setup/client-brief.md` — "vendor table" → "Vendors database"
- `setup/notion-database-build.md` — "Vendor DB" → "Vendors" throughout
- `household.md` — `Emergency Contact` field type corrected from Text to Relation → Household Members (matching live Notion schema)
- `setup/changelog.md` — intentionally not changed (historical record; old names document past state)

---

### 3. Add Google Drive filing steps to intake workflows

**Changes:**
- `context/whatsapp-workflow.md` — Step 6a added: before creating a Notion row, file the original attachment to DRIVE_INVOICES_FOLDER with naming convention `YYYY-MM-DD [Vendor Name] [Type][ Amount].[ext]`. Google Drive URL saved and written to Notion row in Step 6b.
- `context/email-workflow.md` — Step 5a added: same filing logic for email attachments. Step 5b (Notion row) updated to include `Source File` field pointing to the Drive URL.

---

### 4. Add guard for missing RENEWAL_PROCEDURES_DATABASE

**Changes:**
- `context/member-expiry.md` — Step E2 now checks if `RENEWAL_PROCEDURES_DATABASE` is blank before querying. If blank: skips lookup, uses a fallback description, does not halt.
- `variables.md` — `RENEWAL_PROCEDURES_DATABASE` and `RENEWAL_PROCEDURES_DATABASE_URL` declared as empty variables (previously existed only as a comment — the guard check couldn't evaluate a comment).
- `variables.template.md` — same: variable declared explicitly with explanation.

---

### 5. Four additional Notion databases discovered and documented

**Problem:** The Lim demo workspace contained 14 databases but the runbook, variables, and build guide only covered 10. Stores, Household Essentials, Vehicle Schedule, and Gift Tracker existed in Notion but were undocumented.

**Changes:**
- `setup/notion-databases.md` — **new file**. Single source of truth for all 14 database schemas, build order, and dependency map. Replaces the inline schemas previously scattered across `operator-runbook.md` and `notion-database-build.md`. Schemas for all 4 new databases fetched from live Notion MCP. Build order accounts for all Relation field dependencies.
- `variables.md` — all 4 new databases added with exact collection URLs from Notion.
- `variables.template.md` — all 4 new databases added with blank `_URL` slots.

---

### 6. Onboarding flow corrections

**Problem:** Several steps in the runbook and onboarding agent described the wrong approach for Notion connection, the Gmail forwarding address, and the interview questions.

**Changes — `setup/operator-runbook.md`:**
- **Step 3 (credentials) — Notion:** removed manual API key / notion.so/my-integrations approach. Now instructs connecting Notion MCP via Claude Desktop → Settings → Connectors (OAuth). No API key required; the connector handles authentication.
- **Step 4 (forwarding inbox):** rewritten. The forwarding inbox is the client's existing personal Gmail account — not a new `.withinreach@gmail.com` address. Must be confirmed with the client before the call and added to `EMAIL_FORWARDING_ADDRESS` in variables.md pre-call.
- **Step 5 (database build):** updated to say the onboarding assistant builds all 14 databases via Notion MCP. References `setup/notion-databases.md` for schemas. Count updated from 10 to 14.
- **Step 6 (Excel intake), item 7:** "Copy activities reference into household.md" → "Add activities to the Schedule database in Notion."
- **Step 7 (household.md):** entire "Complete household.md" section replaced with "Populate Household Members and Schedule in Notion." Instructions now match the Notion database fields directly.
- **Post-onboarding checklist:** "household.md fully completed including all activities" removed. Replaced with: Household Members populated, Schedule populated, all 14 databases built.

**Changes — `setup/operator-project-instructions.md`:**
- **Round 1:** reduced from 9 questions to exactly 7: Family surname, Notion Dashboard name, number of parents, number of children, number of grandparents, number of great-grandparents, number of helpers/household staff. Individual member names, activities, reminder defaults, and calendar names removed. Note added: calendar sub-calendar names are standard and set up by operator before the call.
- **Round 2:** email forwarding address question removed (collected pre-call, not during the interview). Points tracking opt-in question removed.

---

### 7. gmail-attachment-reader setup documentation

**Changes — `tools/gmail-attachment-reader/README.md`:**
- **Step 0 added:** confirm Node.js 18+ is installed before running any setup commands.
- **Step 2b added:** add the client's Gmail address as a GCP test user (APIs & Services → OAuth consent screen → Test users) before running `auth-setup.mjs`. Without this step the OAuth flow fails with "access blocked" for apps in Testing mode.
- Auth step reworded: "sign in as the client's Gmail account" (not "household forwarding inbox" — the inbox is the client's personal email, not a separate account).

---

## 2026-06-26 (session 6)

### Household Members relation fields built by onboarding agent, not manually

**Problem:** The six Household Members relation fields that can only be added after all 10 databases exist were documented with a note for the operator to "go back and add them." The client or operator shouldn't have to remember to do this.

**Changes:**
- `setup/notion-database-build.md` — replaced the note with an explicit "Step 11 — Complete Household Members relation fields" section, with a field table and a clear statement that this is run by the onboarding agent.
- `skills/onboard-client/SKILL.md` — added Step 6 (between file generation and confirmation): agent adds the six relation fields to Household Members via Notion MCP once all IDs are confirmed. Step skipped with a flag if IDs are missing. Confirmation message updated to reflect this step.

---

## 2026-06-25 (session 5)

### Add dual relation fields to Household Members

**Problem:** Several Household Members fields were either text (no live link to source data) or absent entirely. Where the target data lives in another database, these should be two-way relations so both sides stay connected.

**Changes:**
- `setup/notion-database-build.md` + `setup/operator-runbook.md` — Household Members schema updated. Six fields converted from text or added as explicit dual relations:

| Field | Type | Links to | Notes |
|---|---|---|---|
| Emergency Contact | Relation (dual) | Household Members (self) | Emergency contact is another member in the same DB |
| Doctor / Clinic | Relation (dual) | Vendor DB | Preferred clinic/doctor for this member |
| School / Employer | Relation (dual) | Vendor DB | School (for children) or employer (for helpers/adults) |
| Insurance Policies | Relation (dual) | Insurance Policies | Other side: "Insured" on Insurance Policies |
| Vendors | Relation (dual) | Vendor DB | Other side: "Members Linked" on Vendor DB |
| Allergies | Relation (dual) | Medical Records | Links to allergy-related medical record entries |

- Back-relations list on Household Members trimmed to only those that auto-create from other DBs and are not covered by the above forward relations.

---

## 2026-06-25 (session 5)

### Add dual relation fields to Household Members

**Changes:**
- `setup/notion-database-build.md` + `setup/operator-runbook.md` — Household Members updated to replace bare text fields with proper relation fields:

  | Field | Was | Now |
  |---|---|---|
  | Emergency Contact | Text | Relation → Household Members (self), one-way |
  | Doctor / Clinic | (missing) | Relation → Vendor DB, dual |
  | School / Employer | (missing) | Relation → Vendor DB, dual |
  | Insurance Policies | (missing) | Relation → Insurance Policies, dual |
  | Vendors | Back-relation note only | Relation → Vendor DB, dual |
  | Allergies | Text | Relation → Medical Records, dual |

- `setup/notion-database-build.md` — Vendor DB back-relations updated to include "Doctor/Clinic Members" and "School/Employer Members" (auto-created when Household Members relations are built).
- `setup/notion-database-build.md` + `setup/operator-runbook.md` — Medical Records description updated: no longer states "Links to Household Members" (Member relation was removed in session 4). Added back-relations note: "Allergies (← Household Members)".

---

## 2026-06-25 (session 4)

### Schema corrections — Household Members and Medical Records

**Changes:**
- `setup/notion-database-build.md` + `setup/operator-runbook.md`:
  - **Household Members** — added `Allergies` (Text) and `Dietary Preferences` (Text) fields. Moved allergies out of the `Medical Notes` catch-all so it can be surfaced cleanly by the agent. `Medical Notes` description updated to: conditions, regular medications.
  - **Medical Records** — removed `Member` (Relation → Household Members). This field was previously named `Patient` and renamed to `Member` in session 3 to match the live DB. Removed entirely here — redundant because the household member is already implied by the record title and accessible via the back-relation on Household Members. Removed from both the build guide and runbook.

---

## 2026-06-25 (session 3)

### 1. Add database views to build instructions

**Problem:** `notion-database-build.md` documented schemas only. There were no instructions for creating the filtered view tabs inside each database — the tabs a client sees when they open a database directly (e.g. "Pending", "Expiring Soon", "By Child"). Without these, a new client's databases are built with a single default table view and no useful filters.

**Changes:**
- `setup/notion-database-build.md` — Added a "Views to create" table after each database schema. Covers all 10 databases. Each table specifies: view name, type (Table or Calendar), filter, sort, and group. Views are derived from the live Lim demo workspace schemas, the morning scan workflow, and the dashboard inline view filters already documented.

  Views added per database:
  - **Household Members:** All Members, By Role, Children, Helpers, Parents
  - **Vendor DB:** All Vendors, Active, By Category, Schools, Medical, Insurance, Helper Agencies
  - **Documents:** All Documents, Valid, Expiring Soon, Expired, Needs Input, By Holder
  - **Renewal Procedures:** All Procedures
  - **Household Tracker:** All Items, Pending, Due This Week, Needs Input, Paid, Calendar, Recurring
  - **Insurance Policies:** All Policies, Active, Renewing Soon, By Coverage Type, By Insured, Needs Input, Lapsed/Cancelled
  - **Schedule:** All Activities, Active, By Child, By Day, Calendar, Needs Input
  - **Medical Records:** All Records, Follow-ups Pending, Insurance Pending, Needs Input, By Member
  - **Payments:** All Payments, This Month, By Card, By Method
  - **School Calendar Events:** All Events, Upcoming, Terms & Holidays, Exams & Key Dates, By School

- `setup/operator-runbook.md` — Added instruction at end of Step 5 directing operator to create views from the build guide after all schemas are built.

---

### 2. Reconcile schemas in build guide and runbook against live databases

**Problem:** `notion-database-build.md` and the inline schemas in `operator-runbook.md` Step 5 had accumulated drift from the live Lim demo workspace. Schemas were verified against all 9 live databases via Notion MCP on 2026-06-25.

**Key discrepancies fixed:**

| Database | Issue | Fix |
|---|---|---|
| Household Tracker | Title field named "Source" | Renamed to "Bill" (matches live DB) |
| Household Tracker | Type missing "Receipt"; had "Schedule Change" (not in live DB) | Corrected |
| Household Tracker | Status missing "Needs Family Input"; Recurrence missing Weekly, Fortnightly, Quarterly | Added |
| Household Tracker | Missing Question for Family, Calendar Event ID, Last Synced | Added |
| Vendor DB | Category missing "Helper Agency"; Recurrence missing Weekly, Fortnightly | Added |
| Vendor DB | Missing Address, Website, Expected Document Type, CCAs, Form Teacher, Subject Teachers, Principal | Added |
| Household Members | Had "Doctor/Clinic", "Insurance Policy", "School/Employer" (text) — not in live DB | Removed |
| Household Members | Missing Color, Notify, Off Days, Pickup Days, Departure Lead Time, Calendar Event IDs, Last Synced | Added |
| Documents | Document Type missing Employment Pass, S Pass, Dependent Pass, LTVP, FIN, Insurance Policy, Tenancy Agreement, Enrolment Letter, Service Contract | Added |
| Documents | Status missing "Needs Family Input" | Added |
| Documents | Missing Google Drive Link, Question for Family, Calendar Event IDs, Last Synced | Added |
| Medical Records | Relation field named "Patient" | Renamed to "Member" (matches live DB) |

**Files changed:**
- `setup/notion-database-build.md` — schemas rewritten throughout to match live databases. Back-relations noted explicitly so operators know which fields auto-create vs must be built.
- `setup/operator-runbook.md` — Step 5 inline schemas updated to match. Household Tracker, Vendor Table, Household Members, Documents, Medical Records all corrected.

---

## 2026-06-25 (session 2)

### 1. Fix recurrence: create recurring calendar events instead of single events

**Problem:** Recurrence was extracted from emails and WhatsApp messages and stored in Notion, but the calendar step created only a single one-off event on the due date. A monthly fee would get one calendar event; a weekly class would get one calendar event. The recurrence data was captured and then ignored.

**Changes:**
- `context/email-workflow.md` — Step 6 updated. If Recurrence is set, creates a Google Calendar recurring event using an RRULE instead of a one-off event. Recurs indefinitely unless an end date is explicitly stated in the source. RRULE mapping: Weekly → `FREQ=WEEKLY`, Fortnightly → `FREQ=WEEKLY;INTERVAL=2`, Monthly → `FREQ=MONTHLY`, Quarterly → `FREQ=MONTHLY;INTERVAL=3`, Annual → `FREQ=YEARLY`.
- `context/whatsapp-workflow.md` — same fix applied to Step 7.

---

### 2. Write Calendar Event ID back to Notion

**Problem:** No link existed between a Notion row and its Google Calendar event. Cancelling or editing a recurring series required hunting for it manually in Calendar.

**Changes:**
- `context/email-workflow.md` — Step 5 table now includes `Calendar Event ID` (left blank on log, filled in Step 6). Step 6 writes the returned event ID back to the Notion row after creation.
- `context/whatsapp-workflow.md` — same changes applied to Step 6 and Step 7.

---

### 3. Upload updated context files to shared Google Drive folder

**Changes:**
- `email-workflow.md` and `whatsapp-workflow.md` uploaded to the shared Drive folder (`1hGV6BDbCUYkRTxn7FVTtGm89O0XdoWS-`) for client distribution.

---

## 2026-06-25

### 1. Document 5 missing Notion database schemas

**Problem:** The onboarding skill interviewed operators for IDs of 10 Notion databases, and variables.template.md had slots for all 10 IDs, but the operator runbook (Step 5) only provided instructions and schemas for 5 of them (Household Tracker, Vendor Table, Household Members, Documents, Renewal Procedures). The 5 additional databases — Insurance Policies, Schedule, Medical Records, Payments, School Calendar Events — were referenced throughout the morning scan and context files but an operator following the runbook had no way of knowing how to build them.

**Root cause:** These databases were built in the Lim Family Demo Notion workspace first, then referenced in the codebase, but the runbook was never updated to match.

**Changes:**
- `setup/operator-runbook.md` — Step 5 expanded from "five databases" to "ten databases". Added full column schemas (types, select options, relation targets) for Insurance Policies, Schedule, Medical Records, Payments, and School Calendar Events. Added build order note (later databases link to earlier ones via Relation fields). Added ID collection instructions for the five new databases.
- `skills/onboard-client/SKILL.md` — Removed "Renewal Procedures ID" from interview question 11. Renewal Procedures is accessed by database name (RENEWAL_PROCEDURES_DATABASE), not ID — no ID variable exists in the template and none is needed.

**Source of truth for schemas:** Lim Family Demo Notion workspace (`Within Reach - Lim Family Demo`). All schemas verified against live databases on 2026-06-25.

---

### 2. Add Notion database build guide for new client setup

**Problem:** No self-contained guide existed for building the Notion workspace from scratch. An operator handing off setup to another person had to extract instructions piecemeal from the runbook.

**Changes:**
- `setup/notion-database-build.md` — New file. Step-by-step instructions covering all 10 databases (schemas, build order, relation targets) and the dashboard page (8 sections, inline view filters matching the Lim template, usage instructions). Designed to be given directly to a new operator's Claude session with Notion MCP access. Ends with an ID collection checklist for variables.md.

---

### 3. Commit gmail-attachment-reader tool source files

**Problem:** `tools/gmail-attachment-reader/` source files (server.mjs, auth-setup.mjs, package.json, README.md) were written in a previous session worktree but never merged to main. The directory existed in the repo root but contained only credentials.json, token.json, and node_modules — none of which should be committed.

**Changes:**
- `tools/gmail-attachment-reader/server.mjs`, `auth-setup.mjs`, `package.json`, `README.md` — added to main.
- `tools/gmail-attachment-reader/.gitignore` — added to exclude credentials.json, token.json, node_modules/.

---

### 4. Update MCP config in settings.json

**Problem:** `settings.json` still had placeholder entries for unverified google-calendar and gmail MCP packages from the initial build. These were never valid and would cause errors on a fresh clone.

**Changes:**
- `.claude/settings.json` — replaced unverified google-calendar and gmail entries with verified configs: `google-workspace` (Python package, covers Gmail/Calendar/Drive) and `gmail-attachment-reader` (Node.js, reads attachment bytes). Both use `[REPO_PATH]` placeholders for portability. Updated `_notes` field to describe all three MCPs.

---

### 5. Miscellaneous fixes

- `setup/client-brief.md` — "5:30am" corrected to "5:00am" (two instances).
- `.gitignore` — added `start-workspace-mcp.sh` (machine-specific) and `.claude/worktrees/` (local Claude Code state). Removed `.claude/settings.json` from gitignore — settings.json should remain tracked as a setup template.
- `setup/changelog.md` — this file created.

---

## 2026-05-28

### Operator and client experience improvements

See commit `0dfaac0`.

---

## Earlier

See git log for full history.
