# Manual Test Data — Positive & Negative

Reference data for manually exercising the TTDC Fair Ticketing System's Super Admin portal
(`https://fts-dev.emeetify.com`). Every "expected" result below is what the app **should** do;
where that differs from what it **actually** does today, the row says so and links the defect
(`DEF-00N`) already logged in `docs/qa-reports/dev/defects.json` — these aren't guesses, they're
confirmed live.

> **Known app quirk — read first:** the **Name** and **Username** fields on the Create Counter
> Employee, Create Gate Employee, and Add Sub Admin forms silently strip every digit (`0-9`),
> hyphen (`-`), and the characters `< > = " _` as you type — confirmed with real keystrokes. A
> name like `QA-Test 123` becomes `QATest ` with no warning. So:
>
> - All **Name**/**Username** values below are letters-only on purpose. Use the **Mobile** field
>   (digits are unaffected there) to tell records apart instead of a numeric suffix.
> - If you want to manually retest the "accepts digits/symbols with no validation" defects
>   (DEF-004/005/006/007/009) on an Employee or Sub Admin name, typing pure digits will just
>   produce an _empty_ field (checked: `"12345"` → `""`), which gives a misleading "required field"
>   error instead of the real symptom. Use the **Event Name/Venue/City** fields instead — they are
>   NOT affected by this stripping bug, so DEF-004 is reliably reproducible there.
> - **This filter is keystroke-level only, not a real sanitizer.** Confirmed live
>   (`tests/rbac/stored-xss.spec.ts`): setting the same field's value in one shot rather than
>   typing it character-by-character — a pasted value, a password manager/autofill, or
>   Playwright's own `fill()` — bypasses the filter completely, and there is no matching
>   server-side validation to catch what gets through. A value like
>   `<img src=q onerror="...">` entered this way is stored and returned byte-for-byte. The only
>   reason this isn't exploitable as stored XSS is that every place it's rendered back
>   (the creation toast, the Sub Admins list, the post-login welcome screen) correctly
>   output-escapes it as inert text — confirmed live, nothing executes. Don't rely on this
>   client-side filter as a security control when writing new tests; treat the field as
>   accepting arbitrary text.

---

## 1. Create Event

### Positive

| #   | Event Name (EN)           | Venue (EN)                  | City (EN)  | Start Date | End Date   | Timings            | Ticket Category       | Price (Weekday/Weekend) | Expected                                                                 |
| --- | ------------------------- | --------------------------- | ---------- | ---------- | ---------- | ------------------ | --------------------- | ----------------------- | ------------------------------------------------------------------------ |
| 1   | Chennai Winter Fair       | YMCA Grounds                | Chennai    | 15/12/2026 | 20/12/2026 | 10:00 AM – 8:00 PM | Adult                 | ₹50 / ₹70               | Publishes successfully, appears in Events list under "Upcoming"          |
| 2   | Madurai Trade Expo        | Tamukkam Grounds            | Madurai    | 18/12/2026 | 22/12/2026 | 9:00 AM – 7:00 PM  | Adult, Child          | ₹60/₹80, ₹20/₹30        | Publishes with both ticket categories, both selectable on public booking |
| 3   | Coimbatore Cultural Mela  | Codissia Trade Fair Complex | Coimbatore | 05/01/2027 | 10/01/2027 | 11:00 AM – 9:00 PM | Adult, Senior Citizen | ₹40/₹60, ₹25/₹35        | Publishes successfully                                                   |
| 4   | Trichy Heritage Walk Fest | Srirangam Grounds           | Trichy     | 12/01/2027 | 14/01/2027 | 10:00 AM – 6:00 PM | Adult                 | ₹30/₹45                 | Publishes successfully                                                   |

Use matching Tamil names if the form requires both (e.g. "சென்னை குளிர்கால திருவிழா" for #1).

### Negative

| #   | Field(s)                                    | Test data                                                        | Expected                                                            | Actual (confirmed)                                                                  |
| --- | ------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | Event Name/Venue/City                       | `""` (empty)                                                     | "required" error, step 1 blocked                                    | Matches expected                                                                    |
| 2   | Event Name/Venue/City                       | `"   "` (whitespace only)                                        | Treated as empty, "required" error                                  | Matches expected                                                                    |
| 3   | Event Name/Venue/City (EN+TA)               | `"!@#$%^&*()"` (symbols only)                                    | Should be rejected — not a meaningful name                          | **Accepted with no validation error — [DEF-004](docs/qa-reports/dev/defects.json)** |
| 4   | Event Name/Venue/City (EN+TA)               | `"123456"` (digits only)                                         | Should be rejected                                                  | **Accepted with no validation error — DEF-004** (same root cause)                   |
| 5   | Start Date / End Date                       | Start `20/12/2026`, End `15/12/2026` (end before start)          | "End Date must be on or after the start date" error, step 1 blocked | Matches expected                                                                    |
| 6   | Timings                                     | End time before Start time, e.g. Start `8:00 PM`, End `10:00 AM` | Rejected                                                            | Matches expected                                                                    |
| 7   | Max tickets per device                      | `-1` (negative)                                                  | Rejected                                                            | Matches expected                                                                    |
| 8   | Employee step — First/Last Name, Username   | `"!@#$%"` / `"12345"`                                            | Should be rejected                                                  | **Accepted with no validation — DEF-005**                                           |
| 9   | Employee step — second Counter employee     | Same mobile number as the first employee just added              | "Mobile number already in use" (or similar) error                   | Matches expected                                                                    |
| 10  | Employee step — second Counter employee     | Same full name as the first employee just added                  | "Name already in use" (or similar) error                            | Matches expected                                                                    |
| 11  | Ticket Pricing step — category name         | `"!@#$%"` or `"12345"`                                           | Should be rejected                                                  | **Accepted, event publishes — DEF-006**                                             |
| 12  | Ticket Pricing step — price                 | `-10` (negative)                                                 | Rejected                                                            | Matches expected (zero itself is valid)                                             |
| 13  | Ticket Pricing step — price                 | `10001` (over the 10000 maximum)                                 | Rejected                                                            | Matches expected                                                                    |
| 14  | Ticket Pricing step — two categories        | Both named `"Adult"`                                             | "Duplicate category name" error                                     | Matches expected                                                                    |
| 15  | Ticket Pricing step — category with no name | Leave Name blank, fill prices                                    | "required" error, publish blocked                                   | Matches expected                                                                    |

---

## 2. Add Counter Employee

### Positive

| #   | Name               | Username       | Mobile     | Password   | Expected                                                    |
| --- | ------------------ | -------------- | ---------- | ---------- | ----------------------------------------------------------- |
| 1   | QA Counter Alpha   | qacounteralpha | 9876543210 | QaTest@123 | Created, "Counter employee QA Counter Alpha created." toast |
| 2   | QA Counter Bravo   | qacounterbravo | 9876543211 | QaTest@123 | Created successfully                                        |
| 3   | QA Counter Charlie | qacounterchar  | 9876543212 | QaTest@123 | Created successfully                                        |

### Negative

| #   | Field                    | Test data                                                                                                                                                   | Expected                                    | Actual (confirmed)                        |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ----------------------------------------- |
| 1   | Name, Username, Password | all empty                                                                                                                                                   | "required" errors on Name/Username/Password | Matches expected                          |
| 2   | Mobile                   | `"12345"` (too short / invalid format)                                                                                                                      | "Invalid Mobile Number format"              | Matches expected                          |
| 3   | Email                    | `"not-an-email"`                                                                                                                                            | "Invalid Email format"                      | Matches expected                          |
| 4   | Password                 | `"short1!"` (7 chars, under the 8 minimum)                                                                                                                  | Complexity error shown                      | Matches expected                          |
| 5   | Password                 | `"alllowercase1!"` (no uppercase)                                                                                                                           | Complexity error shown                      | Matches expected                          |
| 6   | Username                 | Same username as an existing active employee                                                                                                                | "Username already exists"                   | Matches expected                          |
| 7   | Name                     | Same full name as an existing active employee                                                                                                               | "Full name already exists" (or similar)     | Matches expected                          |
| 8   | Name                     | `"!@#$%^&*()"` or `"12345"` (letters stripped by the digit/hyphen bug to test this cleanly, use e.g. `"AAAA"` to rule it out, or symbols-only like `"###"`) | Should be rejected — not a meaningful name  | **Accepted with no validation — DEF-009** |

---

## 3. Add Gate Employee

Same dialog/validation as Counter Employee (shared component — confirmed live), just under the
Gate Employees tab.

### Positive

| #   | Name          | Username    | Mobile     | Password   |
| --- | ------------- | ----------- | ---------- | ---------- |
| 1   | QA Gate Alpha | qagatealpha | 9876543220 | QaTest@123 |
| 2   | QA Gate Bravo | qagatebravo | 9876543221 | QaTest@123 |

### Negative

Same table as Counter Employee's Negative section above (rows 1–8) — confirmed independently on
both dialogs, not assumed from one.

---

## 4. Add Sub Admin

### Positive

| #   | Name              | Username        | Mobile     | Password   | Access grid              | Expected                                                            |
| --- | ----------------- | --------------- | ---------- | ---------- | ------------------------ | ------------------------------------------------------------------- |
| 1   | QA SubAdmin Alpha | qasubadminalpha | 9876543230 | QaTest@123 | Default template         | Created successfully                                                |
| 2   | QA SubAdmin Bravo | qasubadminbravo | 9876543231 | QaTest@123 | Every permission cleared | Created successfully — confirmed live this is allowed, not an error |

### Negative

| #   | Field                    | Test data                                                        | Expected                                                                   | Actual (confirmed)                        |
| --- | ------------------------ | ---------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | Name, Username, Password | all empty                                                        | "required" errors — Password shows its complexity message even while empty | Matches expected                          |
| 2   | Mobile                   | `"12345"`                                                        | "Invalid Mobile Number format" (optional field, but checked if filled)     | Matches expected                          |
| 3   | Email                    | `"not-an-email"`                                                 | "Invalid Email format" (optional field, but checked if filled)             | Matches expected                          |
| 4   | Username                 | Same username as an existing sub admin                           | "Username already exists"                                                  | Matches expected                          |
| 5   | Name                     | Same full name as an existing sub admin                          | "Full name already exists"                                                 | Matches expected                          |
| 6   | Name                     | Symbols-only, e.g. `"###"`                                       | Should be rejected                                                         | **Accepted with no validation — DEF-007** |
| 7   | Access grid              | Check "Add" or "Edit" for a screen without checking "View" first | "View" auto-checks itself                                                  | Matches expected (dependency works)       |
| 8   | Access grid              | Uncheck "View" after Add/Edit were checked                       | Add/Edit auto-clear                                                        | Matches expected (dependency works)       |

---

## 5. GST / Tax Settings

### Positive

| #   | GST Rate | GSTIN           | HSN/SAC Code | Split Type                | Expected                          |
| --- | -------- | --------------- | ------------ | ------------------------- | --------------------------------- |
| 1   | 9        | 33AAAAA0000A1Z5 | 999692       | CGST + SGST (intra-state) | Saves, "Tax settings saved" toast |
| 2   | 0        | 33AAAAA0000A1Z5 | 999692       | CGST + SGST (intra-state) | Saves — 0 is a valid boundary     |
| 3   | 100      | 33AAAAA0000A1Z5 | 999692       | IGST                      | Saves — 100 is a valid boundary   |

### Negative

| #   | Field        | Test data              | Expected                                                   | Actual (confirmed)                                                                                                                  |
| --- | ------------ | ---------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | GST Rate     | `""` (empty)           | "required" error                                           | Matches expected                                                                                                                    |
| 2   | GST Rate     | `101` (over 100)       | "Must be between 0 and 100"                                | Matches expected                                                                                                                    |
| 3   | GST Rate     | `-1` (negative)        | "Must be between 0 and 100"                                | Matches expected                                                                                                                    |
| 4   | GSTIN        | `"invalid-gstin"`      | "Enter a valid 15-character GSTIN, e.g. 33AAAAA0000A1Z5"   | Matches expected                                                                                                                    |
| 5   | HSN/SAC Code | `"!!!"` (symbols only) | Should be rejected, consistent with GSTIN's own validation | **Accepted and saved with no validation — DEF-010. This value feeds the GST Reports filing summary, so has real compliance impact** |

---

## Notes for whoever runs these by hand

- Every "Matches expected" row above is current, confirmed app behavior as of 11 Dec 2026 — not
  assumed. A bolded **Actual** cell means the row reproduces a real, already-logged defect; it's
  included here so a manual pass naturally re-confirms (or catches a regression/fix in) each one.
- Re-running identical Name/Username values will trip the app's own duplicate checks — that's
  expected, not a bug, once you've created a record once. Use the Mobile field to vary records
  instead of retyping a new Name each time.
- If you find a new negative case not listed here, check `docs/qa-reports/dev/defects.json`
  first — it may already be tracked — and ask to have it added either there or to this file.
