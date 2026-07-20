# Calendar Reconciliation — Shared Utility

Detects recurring vendor bills whose calendar event has disappeared — a human deleting a calendar
event is the strongest signal available that a subscription or recurring charge was cancelled
outside Dispatch — and closes the loop by retiring the vendor once the family confirms it.

Two call sites:
- **Detect (Step C1)** — run by Morning Scan, Step 8A, once per scan
- **Resolve (Step C2)** — run by Dispatch, when the client answers a Needs You question this check raised

---

## Scope — Household Tracker only, not Schedule

This utility only applies to Household Tracker rows carrying a recurring vendor bill
(`Recurrence` != `One-off`) with a `Calendar Event ID`. Recurring activities (classes, CCAs) already
have their own cancellation path through the Schedule database's own `Status` field and Family Ops
routing (`context/triage-logic.md` Step T5). Do not extend this check to Schedule rows — that would
create two competing cancellation paths for the same event.

---

## Step C1 — Detect (runs in Morning Scan, Step 8A)

1. Query Household Tracker for rows where `Recurrence` is not `One-off`, `Status = Pending`, and
   `Calendar Event ID` is set.
2. For each row, call `get_event` on that ID against the calendar the event was created on (see
   `context/whatsapp-workflow.md` Step 7 / morning-scan Step 7 for category → calendar routing).
3. **Event found:** no action.
4. **Event not found:**
   - Skip if `Question for Family` already mentions "calendar event" — already flagged on a prior
     run. Do not re-flag every scan.
   - Otherwise, set `Status = Needs Family Input` and write:
     `Question for Family`: `"The calendar event for [Vendor canonical name] no longer exists — was
     this cancelled for good? Reply yes to mark it cancelled, or no if it was deleted by mistake."`
5. Do **not** touch the Vendor DB at this stage. Wait for the family's answer (Step C2).

---

## Step C2 — Resolve (runs in Dispatch, "Answer a Needs You question")

Triggered when the client replies to a Tracker row flagged by Step C1 — identifiable by "calendar
event" appearing in that row's `Question for Family`.

**Confirmed cancelled** ("yes", "cancel it", "it's cancelled", "cancelled for good"):
1. Update the Tracker row: `Status = Cancelled`, clear `Question for Family`.
2. Update the linked Vendor row (via the Tracker row's Vendor relation): `Status: Active → Cancelled`.
3. Confirm: `[Vendor] marked Cancelled — Tracker row and Vendor record updated.`

**Deleted by mistake** ("no", "still active", "keep it", "put it back"):
1. Recreate the calendar event using the Tracker row's existing fields (Amount, Due Date, category
   → calendar routing) — same rules as `context/whatsapp-workflow.md` Step 7 / morning-scan.md
   Step 7.
2. Save the new event ID to `Calendar Event ID`. Set `Status = Pending`, clear `Question for Family`.
3. Confirm: `Restored calendar event for [Vendor] — [date].`

**Ambiguous reply:** do not guess. Ask once: `Just to confirm — is [Vendor] cancelled for good, or
should I put the reminder back on the calendar?`
