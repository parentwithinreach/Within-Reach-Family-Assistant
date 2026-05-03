# Client Onboarding Guide

Complete these steps before handing the plugin to a client. Do not go live until a clean test run completes at Step 6.

---

## Step 1 — Fill in variables

Copy variables.template.md, rename it variables.md, and fill in all fields:

| Variable | Notes |
|---|---|
| NOTION_DATABASE | Exact name of their bill/deadline tracker in Notion |
| CALENDAR_NAME | Which calendar to use (e.g. Family, Home) |
| FIRST_REMINDER_DAYS | Default: 7 |
| SECOND_REMINDER_DAYS | Default: 2 |
| HOUSEHOLD_NAME | Family identifier used in Notion rows |
| CLIENT_WORKSPACE_FOLDER | Full path to their connected workspace folder |
| EMAIL_PROVIDER | Gmail or Outlook |
| EMAIL_MODE | `forwarding` (default) or `direct` — see Step 3 |
| EMAIL_FORWARDING_ADDRESS | The dedicated address Claude monitors (forwarding mode only) |
| EMAIL_SEARCH_QUERY | Only needed for direct mode — default value is pre-filled |

---

## Step 2 — Create their Notion database

Build the bill/deadline tracker with these columns:

| Column | Type | Options |
|---|---|---|
| Type | Select | Payment, Receipt, Renewal, Form/Admin, Schedule Change |
| Source | Text | |
| Amount | Text | |
| Due Date | Date | |
| Recurrence | Select | One-off, Monthly, Per term, Annual |
| Action Required | Text | |
| Status | Select | Pending, Paid, Done, Cancelled |
| Notes | Text | |

---

## Step 3 — Set up email intake

### Option A — Forwarding inbox (recommended)

This is the default. Claude only ever reads the forwarding inbox, never the client's personal email.

**Create the forwarding address:**
Create a Gmail account or alias for this client, e.g. `smiths-household@gmail.com`. This is the address Claude monitors. Add it to `EMAIL_FORWARDING_ADDRESS` in variables.md.

**Set up the Gmail filter:**
In the client's personal Gmail:
1. Go to Settings → See all settings → Filters and Blocked Addresses → Create a new filter
2. In the **Has the words** field, enter:
   ```
   invoice OR receipt OR bill OR statement OR "due date" OR "payment due" OR renewal OR "amount due"
   ```
3. Click **Create filter**
4. Check **Forward it to** and enter the forwarding address
5. Optionally check **Skip the Inbox** to keep their inbox clean
6. Save

**For Outlook clients:**
Rules → New Rule → Apply to messages where subject or body contains keywords above → Forward to forwarding address.

Set `EMAIL_MODE=forwarding` in variables.md.

### Option B — Direct inbox access

Use this only if the client explicitly prefers it and is comfortable with Claude accessing their full inbox.

- Connect the client's Gmail or Outlook via MCP in their Claude session
- Set `EMAIL_MODE=direct` in variables.md
- Confirm `EMAIL_SEARCH_QUERY` is appropriate for their inbox patterns

---

## Step 4 — Connect MCPs

In the client's Claude Code session, connect:

| MCP | Required for |
|---|---|
| Notion | All logging |
| Google Calendar or Apple Calendar | Reminders |
| Gmail (forwarding address) | Email intake — forwarding mode |
| Gmail (personal) | Email intake — direct mode only |

---

## Step 5 — Set up the 5:30am daily scan

In the client's Claude Code session, create a scheduled task:
- **Schedule:** daily at 5:30am (client's local timezone)
- **Task:** Run the email intake workflow against the inbox
- **Prompt:** `Run the email intake scan.`

Confirm the scheduled task is active before going live.

---

## Step 6 — Test

Run through both intake channels before handing over:

**WhatsApp test:**
Ask the client to share a dummy WhatsApp screenshot (a fake invoice or bill notice).
Confirm Claude classifies, extracts, logs to Notion, and creates a calendar reminder correctly.

**Email test:**
Forward a real or dummy invoice to the forwarding address.
Either wait for the 5:30am run or trigger manually: `Run the email intake scan.`
Confirm the item appears in Notion with the correct fields and a calendar reminder.

Do not go live until both tests produce a clean pass.

---

## Step 7 — Dispatch

- Confirm Computer Use is enabled in their Claude desktop settings
- Confirm the scheduled task is showing as active
- Confirm their machine will be awake at 5:30am, or that the scheduled task runs server-side
- Walk the client through the two actions they need to know:
  1. Share a WhatsApp screenshot or PDF directly to Claude
  2. Forward any invoice or bill to their household email address
