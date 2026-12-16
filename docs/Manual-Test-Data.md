# Manual Test Data — Positive & Negative

Reference data for manually exercising the TTDC Fair Ticketing System's Super Admin portal
(`https://fts-dev.emeetify.com`). Every "expected" result below is what the app **should** do;
where that differs from what it **actually** does today, the row says so and links the defect
(`DEF-00N`) already logged in `docs/qa-reports/dev/defects.json` — these aren't guesses, they're
confirmed live. The one exception is Section 8 (Gate Ticket Scanner), which lives on a separate
Android app this document's author can't reach — see that section's own note.

> **Known app quirk — read first:** the **Name** and **Username** fields on the Create Counter
> Employee, Create Gate Employee, and Add Sub Admin forms silently strip every digit (`0-9`),
> hyphen (`-`), and the characters `< > = " _ .` as you type — confirmed with real keystrokes. A
> name like `QA-Test 123` becomes `QATest ` with no warning. So:
>
> - All **Name**/**Username** values below are letters-only on purpose. Use the **Mobile** field
>   (digits are unaffected there) to tell records apart instead of a numeric suffix.
> - If you want to manually retest the "accepts digits/symbols with no validation" defects
>   (DEF-004/005/006/007/009) on an Employee or Sub Admin name, typing pure digits will just
>   produce an _empty_ field (checked: `"12345"` → `""`), which gives a misleading "required field"
>   error instead of the real symptom. Use the **Event Name/Venue/City** fields instead — they are
>   NOT affected by this stripping bug, so DEF-004 is reliably reproducible there.
> - **Confirmed to hold even for non-keystroke input** (`tests/rbac/stored-xss.spec.ts`,
>   on this dev environment): setting the field's value in one shot via Playwright's `fill()` —
>   which dispatches a single `input` event rather than a key event per character — still strips
>   it the same way, and the already-stripped value is what's sent in the create request (checked
>   live by capturing the network call). A planted `<img src=q onerror="...">` is reduced to inert
>   text before it's ever submitted, so there's nothing left to execute anywhere it's rendered
>   back. (Note: an earlier version of this note claimed the filter was keystroke-only and
>   bypassable via `fill()` — that was observed on the QA environment, a different build; it does
>   not reproduce here on dev.)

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

## 6. Audit Log

`/sa/audit-log` — **Super Admin only** (confirmed live: no sidebar link for Sub Admin, and
navigating directly to either `/sa/audit-log` or `/sub/audit-log` while logged in as a Sub Admin
redirects to `/sub/dashboard`). Its own subtitle: "Full, tamper-proof history of every
state-changing action. Entries cannot be edited or deleted." Every write action elsewhere in the
app (logins, Employee/Sub Admin create & deactivate, Tax Settings changes, ticket sales, etc.)
appears here as a row.

Filters: Search box (`Search ticket no, user, entity…`), User / Action / Event dropdowns, a Date
field, and quick Action chips (All / Login / Ticket Sold / Shift Closed / Reprint / Price Change /
Settings Change — these drive the same Action dropdown, not a separate facet). Export CSV / Export
Excel. Clicking a row opens a detail dialog: Action, entry UUID + timestamp, User, Entity, Details,
a fixed retention notice ("This entry is immutable and retained for 8 years."), Copy Entry ID,
Close.

### Positive

| #   | Steps                                                                                                                            | Expected                                                                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Go to `/sa/audit-log`                                                                                                            | Table is populated; filters, Export CSV/Excel are visible                                                                                                                                 |
| 2   | Click the "Login" Action chip                                                                                                    | Table narrows to Login entries only; Action dropdown shows "Login" as selected                                                                                                            |
| 3   | Type a real ticket number into Search                                                                                            | Table narrows to the entries that reference that ticket (e.g. "Ticket Sold")                                                                                                              |
| 4   | Click any row                                                                                                                    | Detail dialog opens with Action, Entry ID + timestamp, User, Entity, Details, retention notice                                                                                            |
| 5   | In the detail dialog, click "Copy Entry ID"                                                                                      | Entry's UUID is copied (paste somewhere to confirm)                                                                                                                                       |
| 6   | Click "Export CSV" / "Export Excel"                                                                                              | File downloads, matching the currently filtered rows                                                                                                                                      |
| 7   | Create a Sub Admin or Employee whose name contains `<img src=q onerror=...>` (see DEF-005/009 above), then find their entry here | The planted markup renders as literal escaped text in Entity/Details, not executed — confirms this is a 4th independent checkpoint alongside the Sub Admins list and login welcome screen |

### Negative

| #   | Steps                                                                    | Expected                                                                             | Actual (confirmed)                                                                                                      |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| 1   | As a Sub Admin, look at the sidebar                                      | No "Audit Log" link anywhere                                                         | Matches expected                                                                                                        |
| 2   | As a Sub Admin, navigate directly to `/sa/audit-log` or `/sub/audit-log` | Redirected to `/sub/dashboard` — not even a read-only view                           | Matches expected                                                                                                        |
| 3   | Search for a plain nonsense string, e.g. `"zzz-no-such-entry-zzz"`       | Table shows 0 rows / an empty state, no error                                        | Matches expected — "No entries match your filters."                                                                     |
| 4   | Search a SQL-injection-style string, e.g. `' OR 1=1 --`                  | Treated as a literal search term — no error, no data leak, correctly matches nothing | Matches expected — "No entries match your filters.", confirmed via the page's own numeric summary, not just a row count |
| 5   | Search an extremely long string (3000+ characters)                       | No crash/truncation error; correctly matches nothing                                 | Matches expected — same "No entries match" result, page stays stable                                                    |
| 6   | Filter by an Action + User + Event combination that matches nothing      | Empty result, not an error page                                                      | Matches expected                                                                                                        |
| 7   | Filter down to 0 matching rows, then look at Export CSV/Export Excel     | Buttons should be disabled (nothing meaningful to export)                            | Matches expected — both buttons are disabled when the filtered set is empty                                             |
| 8   | Look for an Edit or Delete action on any row                             | None exists anywhere in the UI — read-only by design                                 | Matches expected                                                                                                        |

---

## 7. Support Log

`/sa/support-log` — **Super Admin only** (same restriction as Audit Log — confirmed via the Sub
Admin sidebar listing, which has neither link). This is a different, lower-level feature than
Audit Log: it's a raw **server/API request log** for debugging support issues, not a business
action trail. Its own description (confirmed live): _"Everything the server did, newest first:
every request (who, what, the result) and what failed, with the message the user saw. Opens on the
last hour. Search by request id, order or booking id, ticket number, username or text; open an
entry for everything the server logged about it. From the server log (CloudWatch, kept a few
days); every search is recorded in the Audit Log."_

Table columns: Time, Result (HTTP status), Area, What happened, Who, Reference. Filters: Search
box, an Area dropdown (default "All areas"), a time-range dropdown (default "Last 1 hour"), quick
category chips (All / Payment / Booking / Ticket / Event / Login / POS device — same underlying
Area filter as the dropdown), an "Only problems" toggle, and Export CSV / Export Excel.

### Positive

| #   | Steps                                                   | Expected                                                                                                                          |
| --- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Go to `/sa/support-log`                                 | Loads populated, defaulted to "Last 1 hour" / "All areas"                                                                         |
| 2   | Click the "Login" category chip                         | Table narrows to Login-area requests; Area dropdown updates to "Login" (confirmed live: entry count dropped from 427 to 48)       |
| 3   | Click "Export CSV" / "Export Excel"                     | File downloads                                                                                                                    |
| 4   | Open an entry                                           | Shows the full detail the server logged for that request                                                                          |
| 5   | Perform any search here, then check Audit Log afterward | A corresponding "Server Log Searched" entry appears in the Audit Log (confirmed live) — this screen's own usage is itself audited |

### Negative

| #   | Steps                                                                                                                                                       | Expected                                                         | Actual (confirmed)                                                                                                                                                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | As a Sub Admin, look at the sidebar                                                                                                                         | No "Support Log" link anywhere                                   | Matches expected                                                                                                                                                                                                                                                                      |
| 2   | As a Sub Admin, navigate directly to `/sa/support-log`                                                                                                      | Redirected away (same pattern as Audit Log)                      | Matches expected                                                                                                                                                                                                                                                                      |
| 3   | Search a known ticket number, or any other real text visibly present in several rows (e.g. `"audit logs"`, which appears in many "Opened: audit logs" rows) | The entry count should narrow to just the matching requests      | [DEF-020](docs/qa-reports/dev/defects.json) (**Not a Bug** — accepted per team direction): the entry count never changes. Confirmed with real per-character typing + a 3s settle wait: 437 entries before and after typing `"audit logs"` — identical count, down to the exact number |
| 4   | Search a plain nonsense string, e.g. `"zzz-no-such-entry-zzz"`                                                                                              | 0 matching entries                                               | Same DEF-020 (Not a Bug) — entry count stays at the full unfiltered total instead of dropping to 0                                                                                                                                                                                    |
| 5   | Search a SQL-injection-style string, e.g. `' OR 1=1 --`                                                                                                     | No error, no data leak, correctly matches nothing                | No crash/error (safe); also DEF-020 (Not a Bug) — doesn't filter either                                                                                                                                                                                                               |
| 6   | Search an extremely long string (3000+ characters)                                                                                                          | No crash; correctly matches nothing                              | No crash (safe); also DEF-020 (Not a Bug) — doesn't filter                                                                                                                                                                                                                            |
| 7   | Apply the "Login" category chip, then ALSO type a plainly non-matching search term                                                                          | Should narrow further than the chip alone (both filters combine) | Stays at the chip-only count (48) — the search term adds nothing, consistent with DEF-020 (Not a Bug): only the category chips/Area dropdown actually filter, Search does not                                                                                                         |
| 8   | Toggle "Only problems" during a period with no failed requests                                                                                              | Empty result, not an error state                                 | Not independently re-verified this session — dev traffic is mostly 200 OK, a genuine failure may be hard to find on demand                                                                                                                                                            |

---

## 8. Gate Ticket Scanner — Android app only, cannot be tested via the website

**Important finding, confirmed live 2026-12-16:** Gate Employees have **no web-based scanning UI
at all**. Logging in as a Gate Employee through the shared `/login` page (same login screen as
every other role) redirects to `/gate-app`, which shows only: _"Gate employees scan tickets on the
TTDC gate app on the Android phone. There is nothing to do on this website."_ and a Logout button
— nothing else. Scanning is exclusively a native Android app feature, entirely separate from the
Super Admin / Sub Admin website this whole test suite (and this document's other sections) covers.

**This means the steps below cannot be verified by me, through a browser, at all** — they have to
be run by hand on the actual Android device (or an emulator) running the real TTDC Gate app.
They're written from standard QR-admission-system expectations, not confirmed against this app's
real implementation — treat every "Expected" below as **unverified** until someone runs it on the
device and reports back what actually happened, so this doc (and `docs/qa-reports/dev/defects.json`
if anything's wrong) can be updated with real findings.

> **About your "ticket not printed" scenario:** that's expected, not a defect, in this dev
> environment — there's no physical receipt printer attached, so every ticket sold here ends up
> "not printed" in the literal sense. What matters for scanning is whether the ticket was
> **confirmed/issued** in the system (i.e. a "Ticket Sold" row exists in the Audit Log with a real
> `TTF-...` number) — that's what the QR code encodes and what the scanner checks, not whether
> paper came out of a printer. So your existing unprinted ticket should be perfectly valid to
> scan.

### Positive (run on the Android device)

| #   | Steps                                                                                                       | Expected                                                                            |
| --- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | Log in on the Android app with a valid Gate Employee's username/password, assigned to today's running event | Login succeeds, app reaches its scanning screen                                     |
| 2   | Scan the QR code of a real, confirmed-but-unprinted ticket for today's event (your existing scenario)       | Clear "Admitted" / success state; shows ticket details (category, event)            |
| 3   | Immediately after, check Super Admin/Sub Admin's Gate Entries report for that event                         | "Persons admitted" / "Scans" counts increase by 1, matching the scan just performed |
| 4   | Check the Audit Log around the same timestamp                                                               | A scan/admission-related entry exists for that ticket                               |
| 5   | Scan a second, different valid ticket for the same event                                                    | Also admitted successfully                                                          |

### Negative (run on the Android device)

| #   | Steps                                                                                                      | Expected                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1   | Scan the exact same ticket a second time                                                                   | Rejected — a clear "Already scanned" / duplicate message, not silently re-admitted |
| 2   | Scan a valid ticket that belongs to a **different** event than the one this device/employee is assigned to | Rejected — "wrong event" or similar, not admitted                                  |
| 3   | Scan a ticket whose visit date isn't today (if the event supports date-specific visit days)                | Rejected as out-of-date                                                            |
| 4   | Scan an invalid/garbled QR code (not a real ticket at all)                                                 | Clear error shown — no crash, and definitely no false "Admitted"                   |
| 5   | Deactivate this Gate Employee from Super Admin > Employees, then try logging in again on the Android app   | Login rejected                                                                     |
| 6   | Scan a valid ticket for an event that hasn't started yet, or has already ended                             | Rejected outside the event's valid day window                                      |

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
