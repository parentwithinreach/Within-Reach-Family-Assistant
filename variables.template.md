# Client Variables
# Fill in all fields before first use. Save this file as variables.md in this folder.

HOUSEHOLD_NAME=
CLIENT_WORKSPACE_FOLDER=

# Notion database IDs — 32-character IDs from the Notion URL (after the last slash, before any ?)
DASHBOARD_PAGE_ID=
HOUSEHOLD_TRACKER_ID=
VENDOR_DATABASE_ID=
MEMBERS_DATABASE_ID=
DOCUMENTS_DATABASE_ID=
INSURANCE_POLICIES_ID=
SCHEDULE_DATABASE_ID=
MEDICAL_RECORDS_ID=
PAYMENTS_DATABASE_ID=
SCHOOL_CALENDAR_ID=

# Notion databases — exact names as they appear in Notion (used for search-by-name queries)
NOTION_DATABASE=
VENDOR_DATABASE=
MEMBERS_DATABASE=
DOCUMENTS_DATABASE=
RENEWAL_PROCEDURES_DATABASE=

# Calendar sub-calendars — must exist in the household Google Calendar account
CALENDAR_FAMILY=Family
CALENDAR_KIDS=Kids
CALENDAR_HOUSEHOLD=Household
CALENDAR_MEDICAL=Medical

# Calendar IDs — from Google Calendar settings for each sub-calendar
CALENDAR_FAMILY_ID=
CALENDAR_KIDS_ID=
CALENDAR_HOUSEHOLD_ID=
CALENDAR_MEDICAL_ID=

# Bill / deadline reminder defaults
FIRST_REMINDER_DAYS=7
SECOND_REMINDER_DAYS=2

# Document renewal reminder defaults
DOC_RENEWAL_LEAD_DAYS=180
ID_EXPIRY_REMINDER_DAYS=60

# Email intake
EMAIL_PROVIDER=
EMAIL_MODE=forwarding
EMAIL_FORWARDING_ADDRESS=
EMAIL_SEARCH_QUERY=invoice OR bill OR payment OR renewal OR "due date" is:unread

# Parent email addresses — for daily digest delivery
PARENT1_EMAIL=
PARENT2_EMAIL=

# Points tracking — set to true to enable card spend flagging
POINTS_TRACKING_OPT_IN=false
