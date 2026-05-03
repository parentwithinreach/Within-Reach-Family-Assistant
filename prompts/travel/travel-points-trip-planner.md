# Travel Prompt: Points & Perks Trip Planner
**Version:** v1 — Generic Template
**Last updated:** 2026-05-02

---

## YOUR VARIABLES (fill in before running)

| Variable | Your value |
|---|---|
| `[HOME AIRPORT 1]` | e.g. LAX |
| `[HOME AIRPORT 2]` | nearest secondary airport |
| `[AIRLINE]` | e.g. Delta, United, American |
| `[AIRLINE WEBSITE]` | e.g. delta.com |
| `[CERTIFICATE TYPE]` | e.g. Companion Certificate |
| `[CERTIFICATE LOCATION IN ACCOUNT]` | e.g. My Profile → Certificates |
| `[DESTINATION 1]` | |
| `[DESTINATION 2]` | |
| `[DESTINATION 3]` | |
| `[TRIP LENGTH IN NIGHTS]` | e.g. 4 |
| `[PREFERRED TRIP PATTERN]` | e.g. Mon–Fri or Thu–Mon |
| `[HOTEL LOYALTY PROGRAM]` | e.g. IHG One Rewards |
| `[HOTEL WEBSITE]` | e.g. ihg.com |
| `[PREFERRED HOTEL BRAND 1]` | e.g. Kimpton |
| `[PREFERRED HOTEL BRAND 2]` | e.g. InterContinental |
| `[NTH NIGHT FREE BENEFIT]` | e.g. 4th night free |
| `[NIGHTS PAID BY POINTS]` | e.g. 3 |
| `[DINING RESERVATION PLATFORM]` | e.g. Resy |
| `[DINING PLATFORM WEBSITE]` | e.g. resy.com |
| `[CARD DINING CREDIT]` | e.g. Delta Reserve Amex $20 Resy credit |
| `[PREMIUM DINING ACCESS PROGRAM]` | e.g. Global Dining Access by Resy |

---

## PROMPT

```
I need help planning a vacation for [NUMBER OF TRAVELERS] from [HOME AIRPORT 1]
or [HOME AIRPORT 2].

STEP 1 — [AIRLINE] [CERTIFICATE TYPE] SEARCH:
- Go to [AIRLINE WEBSITE] and log in
- Navigate to [CERTIFICATE LOCATION IN ACCOUNT]
- Select my active [CERTIFICATE TYPE]
- Search these destinations with "My dates are flexible" checked:
  [DESTINATION 1] / [DESTINATION 2] / [DESTINATION 3]
- Use the Price Calendar view to find eligible fare dates
- I need [TRIP LENGTH IN NIGHTS] consecutive nights ([PREFERRED TRIP PATTERN])
- Note all eligible date ranges and fare prices per destination

STEP 2 — [HOTEL LOYALTY PROGRAM] POINTS AVAILABILITY:
- Go to [HOTEL WEBSITE] and log in
- For each destination + date range from Step 1, search for:
  - [PREFERRED HOTEL BRAND 1] properties (preferred)
  - [PREFERRED HOTEL BRAND 2] properties
  - Other [HOTEL LOYALTY PROGRAM] properties if neither available
- Check "Use Points" across all [TRIP LENGTH IN NIGHTS] nights
  ([NIGHTS PAID BY POINTS] paid + 1 free with [NTH NIGHT FREE BENEFIT])
- Note points cost per night and total for [NIGHTS PAID BY POINTS] nights

STEP 3 — [DINING RESERVATION PLATFORM] DINNER:
- Go to [DINING PLATFORM WEBSITE]
- Search destination city for restaurants
- Look for restaurants qualifying for [CARD DINING CREDIT]
- Find availability for dinner for [NUMBER OF TRAVELERS] on arrival night
- Bonus: check for [PREMIUM DINING ACCESS PROGRAM] priority reservations

STEP 4 — SUMMARY TABLE:
- Destination
- Flight dates + fare cost + [CERTIFICATE TYPE] taxes/fees
- Hotel + points per night + total points ([NTH NIGHT FREE BENEFIT])
- Restaurant recommendation for arrival night
- Total cash out of pocket
```
