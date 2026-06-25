# Changelog — Within Reach Family Assistant

---

## 2026-06-25

### Document 5 missing Notion database schemas

**Problem:** The onboarding skill interviewed operators for IDs of 10 Notion databases, and variables.template.md had slots for all 10 IDs, but the operator runbook (Step 5) only provided creation instructions and schemas for 5 of them (Household Tracker, Vendor Table, Household Members, Documents, Renewal Procedures). The 5 additional databases — Insurance Policies, Schedule, Medical Records, Payments, School Calendar Events — were referenced throughout the morning scan and context files but an operator following the runbook had no way of knowing how to build them.

**Root cause:** These databases were built in the Lim Family Demo Notion workspace first, then referenced in the codebase, but the runbook was never updated to match.

**Changes:**
- `setup/operator-runbook.md` — Step 5 expanded from "five" to "ten" databases. Added full column schemas for Insurance Policies, Schedule, Medical Records, Payments, School Calendar Events. Added note directing operators to copy IDs for these five new databases into variables.md after building.
- `skills/onboard-client/SKILL.md` — Removed "Renewal Procedures ID" from the interview. Renewal Procedures is accessed by database name (RENEWAL_PROCEDURES_DATABASE), not ID — no ID variable exists in the template and none is needed.

**Source of truth for schemas:** Lim Family Demo Notion workspace (`Within Reach - Lim Family Demo`). All schemas verified against live database on 2026-06-25.

---

## 2026-05-28

### Operator and client experience improvements

See commit `0dfaac0`.

---

## Earlier

See git log for full history.
