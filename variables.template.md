# Client Variables
# Fill in all fields before first use. Save this file as variables.md in this folder.
# Fields marked ⚠ REQUIRED must be filled before the assistant can operate.
# Fields marked (optional) can be left blank and filled later.

HOUSEHOLD_NAME=                          # ⚠ REQUIRED — family surname or identifier

DASHBOARD_PAGE_ID=                       # ⚠ REQUIRED — raw Notion page ID (not a collection:// URL)
                                         # of the client's dashboard page. Copy the 32-character ID
                                         # from the dashboard page's URL. Used by the Morning Scan to
                                         # update the daily briefing callout (setup/notion-database-build.md
                                         # "After creating the dashboard").

# ─── Notion database names ───────────────────────────────────────────────────
# Exact names as they appear in Notion. Used as fallback if collection URLs are unavailable.
# Always prefer querying by _URL — it is exact and bypasses name search.

NOTION_DATABASE=Household Tracker
VENDOR_DATABASE=Vendors
MEMBERS_DATABASE=Household Members
SCHEDULE_DATABASE=Schedule
DOCUMENTS_DATABASE=Documents
INSURANCE_DATABASE=Insurance Policies
MEDICAL_DATABASE=Medical Records
PAYMENTS_DATABASE=Payments
SCHOOL_CALENDAR_DATABASE=School Calendar Events

STORES_DATABASE=Stores
HOUSEHOLD_ESSENTIALS_DATABASE=Household Essentials
VEHICLE_SCHEDULE_DATABASE=Vehicle Schedule
GIFT_TRACKER_DATABASE=Gift Tracker
PERSONNEL_DATABASE=Personnel

# RENEWAL_PROCEDURES_DATABASE — optional. Leave blank until this database is built in Notion.
# Document Watch Step E2 will skip renewal procedure lookup until this is populated.
RENEWAL_PROCEDURES_DATABASE=

# ─── Notion collection URLs ───────────────────────────────────────────────────
# 32-character collection IDs from the Notion MCP (collection://...).
# Find them by fetching each database via the Notion MCP and reading the data-source URL.
# ⚠ REQUIRED — the assistant queries these directly. Name-based search is a fallback only.

NOTION_DATABASE_URL=collection://
VENDOR_DATABASE_URL=collection://
MEMBERS_DATABASE_URL=collection://
SCHEDULE_DATABASE_URL=collection://
DOCUMENTS_DATABASE_URL=collection://
INSURANCE_DATABASE_URL=collection://
MEDICAL_DATABASE_URL=collection://
PAYMENTS_DATABASE_URL=collection://
SCHOOL_CALENDAR_DATABASE_URL=collection://
STORES_DATABASE_URL=collection://
HOUSEHOLD_ESSENTIALS_DATABASE_URL=collection://
VEHICLE_SCHEDULE_DATABASE_URL=collection://
GIFT_TRACKER_DATABASE_URL=collection://
PERSONNEL_DATABASE_URL=collection://
RENEWAL_PROCEDURES_DATABASE_URL=collection://

# ─── Google Calendar sub-calendars ───────────────────────────────────────────
# Sub-calendar names — must exist in the household Google Calendar account.

CALENDAR_FAMILY=Family
CALENDAR_KIDS=Kids
CALENDAR_HOUSEHOLD=Household
CALENDAR_MEDICAL=Medical

# Google Calendar IDs — from Google Calendar Settings → select calendar → Calendar ID
CALENDAR_FAMILY_ID=
CALENDAR_KIDS_ID=
CALENDAR_HOUSEHOLD_ID=
CALENDAR_MEDICAL_ID=

# ─── Reminder timing defaults ─────────────────────────────────────────────────

FIRST_REMINDER_DAYS=7
SECOND_REMINDER_DAYS=2
DOC_RENEWAL_LEAD_DAYS=180
ID_EXPIRY_REMINDER_DAYS=60

# ─── Email intake ─────────────────────────────────────────────────────────────

EMAIL_PROVIDER=Gmail
EMAIL_MODE=forwarding
EMAIL_FORWARDING_ADDRESS=               # ⚠ REQUIRED for forwarding mode
EMAIL_SEARCH_QUERY=invoice OR bill OR payment OR renewal OR "due date" is:unread

# Parent email addresses — for daily digest delivery. The actual send is done by the
# client-owned Apps Script (tools/gmail-to-drive/), so these must match DIGEST_RECIPIENTS
# in the client's Code.gs — keep the two in sync.
PARENT1_EMAIL=
PARENT2_EMAIL=                          # (optional — skip if single parent)

# ─── Google Drive filing ──────────────────────────────────────────────────────
# Use the Google Drive folder ID (from the folder URL: drive.google.com/drive/folders/[ID])
# Google access (Calendar/Gmail/Drive) is via Claude Desktop's managed connectors, connected with
# the client's own account — no GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN or GCP project needed.

DRIVE_INVOICES_FOLDER=                   # ⚠ REQUIRED — landing zone for ALL email attachments
                                         # (invoices/bills AND documents alike — see routing note
                                         # below), filed here by the client-owned Apps Script in
                                         # tools/gmail-to-drive/. Named: YYYY-MM-DD [Vendor] [Type][ Amount].[ext]
                                         # for bills that stay here; Apps-Script-tagged
                                         # [<messageId>] <original filename> until the assistant
                                         # processes each item.

DRIVE_DOCUMENTS_FOLDER=                  # ⚠ REQUIRED — household documents (passports, permits, contracts).
                                         # Identity/insurance/tenancy documents that arrive as email
                                         # attachments land in DRIVE_INVOICES_FOLDER first (the Apps
                                         # Script doesn't classify); the assistant copies them here
                                         # during triage per context/document-vault-workflow.md Step 6.
                                         # Named: [Document Type] — [Holder] — exp [YYYY-MM].[ext]

DRIVE_DIGEST_OUTBOX_FOLDER=              # ⚠ REQUIRED — digest outbox. The Morning Scan writes the
                                         # daily Family Briefing here as a plain-text file (named
                                         # exactly as the email subject, e.g. "Family Briefing —
                                         # Wed 7 May 2026.txt"); the Apps Script emails any unsent
                                         # file to the parents and renames it with a [SENT] prefix.
                                         # Must match DIGEST_OUTBOX_FOLDER_ID in the client's
                                         # tools/gmail-to-drive/Code.gs

GMAIL_TO_DRIVE_LABEL=WR-Filed             # Gmail label the Apps Script applies once an email's
                                         # attachments are filed — must match FILED_LABEL_NAME in
                                         # the client's tools/gmail-to-drive/Code.gs

# ─── Document Vault ────────────────────────────────────────────────────────────
# Where to store sensitive document numbers (passport numbers, IC, FIN, permit numbers).
# notion   = store in Notion (default — convenient, searchable)
# skip     = do not store document numbers anywhere
# redacted = store first 3 + last 3 characters only, asterisks in between

SENSITIVE_DOC_STORAGE=notion

# ─── Currency ─────────────────────────────────────────────────────────────────
# Home currency used as fallback when no currency can be extracted from the document
# and the vendor's Billing Currency field is also blank.
# Amounts are always stored in their original currency — never auto-converted.

DEFAULT_CURRENCY=SGD                     # ISO 4217 code, e.g. SGD, USD, EUR, GBP, MYR, AUD

# ─── Points tracking ──────────────────────────────────────────────────────────

POINTS_TRACKING_OPT_IN=false
