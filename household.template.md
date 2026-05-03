# Household Members
# Copy this file and save as household.md before first use.
# Fill in names and assigned days. Enable options by uncommenting or adding to each list.
# Each member block follows the same structure: Calendars / Notify / Owns.

---

## Children
# List all children. Used to personalise reminders and activity references.

- Name: [Child 1 name] | School: [School name] | Year: [Year/Grade]
- Name: [Child 2 name] | School: [School name] | Year: [Year/Grade]
# Add more lines as needed.

---

## Parents

### [Parent 1 name]
Role: Parent
Calendars: Family, Kids, Household, Medical
Notify:
  - Payments due
  - Renewals
  - Form submissions
  - Schedule changes
  - Medical appointments
  - Daily summary (morning)
  # Options to add: Pickup confirmations | Grocery requests | Maintenance requests |
  #                 Departure alerts | Weekly summary
Owns:
  - Payments
  - Term renewals
  - Form submissions
  # Options to add: Pickups | Medical bookings | School liaison | Vendor management

### [Parent 2 name]
Role: Parent
Calendars: Family, Kids, Household, Medical
Notify:
  - Payments due
  - Renewals
  - Form submissions
  - Schedule changes
  - Medical appointments
  - Daily summary (morning)
  # Options to add: Pickup confirmations | Grocery requests | Maintenance requests |
  #                 Departure alerts | Weekly summary
Owns:
  - Payments
  - Term renewals
  - Form submissions
  # Options to add: Pickups | Medical bookings | School liaison | Vendor management

---

## Grandparents

### [Grandma name]
Role: Grandparent
Calendars: Family, Kids
Pickup Days: [Monday, Wednesday]
# List the days this person does pickup. Leave blank if variable — triage will ask.
Notify:
  - Daily schedule (assigned pickup days only)
  - Pickup reminder (day of, 1 hour before)
  - School calendar updates
  - Public holidays
  # Options to add: Activity list changes | Medical appointments | Full daily schedule |
  #                 Pickup reminder (day before) | Weekly schedule summary
Owns:
  - Pickups (assigned days)
  # Options to add: School liaison | Enrichment liaison | Medical accompaniment

### [Grandpa name]
Role: Grandparent
Calendars: Family, Kids
Pickup Days: [Thursday]
# List the days this person does pickup. Leave blank if variable — triage will ask.
Notify:
  - Daily schedule (assigned pickup days only)
  - Pickup reminder (day of, 1 hour before)
  - School calendar updates
  - Public holidays
  # Options to add: Activity list changes | Medical appointments | Full daily schedule |
  #                 Pickup reminder (day before) | Weekly schedule summary
Owns:
  - Pickups (assigned days)
  # Options to add: School liaison | Enrichment liaison | Medical accompaniment

---

## Helper

### [Helper name]
Role: Helper
Calendars: Family, Kids, Household, Medical
Departure Lead Time: 30 minutes
# How many minutes before departure should the prep reminder fire?
Notify:
  - Full daily schedule (every day)
  - Departure alert (Departure Lead Time before each activity)
  - Prep reminder (items to prepare before departure)
  - School calendar updates
  - Public holidays
  - Grocery requests
  - Errands
  - Household maintenance requests
  - Pickup assignments
  # Options to add: Medical appointments | Weekly schedule summary | Bill reminders |
  #                 Renewal notices | Daily summary (morning)
Owns:
  - Daily preparation (bags, items, uniforms)
  - Grocery
  - Errands
  - Household maintenance (booking repairmen, follow-up)
  - Pickup support
  # Options to add: School liaison | Meal planning | Medication reminders

---

## Activities Reference
# List all regular activities per child. Used to generate prep checklists and departure times.
# Format: Child | Activity | Day | Time | Location | Items needed | Who does pickup

- [Child 1] | School | Mon–Fri | [Start time] | [School name] | [Bag, lunch box, water bottle] | [Who picks up]
- [Child 1] | Swimming | [Day] | [Time] | [Location] | [Swimwear, towel, goggles, swim bag] | [Who picks up]
- [Child 1] | [Activity] | [Day] | [Time] | [Location] | [Items] | [Who picks up]
- [Child 2] | School | Mon–Fri | [Start time] | [School name] | [Bag, lunch box, water bottle] | [Who picks up]
# Add more lines as needed. This list is updated automatically when schedule changes are logged.
