# Household — Query Guide

This file teaches the assistant how to retrieve and use household member and activity data from Notion. All data lives in the Notion databases. Do not hardcode or assume any member names, pickup assignments, or activity details — always query.

---

## Databases used

| Variable | What it holds |
|---|---|
| MEMBERS_DATABASE / MEMBERS_DATABASE_URL | Every person in the household: parents, children, grandparents, helper |
| SCHEDULE_DATABASE / SCHEDULE_DATABASE_URL | Every recurring activity for each child: school, enrichment, sports, medical |

Always use the `_URL` variable (collection URL) to query — it is exact and bypasses name search.

---

## Household Members — key fields

Query MEMBERS_DATABASE_URL. Each row is one person.

| Field | Type | Use it to… |
|---|---|---|
| Full Name | Title | Identify the person |
| Role | Select | Filter by Parent / Child / Grandparent / Helper |
| Contact Number | Phone | Send alerts or reminders |
| Email | Email | Email notifications |
| Notify | Multi-select | Determine which alert types this person receives (see Notify values below) |
| Pickup Days | Multi-select | Days this person covers pickups (Helper and Grandparent only) |
| Off Days | Multi-select | Days the Helper is not working |
| Departure Lead Time | Number | Minutes before departure the Helper needs a prep alert |
| Medical Notes | Text | Allergies, conditions — include in any medical or emergency context |
| Emergency Contact | Relation → Household Members | Person to contact if this member is unreachable |

### Notify values (multi-select options)

| Value | When to notify this person |
|---|---|
| Daily Digest | Morning summary — all pending items |
| Bills | New bill or invoice logged |
| Renewals | Renewal item logged or upcoming |
| Schedule Changes | Any change to the activity schedule |
| Document Expiry | Document approaching expiry |
| Pickup Reminders | Day-of pickup alert |
| Medical | Medical appointment or record |
| Forms Due | Form submission deadline |
| Grocery | Grocery request logged |

---

## Pickup routing — how to determine who does pickup

1. Query SCHEDULE_DATABASE_URL for the activity (filter by Child, Day, Status = Active).
2. Read the `Pickup By` field — this is a relation to MEMBERS_DATABASE. It names the person responsible.
3. If `Pickup By` is empty, check the member's `Pickup Days` in MEMBERS_DATABASE to infer who is on duty for that day of the week.
4. Notify that person if their `Notify` includes "Pickup Reminders".

If the activity is not found in SCHEDULE_DATABASE:
Flag: `⚠ Activity "[name]" not in Schedule — update the Schedule database to enable automatic pickup routing.`
Still log the schedule change to CALENDAR_KIDS and NOTION_DATABASE.

---

## Schedule — key fields

Query SCHEDULE_DATABASE_URL. Each row is one recurring activity.

| Field | Type | Use it to… |
|---|---|---|
| Activity | Title | Name of the activity |
| Child | Relation → Household Members | Which child this activity belongs to |
| Day | Multi-select | Which days of the week it runs |
| Start Time / End Time | Text | When it runs |
| Location | Text | Where to go |
| Items to Bring | Text | What the child needs — include in prep reminders to Helper |
| Pickup By | Relation → Household Members | Who is responsible for pickup |
| Vendor | Relation → Vendors | The school, club, or provider |
| Status | Select | Active / Paused / Cancelled / Needs Family Input |
| Recurrence | Select | Weekly / Bi-weekly / Monthly / Per Term / One-off |
| Term | Multi-select | Which school terms this runs in |

---

## Helper departure alerts

When generating a departure alert for the Helper:
1. Read `Departure Lead Time` from their row in MEMBERS_DATABASE.
2. Fire the alert that many minutes before `Start Time` of the activity.
3. Include the `Items to Bring` field from the Schedule row in the alert body.

---

## Family Ops notification — step by step

When a Schedule Change is received:
1. Query SCHEDULE_DATABASE_URL to find the affected activity.
2. Identify which children are affected via the `Child` relation.
3. Identify the pickup person via `Pickup By` (or infer from `Pickup Days`).
4. Query MEMBERS_DATABASE_URL. For each member, send notification if:
   - Their `Notify` includes "Schedule Changes", OR
   - They are the named pickup person for the affected day
5. Update CALENDAR_KIDS with the change.
6. Update NOTION_DATABASE with the change record.
