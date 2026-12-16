/**
 * Step 2 of regenerating docs/qa-reports/super-admin: turns scripts/qa-report/.cache/results-flat.json
 * into testcases.json (Test ID, module, test data, expected/actual result, priority, severity,
 * defect links) and copies each test's final-state screenshot into docs/qa-reports/super-admin/screenshots.
 *
 * IMPORTANT: the META table below is hand-authored per test (test data, expected result,
 * priority/severity, and any known-defect override). When you add a new test to a spec file,
 * add a matching entry here keyed by "<spec file path>::<test title, @tag included>" BEFORE
 * running this script — it exits with an error listing exactly which key is missing.
 *
 * Usage: node scripts/qa-report/2-build-testcases.js
 * Requires: scripts/qa-report/.cache/results-flat.json (run 1-parse-results.js first)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const CACHE = path.join(__dirname, '.cache', 'results-flat.json');
// QA_REPORT_ENV selects which report directory to (re)build — 'super-admin' (QA env, default) or
// 'dev' (the dev env report). Pass QA_REPORT_ENV=dev when regenerating the dev report.
const REPORT_ENV = process.env.QA_REPORT_ENV || 'super-admin';
const REPORT_DIR = path.join(ROOT, 'docs', 'qa-reports', REPORT_ENV);
const SCREENSHOTS_DIR = path.join(REPORT_DIR, 'screenshots');

if (!fs.existsSync(CACHE)) {
  console.error('Missing scripts/qa-report/.cache/results-flat.json — run 1-parse-results.js first.');
  process.exit(1);
}

const rows = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
const functional = rows.filter((r) => r.file !== 'global.setup.ts' && r.file !== 'global.teardown.ts');
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

// file -> {code, name}. Add an entry here when a new spec file is added.
const MODULES = {
  'auth\\login.spec.ts': { code: 'AUTH', name: 'Login / Authentication' },
  'super-admin\\dashboard.spec.ts': { code: 'DASH', name: 'Dashboard' },
  'super-admin\\devices.spec.ts': { code: 'DEV', name: 'Devices' },
  'super-admin\\employees.spec.ts': { code: 'EMP', name: 'Employees' },
  'super-admin\\events.spec.ts': { code: 'EVT', name: 'Events' },
  'super-admin\\counter-ticket-issuance.spec.ts': { code: 'CTR', name: 'Counter (Web)' },
  'super-admin\\gate-entries.spec.ts': { code: 'GATE', name: 'Gate Entries' },
  'super-admin\\reports.spec.ts': { code: 'RPT', name: 'Reports' },
  'super-admin\\settlements.spec.ts': { code: 'SET', name: 'Settlements' },
  'super-admin\\audit-log.spec.ts': { code: 'AUDIT', name: 'Audit Log' },
  'super-admin\\sub-admins.spec.ts': { code: 'SUB', name: 'Sub Admins' },
  'super-admin\\tax-settings.spec.ts': { code: 'TAX', name: 'GST / Tax Settings' },
  'sub-admin\\dashboard.spec.ts': { code: 'SUBDASH', name: 'Dashboard (Sub Admin)' },
  'sub-admin\\devices.spec.ts': { code: 'SUBDEV', name: 'Devices (Sub Admin)' },
  'sub-admin\\employees.spec.ts': { code: 'SUBEMP', name: 'Employees (Sub Admin)' },
  'sub-admin\\events.spec.ts': { code: 'SUBEVT', name: 'Events (Sub Admin)' },
  'sub-admin\\gate-entries.spec.ts': { code: 'SUBGATE', name: 'Gate Entries (Sub Admin)' },
  'sub-admin\\payment-lookup.spec.ts': { code: 'SUBPAY', name: 'Payment Lookup (Sub Admin)' },
  'sub-admin\\reports.spec.ts': { code: 'SUBRPT', name: 'Reports (Sub Admin)' },
  'sub-admin\\settlements.spec.ts': { code: 'SUBSET', name: 'Settlements (Sub Admin)' },
  'sub-admin\\tax-settings.spec.ts': { code: 'SUBTAX', name: 'GST / Tax Settings (Sub Admin)' },
  'public\\shop.spec.ts': { code: 'PUBSHOP', name: 'Public Shop' },
  'public\\booking.spec.ts': { code: 'PUBBOOK', name: 'Public Booking' },
  'rbac\\unauthenticated-access.spec.ts': { code: 'SECUNAUTH', name: 'Security — Unauthenticated Access' },
  'rbac\\cross-role-navigation.spec.ts': { code: 'SECCROSS', name: 'Security — Cross-Role Navigation' },
  'rbac\\access-grid-enforcement.spec.ts': { code: 'SECGRID', name: 'Security — Access Grid Enforcement' },
  'rbac\\session-token-handling.spec.ts': { code: 'SECTOKEN', name: 'Security — Session & Token Handling' },
  'rbac\\stored-xss.spec.ts': { code: 'SECXSS', name: 'Security — Stored XSS' },
};

// "<file>::<spec title>" -> hand-authored metadata. Never put a real credential in testData —
// use "••••••••" the way the existing entries do; the report gets committed to git.
const META = {
  'auth\\login.spec.ts::logs in with valid Super Admin credentials': {
    testData: 'Username: admin / Password: ••••••••',
    expected: 'User is redirected to /sa/dashboard and the "Super Admin Dashboard" heading is visible.',
    priority: 'High', severity: 'Critical',
  },
  'auth\\login.spec.ts::rejects an invalid password @regression': {
    testData: 'Username: admin / Password: wrong-password',
    expected: '"Invalid username or password" error banner is shown; user stays on /login.',
    priority: 'High', severity: 'Major',
  },
  'auth\\login.spec.ts::rejects an unknown username @regression': {
    testData: 'Username: no-such-user / Password: whatever123',
    expected: '"Invalid username or password" error banner is shown; user stays on /login.',
    priority: 'High', severity: 'Major',
  },
  'auth\\login.spec.ts::requires both username and password @regression': {
    testData: 'Username: (empty) / Password: (empty)',
    expected: 'Inline "Username is required" and "Password is required" messages are shown; no request is sent.',
    priority: 'Medium', severity: 'Minor',
  },
  'auth\\login.spec.ts::toggles password visibility @regression': {
    testData: 'Password field filled with a sample value; click the eye icon',
    expected: 'Password field type toggles from password to text and back.',
    priority: 'Low', severity: 'Minor',
  },
  'auth\\login.spec.ts::forgot password link navigates to the reset screen @regression': {
    testData: 'Click "Forgot password?" link (href=/forgot-password)',
    expected: 'User is navigated to the /forgot-password screen.',
    priority: 'Medium', severity: 'Major',
  },
  'auth\\login.spec.ts::switches the UI language to Tamil @regression': {
    testData: 'Click the "தமிழ்" language toggle',
    expected: '"தமிழ்" toggle becomes the pressed/selected option (aria-pressed=true).',
    priority: 'Low', severity: 'Minor',
  },

  "super-admin\\dashboard.spec.ts::loads with today's date range pre-filled": {
    testData: 'Navigate to /sa/dashboard as Super Admin',
    expected: "Dashboard heading is visible; From/To date filters are pre-filled with today's date.",
    priority: 'High', severity: 'Major',
  },
  'super-admin\\dashboard.spec.ts::shows all four summary tiles and the revenue charts @regression': {
    testData: 'Dashboard default view',
    expected: 'Total Revenue, Cash, Online and Tickets Issued tiles, plus the Revenue by Hour and Revenue by Counter charts and the transactions table, are all visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\dashboard.spec.ts::exposes every sidebar navigation item @regression': {
    testData: 'Dashboard default view',
    expected: 'All 12 sidebar links (Dashboard, Events, Sub Admins, Employees, Devices, GST/Tax Settings, Reports, Gate Entries, Settlements, Audit Log, Support Log, General Settings) are visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\dashboard.spec.ts::navigates to Events via the sidebar @regression': {
    testData: 'Click "Events" in the sidebar',
    expected: 'Browser navigates to /sa/events.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\dashboard.spec.ts::logs out back to the login screen': {
    testData: 'Fresh isolated login (admin / ••••••••), then Logout -> confirm "Sign Out"',
    expected: 'User is signed out and redirected to /login.',
    priority: 'High', severity: 'Critical',
  },

  'super-admin\\devices.spec.ts::loads the registered device list': {
    testData: 'Navigate to /sa/devices as Super Admin',
    expected: 'Devices heading and device table are visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\devices.spec.ts::filters the list by name or hardware ID @regression': {
    testData: 'Search: "zzz-no-such-device-zzz"',
    expected: 'Table shows a "no devices match" style empty state.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\devices.spec.ts::exposes type and status filters @regression': {
    testData: 'Devices default view',
    expected: '"Type" and "Status" filter dropdowns are visible.',
    priority: 'Low', severity: 'Minor',
  },

  'super-admin\\employees.spec.ts::loads on the Counter Employees tab by default': {
    testData: 'Navigate to /sa/employees as Super Admin',
    expected: '"Counter Employees" tab is selected by default and its table is visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::switches to the Gate Employees tab @regression': {
    testData: 'Click "Gate Employees" tab',
    expected: 'Tab becomes selected; "Create Gate Employee" button is visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::requires name, username and a strong password for a new Counter Employee @regression': {
    testData: 'Create Counter Employee dialog submitted with all fields empty',
    expected: 'Inline validation blocks submission: name, username and password strength errors are shown.',
    actualOverride: 'Validation correctly blocks submission, but the empty-name message reads "Sub admin\'s name is required" — copy-pasted from the Sub Admin form instead of an employee-specific message.',
    priority: 'Low', severity: 'Minor',
    defectId: 'DEF-002',
  },
  'super-admin\\employees.spec.ts::cancel closes the Counter Employee dialog without creating @regression': {
    testData: 'Open Create Counter Employee dialog, click Cancel',
    expected: 'Dialog closes; no employee is created.',
    priority: 'Low', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects an invalid Mobile Number format': {
    testData: 'Name/Username/Password valid, Mobile: "12345" (5 digits, not 10)',
    expected: '"Enter a valid 10-digit Indian mobile number" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects an invalid Email format': {
    testData: 'Name/Username/Password valid, Email: "not-an-email"',
    expected: '"Enter a valid email" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a duplicate username': {
    testData: 'Create 1st Counter Employee with a unique username (succeeds). Attempt a 2nd with the SAME username, different name.',
    expected: '"Username already exists" shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a duplicate full name': {
    testData: 'Create 1st Counter Employee with a unique Name (succeeds). Attempt a 2nd with the SAME Name, different username.',
    expected: '"A user named \'<name>\' already exists. Use a different name." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a duplicate mobile number': {
    testData: 'Create 1st Counter Employee with a unique Mobile Number (succeeds). Attempt a 2nd with the SAME mobile, different name/username.',
    expected: '"Mobile number <number> is already used by another user." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects an invalid Mobile Number format (Gate)': {
    testData: 'Create Gate Employee: Name/Username/Password valid, Mobile: "12345" (5 digits, not 10)',
    expected: '"Enter a valid 10-digit Indian mobile number" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects an invalid Email format (Gate)': {
    testData: 'Create Gate Employee: Name/Username/Password valid, Email: "not-an-email"',
    expected: '"Enter a valid email" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a duplicate username (Gate)': {
    testData: 'Create 1st Gate Employee with a unique username (succeeds). Attempt a 2nd Gate Employee with the SAME username, different name.',
    expected: '"Username already exists" shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a duplicate full name (Gate)': {
    testData: 'Create 1st Gate Employee with a unique Name (succeeds). Attempt a 2nd Gate Employee with the SAME Name, different username.',
    expected: '"A user named \'<name>\' already exists. Use a different name." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a duplicate mobile number (Gate)': {
    testData: 'Create 1st Gate Employee with a unique Mobile Number (succeeds). Attempt a 2nd Gate Employee with the SAME mobile, different name/username.',
    expected: '"Mobile number <number> is already used by another user." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a Gate Employee username already used by a Counter Employee': {
    testData: 'Create a Counter Employee with a unique username (succeeds). Attempt a Gate Employee with the SAME username.',
    expected: '"Username already exists" shown — confirms Counter and Gate share ONE uniqueness pool, not two separate ones.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a Gate Employee full name already used by a Counter Employee': {
    testData: 'Create a Counter Employee with a unique Name (succeeds). Attempt a Gate Employee with the SAME full name.',
    expected: '"A user named \'<name>\' already exists. Use a different name." shown — confirms the shared uniqueness pool.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::rejects a Gate Employee mobile number already used by a Counter Employee': {
    testData: 'Create a Counter Employee with a unique Mobile Number (succeeds). Attempt a Gate Employee with the SAME mobile.',
    expected: '"Mobile number <number> is already used by another user." shown — confirms the shared uniqueness pool.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::DEF-009: Name now rejects special-characters-only text': {
    testData: 'Name: "!@#$%^&*()_" (zero letters), valid Username/Password',
    expected: 'Should require at least one letter in Name.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::DEF-009: Name now rejects special-characters-only text (Gate dialog)': {
    testData: 'Create Gate Employee: Name: "!@#$%^&*()_" (zero letters), valid Username/Password',
    expected: 'Should require at least one letter in Name — confirmed independently on the Gate dialog too, same fix as the Counter dialog.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\employees.spec.ts::creates a Counter Employee end-to-end': {
    testData: 'Name/Username/Password/Mobile/Email all valid, e.g. "QA-AUTO Counter Positive <timestamp>"',
    expected: '"Counter employee <name> created." toast shown; employee appears in the Counter Employees list.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\employees.spec.ts::creates a Gate Employee end-to-end': {
    testData: 'Name/Username/Password/Mobile all valid, e.g. "QA-AUTO Gate Positive <timestamp>"',
    expected: '"Gate employee <name> created." toast shown; employee appears in the Gate Employees list.',
    priority: 'High', severity: 'Major',
  },

  'super-admin\\events.spec.ts::loads with status tabs and summary tiles': {
    testData: 'Navigate to /sa/events as Super Admin',
    expected: 'All (N) / Ongoing (N) / Upcoming (N) / Over (N) tabs are visible.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\events.spec.ts::filters the list by search term @regression': {
    testData: 'Search: "zzz-no-such-event-zzz"',
    expected: '"No events match your filters." message is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::switches between status tabs @regression': {
    testData: 'Click the "Upcoming" tab',
    expected: 'Upcoming tab becomes selected (aria-selected=true).',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::opens the Create Event wizard @regression': {
    testData: 'Click "Create Event"',
    expected: 'Navigates to /sa/events/new; "Create Event" wizard step 1 is shown.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\events.spec.ts::requires the core event-details fields before continuing': {
    testData: 'Create Event wizard step 1 submitted with all fields empty',
    expected: 'Required-field errors shown for Event Name (EN/TA), Venue, City and Start/End Date; wizard does not advance.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\events.spec.ts::rejects nameEnglish left empty while every other mandatory field is valid': {
    testData: 'Event Name (English) left empty; Event Name (Tamil), Venue (EN/TA), City (EN/TA), Start/End Date all valid',
    expected: 'Only "Event name is required" is shown; no other field\'s error appears; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects nameTamil left empty while every other mandatory field is valid': {
    testData: 'Event Name (Tamil) left empty; every other mandatory field valid',
    expected: 'Only "Tamil event name is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects venueEnglish left empty while every other mandatory field is valid': {
    testData: 'Venue (English) left empty; every other mandatory field valid',
    expected: 'Only "Venue is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects venueTamil left empty while every other mandatory field is valid': {
    testData: 'Venue (Tamil) left empty; every other mandatory field valid',
    expected: 'Only "Venue (Tamil) is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects cityEnglish left empty while every other mandatory field is valid': {
    testData: 'City (English) left empty; every other mandatory field valid',
    expected: 'Only "City is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects cityTamil left empty while every other mandatory field is valid': {
    testData: 'City (Tamil) left empty; every other mandatory field valid',
    expected: 'Only "City (Tamil) is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects startDate left empty while every other mandatory field is valid': {
    testData: 'Start Date left empty; End Date valid (20-12-2026); every other mandatory field valid',
    expected: 'Only "Start date is required" is shown — no false date-range conflict error; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects endDate left empty while every other mandatory field is valid': {
    testData: 'End Date left empty; Start Date valid (15-12-2026); every other mandatory field valid',
    expected: 'Only "End date is required" is shown — no false date-range conflict error; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects an End Date before the Start Date': {
    testData: 'Event: valid Name/Venue/City · Start Date: 20-12-2026 · End Date: 15-12-2026 (before Start Date)',
    expected: '"End date must be on or after the start date" error shown; wizard stays on step 1, nothing is created.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\events.spec.ts::requires a ticket category to have an English name before publishing': {
    testData: 'Step 3: Add Ticket Category, leave Name (English)/(Tamil) and both prices empty, click Publish Event',
    expected: '"Enter the English name of every ticket category." banner shown; Publish Event is blocked.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\events.spec.ts::cancel returns to the events list without saving': {
    testData: 'Create Event wizard, click Cancel',
    expected: 'Returns to /sa/events; no event is created.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::treats whitespace-only text fields as empty': {
    testData: 'Event Name/Venue/City (EN+TA) = "   " (3 spaces only), valid dates, click Next',
    expected: 'Same required-field messages as a truly empty submission — confirms the app trims whitespace before validating rather than treating it as a value.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects Timings End before Timings Start and a negative Max tickets per device': {
    testData: 'Timings Start: 08:00 PM · Timings End: 10:00 AM (before Start) · Max tickets per device: -5',
    expected: '"End time must be after the start time" and "Enter a whole number of 1 or more" both shown together; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects a second counter employee with an already-used mobile number': {
    testData: 'Add 1st Counter Employee with a mobile number (succeeds). Add a 2nd with the SAME mobile number, different name/username.',
    expected: '"Mobile number <number> is already used by another user." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects a second counter employee with an already-used full name': {
    testData: 'Add 1st Counter Employee named "QA <LastName>" (succeeds). Add a 2nd with the SAME First+Last Name, different username/mobile.',
    expected: '"A user named \'QA <LastName>\' already exists. Use a different name." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects a non-empty but badly-formatted password and mobile number': {
    testData: 'Counter Employee: valid First/Last Name/Username, Password: "password" (no uppercase/number/special char), Mobile Number: "12345" (5 digits)',
    expected: 'Same complexity/format messages as leaving those fields empty — confirms real format validation, not just a required check.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects a negative weekday price (zero itself is valid)': {
    testData: 'Ticket Category "Adult": Base Price Mon–Fri = -50, Base Price Sat–Sun = 0, click Publish Event',
    expected: '"Enter both prices (0 or more) for Adult." shown; publish blocked. Zero on its own is a valid price — the browser empties the negative value before the app ever sees it.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects a weekday price over the 10000 maximum': {
    testData: 'Ticket Category "Adult": Base Price Mon–Fri = 99999 (field max is 10000), Base Price Sat–Sun = 100, click Publish Event',
    expected: '"Must be 10000 or less" shown; publish blocked.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::rejects two ticket categories sharing the same English name': {
    testData: 'Two Ticket Categories both named "Adult" (English name), different Tamil names/prices, click Publish Event',
    expected: '"Adult is added twice." shown; publish blocked.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::DEF-004: Event Name/Venue/City now reject special-characters-only text': {
    testData: 'Event Name/Venue/City (EN+TA) = "!@#$%^&*()", valid dates, click Next',
    expected: 'Should require at least one letter — special-characters-only text is not a meaningful name/venue/city.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::DEF-005: Employee First/Last Name now reject special-characters-only text': {
    testData: 'Counter Employee: First Name "!@#$%", Last Name "&*()_+", Username "user!@#name", valid Password/Mobile',
    expected: 'Should require at least one letter in First/Last Name — confirmed live via the same character-stripping mechanism as the standalone Employees page (DEF-009), not a dedicated message.',
    priority: 'Low', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::DEF-006: Ticket Category Name now rejects special-characters-only text': {
    testData: 'Ticket Category Name (English) = "!@#$%", valid prices, click Publish Event',
    expected: 'Should require at least one letter — special-characters-only text is not a meaningful category name.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\events.spec.ts::creates an event with only the required fields (no ticket categories)': {
    testData: 'Event: "QA-AUTO Event Minimal <timestamp>" · Venue/City: QA Test Hall, Chennai · Dates: today+10 to today+15 (computed, not a fixed calendar date — keeps the event Upcoming/deletable regardless of when the suite runs) · Employees left empty (auto-filled — now mandatory to leave step 2) · Ticket Pricing left empty (optional)',
    expected: 'Wizard publishes the event, redirects to its detail page, shows a "created with" success toast; event is deleted immediately afterward to clean up.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\events.spec.ts::creates an event with a ticket category end-to-end': {
    testData: 'Event: "QA-AUTO Event Create <timestamp>" · Venue: QA Test Hall, Chennai · Dates: today+10 to today+15 (computed) · Employees left empty (auto-filled — now mandatory) · Ticket Category: Adult, ₹100 (Mon–Fri) / ₹150 (Sat–Sun)',
    expected: 'Wizard publishes the event, redirects to its detail page (/sa/events/{id}), shows a "created with 1 ticket categories and 0 staff" success toast and the event name as the page heading.',
    priority: 'High', severity: 'Critical',
  },
  'super-admin\\events.spec.ts::positive: basic info, employees and multiple ticket categories': {
    testData: 'Event: "QA-AUTO Event Complete <timestamp>" · 1 Counter + 1 Gate Employee added · 3 Ticket Categories (Adult/Child/Student) with distinct Mon–Fri/Sat–Sun prices',
    expected: 'Event publishes; success toast reads "created with 3 ticket categories and 2 staff."; event is deleted and both employees deactivated afterward to clean up.',
    priority: 'High', severity: 'Critical',
  },
  'super-admin\\events.spec.ts::negative: invalid data is rejected at every step': {
    testData: 'One continuous wizard session: step 1 submitted empty, then with a reversed date range, corrected and advanced; step 2 submitted with an empty employee; step 3 ticket category with no name, attempt Publish',
    expected: 'Each step shows its correct validation message in sequence; the wizard never reaches the detail page at any point — nothing is ever created.',
    priority: 'High', severity: 'Major',
  },

  'super-admin\\counter-ticket-issuance.spec.ts::complete flow: event -> 5 ticket categories -> Counter sale -> Reports/GST/Audit Log/Employees/Devices all agree @demo @write': {
    testData: 'Publish an event (today, 10 AM-11:59 PM, 2 staff, 5 ticket categories: Adult/Child/Student/Senior/Foreigner); log in as the new Counter employee at /counter/issue (same /login page as every role — no separate device URL needed for the web variant); start shift with ₹0 opening cash; sell 2 Adult + 1 Child for Cash (₹250.00, CGST ₹19.07 + SGST ₹19.07 at the configured 18% rate)',
    expected: 'Ticket is issued (TTF-... number shown), appears in the Counter\'s own Ticket History for ₹250.00/Cash, and the same sale is independently visible from Super Admin in all of: the event\'s live stats, Reports > Transactions, the GST breakdown on that row, and the Audit Log\'s permanent "Ticket Sold" entry. The Counter employee is deactivated afterward to clean up.',
    priority: 'High', severity: 'Critical',
  },

  // Confirmed live 2026-12-16: Gate Entries moved to the same report-style layout as every
  // other Reports tab (Date range picker + Event filter + Reset/Apply Filters, tabs instead of
  // section headings) — the old standalone Today/Yesterday/This Week buttons and From/To date
  // fields are gone; the 3 presets now live inside the Date range picker's own popover.
  'super-admin\\gate-entries.spec.ts::loads with the Date range picker and summary tiles': {
    testData: 'Navigate to /sa/reports/gate-entries as Super Admin',
    expected: 'Date range picker and the Persons admitted / Scans / Rejected / Most common reason tiles are visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\gate-entries.spec.ts::exposes the By day, By gate employee and Scans tabs @regression': {
    testData: 'Gate Entries default view',
    expected: '"By day", "By gate employee" and "Scans" tabs are visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\gate-entries.spec.ts::switches to the Yesterday quick range @regression': {
    testData: 'Open the Date range picker, click "Yesterday", Done, then Apply Filters',
    expected: 'The Date range input\'s value changes from today\'s date; the "Yesterday" preset shows a pressed/selected state (aria-pressed=true).',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\gate-entries.spec.ts::switches to the This Week quick range @regression': {
    testData: 'Open the Date range picker, click "This Week", Done, then Apply Filters',
    expected: 'The Date range input\'s value changes from today\'s date to a "D MMM – D MMM YYYY" range; the "This Week" preset shows a pressed/selected state (aria-pressed=true).',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\gate-entries.spec.ts::exposes the event filter @regression': {
    testData: 'Gate Entries default view',
    expected: '"Event" filter dropdown is visible.',
    priority: 'Low', severity: 'Minor',
  },

  'super-admin\\reports.spec.ts::loads on the Transactions tab by default': {
    testData: 'Navigate to /sa/reports as Super Admin',
    expected: '"Transactions" tab is selected by default; its heading and search box are visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\reports.spec.ts::switches to Counter Reports @regression': {
    testData: 'Click "Counter Reports" tab',
    expected: 'Tab becomes selected; "Counter Reports" heading is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\reports.spec.ts::switches to GST Reports @regression': {
    testData: 'Click "GST Reports" tab',
    expected: 'Tab becomes selected; "GST Reports" heading is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\reports.spec.ts::switches to Shift Reports @regression': {
    testData: 'Click "Shift Reports" tab',
    expected: 'Tab becomes selected; "Shift Reports" heading is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\reports.spec.ts::switches to Employee Reports @regression': {
    testData: 'Click "Employee Reports" tab',
    expected: 'Tab becomes selected; "Employee Reports" heading is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\reports.spec.ts::exposes the shared date range and event filters on every tab @regression': {
    testData: 'Switch across Counter/Employee/GST/Shift Reports tabs',
    expected: 'Date range, Event filter, Reset and Apply Filters controls are visible on every tab.',
    priority: 'Low', severity: 'Minor',
  },
  'super-admin\\reports.spec.ts::Transactions-only filters (Sales, Gateway, Status) are visible @regression': {
    testData: 'Load Transactions tab (default) as Super Admin',
    expected: 'Sales, Gateway and Status filter dropdowns are visible — specific to this tab, not shared with Counter/Employee/GST/Shift Reports.',
    priority: 'Low', severity: 'Minor',
  },
  'super-admin\\reports.spec.ts::DEF-019: search box does not narrow Transactions to a real, matching ticket number': {
    testData: 'Publish a 1-category event, sell 1 Adult ticket via the Web Counter, then type that exact ticket number into Reports > Transactions search box',
    expected: 'Table narrows to the 1 row matching the ticket number.',
    priority: 'High', severity: 'Major',
    actualOverride: 'FAILS — confirmed live: typing a real, currently-visible ticket number (or any correct substring of it) never narrows the table; it keeps showing every transaction for the day. Only a deliberately non-matching nonsense string correctly returns 0 rows. See DEF-019.',
    defectId: 'DEF-019',
  },
  'super-admin\\reports.spec.ts::Event filter narrows Transactions to exactly one freshly-created sale, and Reset clears it': {
    testData: 'Publish a 1-category event, sell 1 Adult ticket via the Web Counter, select that event in the Event filter + Apply Filters, then click Reset',
    expected: 'Table and "Total Tickets Sold" tile narrow to exactly this 1 sale after Apply Filters; Reset reverts the Event filter to "All Events" and clears the search box.',
    priority: 'High', severity: 'Minor',
  },

  'super-admin\\settlements.spec.ts::loads on Settlement reports with the fetch action and existing reports visible': {
    testData: 'Navigate to /sa/settlements as Super Admin',
    expected: '"Settlement reports" tab is selected by default; "Fetch from bank" button, Settlement date/Bank-Gateway/Has rows filters, and the reports table are all visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\settlements.spec.ts::switches to Unsettled payments with its filters and exports @regression': {
    testData: 'Click "Unsettled payments" tab',
    expected: 'Tab becomes selected; Sale date/Status/Source/Gateway filters, search box, Overdue-only toggle, and Excel/CSV export buttons are all visible; Status defaults to "Pending".',
    priority: 'Medium', severity: 'Minor',
  },

  'super-admin\\audit-log.spec.ts::loads with its filters, export actions, and a populated table': {
    testData: 'Navigate to /sa/audit-log as Super Admin',
    expected: 'Date range, Action and User filters, search box, export action, and a non-empty table of audit entries are all visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\audit-log.spec.ts::the "Login" filter chip narrows both the table and the Action dropdown @regression': {
    testData: 'Select "Login" from the Action filter',
    expected: 'Table narrows to only Login entries; Action dropdown reflects "Login" as selected.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\audit-log.spec.ts::searching narrows the table to matching entries @regression': {
    testData: 'Type a matching term into the Audit Log search box',
    expected: 'A server-side request fires (confirmed via page.waitForResponse against an /audit GET) and the table narrows to matching entries only.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\audit-log.spec.ts::opening an entry shows its full detail and the immutability notice @regression': {
    testData: 'Click a row in the Audit Log table',
    expected: 'A detail dialog opens showing the full entry and a notice that the audit trail is immutable.',
    priority: 'Medium', severity: 'Minor',
  },

  'super-admin\\sub-admins.spec.ts::loads the list': {
    testData: 'Navigate to /sa/sub-admins as Super Admin',
    expected: 'Sub Admins heading and table are visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::filters the list by search term @regression': {
    testData: 'Search: "zzz-no-such-sub-admin-zzz"',
    expected: 'Table shows a "no sub admins match" style empty state.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::requires name, username and password before creating @regression': {
    testData: 'Create Sub Admin dialog submitted with all fields empty',
    expected: '"Name is required", "Username is required" and the password complexity message are all shown.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\sub-admins.spec.ts::cancel closes the dialog without creating @regression': {
    testData: 'Open Create Sub Admin dialog, click Cancel',
    expected: 'Dialog closes; no sub admin is created.',
    priority: 'Low', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::rejects an invalid Mobile Number format': {
    testData: 'Name/Username/Password valid, Mobile: "12345" (5 digits, not 10)',
    expected: '"Enter a valid 10-digit Indian mobile number" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::rejects an invalid Email format': {
    testData: 'Name/Username/Password valid, Email: "not-an-email"',
    expected: '"Enter a valid email" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::rejects a duplicate username': {
    testData: 'Create 1st sub admin with a unique username (succeeds). Attempt a 2nd with the SAME username, different name.',
    expected: '"Username already exists" shown (both inline and as a toast); 2nd account is not created.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::rejects a duplicate full name': {
    testData: 'Create 1st sub admin with a unique Name (succeeds). Attempt a 2nd with the SAME Name, different username.',
    expected: '"A user named \'<name>\' already exists. Use a different name." shown; 2nd account is not created.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::DEF-007: Name now rejects special-characters-only text': {
    testData: 'Name: "!@#$%^&*()_" (zero letters), valid Username/Password',
    expected: 'Should require at least one letter in Name.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::unchecking View also clears Add and Edit on that screen': {
    testData: 'Access grid, Events row (default: View+Add+Edit all checked) — uncheck View',
    expected: 'Add and Edit also become unchecked on that row — View is a prerequisite for Add/Edit.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::checking Add while View is off turns View back on': {
    testData: 'Access grid, Events row with View/Add/Edit all off — check Add',
    expected: 'View also becomes checked — the dependency is enforced in both directions.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::DEF-008: "Select all" bulk-toggles every permission in the grid': {
    testData: 'Create Sub Admin dialog\'s Access grid (opens with every checkbox already ticked from the default template)',
    expected: 'A bulk "Select all" control should exist to quickly grant or revoke every permission at once.',
    priority: 'Low', severity: 'Minor',
  },
  'super-admin\\sub-admins.spec.ts::creates a sub admin with custom access and zero access alike': {
    testData: 'Name/Username/Password/Mobile/Email all valid; Ticket Categories View unchecked; Gate staff Add/Edit unchecked (View kept)',
    expected: 'Account is created; success toast shown; account appears in the list with the customized Access selections saved.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\sub-admins.spec.ts::requires at least one Access permission before creating': {
    testData: 'Name/Username/Password valid; every Access checkbox cleared before submitting',
    expected: '"Tick at least one screen this Sub Admin can open." is shown and the dialog stays open — confirmed live 2026-12-15 this is now blocked (previously allowed: a zero-permission account used to be a valid starting point, since access can be changed later via the Access button).',
    priority: 'Medium', severity: 'Minor',
  },

  'super-admin\\tax-settings.spec.ts::loads the current settings': {
    testData: 'Navigate to /sa/tax-settings as Super Admin',
    expected: 'GST Rate, GSTIN and HSN/SAC Code fields are populated with the stored values.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\tax-settings.spec.ts::exposes the split type selector @regression': {
    testData: 'Tax Settings default view',
    expected: 'Split Type selector is visible; GST Enabled switch is on. (Pricing Mode selector no longer asserted — confirmed removed by an app deployment, see HANDOFF.md.)',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\tax-settings.spec.ts::rejects an invalid GSTIN format without saving @regression': {
    testData: 'GSTIN = "INVALID123", click Save Settings',
    expected: '"Enter a valid 15-character GSTIN, e.g. 33AAAAA0000A1Z5" shown; settings are not saved.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\tax-settings.spec.ts::GST Enabled off disables GST Rate and Split Type': {
    testData: 'Toggle "GST Enabled" off (never saved)',
    expected: 'GST Rate and Split Type fields both become disabled.',
    priority: 'Low', severity: 'Minor',
  },
  'super-admin\\tax-settings.spec.ts::GST Rate change persists after save and reload': {
    testData: 'Change GST Rate to a different valid value (e.g. 12 or 15), Save, reload the page',
    expected: 'The new value is still shown after reload — confirms the Save action genuinely persists (not just a client-side success message). Original value restored afterward via afterEach.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\tax-settings.spec.ts::GST Rate boundary 0 is valid and saves': {
    testData: 'GST Rate (%) = 0, Save',
    expected: '0 is a valid boundary value (inclusive) and saves successfully, confirmed after reload. Restored afterward.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\tax-settings.spec.ts::GST Rate boundary 100 is valid and saves': {
    testData: 'GST Rate (%) = 100, Save',
    expected: '100 is a valid boundary value (inclusive) and saves successfully, confirmed after reload. Restored afterward.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\tax-settings.spec.ts::Split Type has only one option (CGST + SGST), no way to switch to IGST': {
    testData: 'Open the Split Type dropdown and inspect its options',
    expected: 'Confirmed live 2026-12-15: only "CGST + SGST (intra-state)" is offered — "IGST" is no longer available at all. Previously both options existed and could be toggled between (and persisted after save/reload); there is nothing left to change or persist now.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\tax-settings.spec.ts::DEF-010: HSN/SAC Code now filters to digits-only and validates the length': {
    testData: 'HSN / SAC Code = "!!!" then "abc123" then "123456"',
    expected: 'Non-digit characters should be filtered, and the final value should be validated for a plausible numeric format (4, 6 or 8 digits), same as GSTIN is validated.',
    priority: 'Medium', severity: 'Minor',
  },
  'super-admin\\tax-settings.spec.ts::Taxable + CGST + SGST + IGST + Round-off equals Total, and CGST+SGST matches the configured rate': {
    testData: 'Read-only: Reports > GST Reports tab, current live settings (GST Rate 18%, CGST+SGST split, Round-off on)',
    expected: 'Taxable Value + CGST + SGST + IGST + Round-off = Total (within float tolerance), and CGST+SGST together ≈ the configured GST Rate % of the taxable value.',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\tax-settings.spec.ts::rejects a GST rate outside 0-100 without saving @regression': {
    testData: 'GST Rate (%) = 150, click Save Settings',
    expected: '"Must be between 0 and 100" error shown; settings are not saved (page stays on /sa/tax-settings, no persisted change).',
    priority: 'High', severity: 'Major',
  },
  'super-admin\\tax-settings.spec.ts::requires a GST rate when the field is cleared @regression': {
    testData: 'GST Rate (%) cleared to empty, click Save Settings',
    expected: '"Must be between 0 and 100" error shown; settings are not saved.',
    priority: 'High', severity: 'Major',
  },

  'sub-admin\\dashboard.spec.ts::loads at its own /sub/dashboard route': {
    testData: 'Log in as Sub Admin (qa_sub_admin), navigate to /sub/dashboard',
    expected: 'URL is /sub/dashboard and the Total Revenue tile is visible.',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\dashboard.spec.ts::DEF-011: dashboard heading now correctly reads "Sub Admin Dashboard"': {
    testData: 'Log in as Sub Admin, view the dashboard heading',
    expected: 'Heading should identify this as the Sub Admin\'s own dashboard, e.g. "Sub Admin Dashboard".',
    priority: 'Low', severity: 'Minor',
  },
  'sub-admin\\dashboard.spec.ts::sidebar hides Super-Admin-only sections': {
    testData: 'Log in as Sub Admin, inspect the sidebar',
    expected: 'Sub Admins, Audit Log and General Settings links are not present (Super-Admin-only sections).',
    priority: 'High', severity: 'Major',
  },
  // Devices became Super-Admin-only on 11 Dec 2026, and Payment Lookup's sidebar link was
  // hidden on 14 Dec 2026 (both confirmed live) — neither is granted to this account anymore.
  'sub-admin\\dashboard.spec.ts::sidebar exposes the modules granted to this account': {
    testData: 'Log in as Sub Admin (default Access template: Dashboard/Events/Employees/Reports/Gate/Tax Settings/Settlements)',
    expected: 'Each granted module\'s sidebar link is visible; Devices and Payment Lookup links are absent.',
    priority: 'High', severity: 'Major',
  },

  // Devices became a Super-Admin-only screen as of 11 Dec 2026 (confirmed live) — no Sub Admin
  // device list exists anymore to filter, so the 2 tests that used to cover its filters were
  // removed rather than rewritten against nothing (see tests/super-admin/devices.spec.ts for
  // that coverage instead).
  'sub-admin\\devices.spec.ts::/sub/devices redirects away instead of showing a device list': {
    testData: 'Navigate to /sub/devices as Sub Admin',
    expected: 'Redirected away (to the Sub Admin\'s own dashboard) — no Devices heading or table rendered.',
    priority: 'Medium', severity: 'Minor',
  },

  'sub-admin\\employees.spec.ts::loads on the Counter Employees tab by default': {
    testData: 'Navigate to /sub/employees as Sub Admin',
    expected: '"Counter Employees" tab is selected by default and its table is visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::switches to the Gate Employees tab @regression': {
    testData: 'Click "Gate Employees" tab',
    expected: 'Tab becomes selected; "Create Gate Employee" button is visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::requires name, username and a strong password for a new Counter Employee @regression': {
    testData: 'Create Counter Employee dialog submitted with all fields empty',
    expected: 'Inline validation blocks submission: name, username and password strength errors are shown.',
    priority: 'Low', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::cancel closes the Counter Employee dialog without creating @regression': {
    testData: 'Open Create Counter Employee dialog, click Cancel',
    expected: 'Dialog closes; no employee is created.',
    priority: 'Low', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects an invalid Mobile Number format': {
    testData: 'Name/Username/Password valid, Mobile: "12345" (5 digits, not 10)',
    expected: '"Enter a valid 10-digit Indian mobile number" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects an invalid Email format': {
    testData: 'Name/Username/Password valid, Email: "not-an-email"',
    expected: '"Enter a valid email" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a duplicate username': {
    testData: 'Create 1st Counter Employee with a unique username (succeeds). Attempt a 2nd with the SAME username, different name.',
    expected: '"Username already exists" shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a duplicate full name': {
    testData: 'Create 1st Counter Employee with a unique Name (succeeds). Attempt a 2nd with the SAME Name, different username.',
    expected: '"A user named \'<name>\' already exists. Use a different name." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a duplicate mobile number': {
    testData: 'Create 1st Counter Employee with a unique Mobile Number (succeeds). Attempt a 2nd with the SAME mobile, different name/username.',
    expected: '"Mobile number <number> is already used by another user." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects an invalid Mobile Number format (Gate)': {
    testData: 'Create Gate Employee: Name/Username/Password valid, Mobile: "12345" (5 digits, not 10)',
    expected: '"Enter a valid 10-digit Indian mobile number" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects an invalid Email format (Gate)': {
    testData: 'Create Gate Employee: Name/Username/Password valid, Email: "not-an-email"',
    expected: '"Enter a valid email" shown; dialog stays open.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a duplicate username (Gate)': {
    testData: 'Create 1st Gate Employee with a unique username (succeeds). Attempt a 2nd Gate Employee with the SAME username, different name.',
    expected: '"Username already exists" shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a duplicate full name (Gate)': {
    testData: 'Create 1st Gate Employee with a unique Name (succeeds). Attempt a 2nd Gate Employee with the SAME Name, different username.',
    expected: '"A user named \'<name>\' already exists. Use a different name." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a duplicate mobile number (Gate)': {
    testData: 'Create 1st Gate Employee with a unique Mobile Number (succeeds). Attempt a 2nd Gate Employee with the SAME mobile, different name/username.',
    expected: '"Mobile number <number> is already used by another user." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a Gate Employee username already used by a Counter Employee': {
    testData: 'Create a Counter Employee with a unique username (succeeds). Attempt a Gate Employee with the SAME username.',
    expected: '"Username already exists" shown — confirms Counter and Gate share ONE uniqueness pool, not two separate ones.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a Gate Employee full name already used by a Counter Employee': {
    testData: 'Create a Counter Employee with a unique Name (succeeds). Attempt a Gate Employee with the SAME full name.',
    expected: '"A user named \'<name>\' already exists. Use a different name." shown — confirms the shared uniqueness pool.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::rejects a Gate Employee mobile number already used by a Counter Employee': {
    testData: 'Create a Counter Employee with a unique Mobile Number (succeeds). Attempt a Gate Employee with the SAME mobile.',
    expected: '"Mobile number <number> is already used by another user." shown — confirms the shared uniqueness pool.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::DEF-009: Name now rejects special-characters-only text': {
    testData: 'Name: "!@#$%^&*()_" (zero letters), valid Username/Password',
    expected: 'Should require at least one letter in Name.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::DEF-009: Name now rejects special-characters-only text (Gate dialog)': {
    testData: 'Create Gate Employee: Name: "!@#$%^&*()_" (zero letters), valid Username/Password',
    expected: 'Should require at least one letter in Name — confirmed independently on the Gate dialog too, same fix as the Counter dialog.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\employees.spec.ts::creates a Counter Employee end-to-end': {
    testData: 'Name/Username/Password/Mobile/Email all valid, e.g. "QA-AUTO Counter Positive <timestamp>"',
    expected: '"Counter employee <name> created." toast shown; employee appears in the Counter Employees list.',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\employees.spec.ts::creates a Gate Employee end-to-end': {
    testData: 'Name/Username/Password/Mobile all valid, e.g. "QA-AUTO Gate Positive <timestamp>"',
    expected: '"Gate employee <name> created." toast shown; employee appears in the Gate Employees list.',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\events.spec.ts::loads with status tabs': {
    testData: 'Navigate to /sub/events as Sub Admin',
    expected: 'All (N) / Ongoing (N) / Upcoming (N) tabs are visible (Over/Completed tab deliberately not checked here — see the Events known-rename difference tracked on the Super Admin side).',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\events.spec.ts::filters the list by search term @regression': {
    testData: 'Search: "zzz-no-such-event-zzz"',
    expected: '"No events match your filters." message is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::switches between status tabs @regression': {
    testData: 'Click the "Upcoming" tab',
    expected: 'Upcoming tab becomes selected (aria-selected=true).',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::opens the Create Event wizard @regression': {
    testData: 'Click "Create Event"',
    expected: 'Navigates to /sub/events/new; "Create Event" wizard step 1 is shown.',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\events.spec.ts::requires the core event-details fields before continuing': {
    testData: 'Create Event wizard step 1 submitted with all fields empty',
    expected: 'Required-field errors shown for Event Name (EN/TA), Venue, City and Start/End Date; wizard does not advance.',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\events.spec.ts::rejects nameEnglish left empty while every other mandatory field is valid': {
    testData: 'Event Name (English) left empty; Event Name (Tamil), Venue (EN/TA), City (EN/TA), Start/End Date all valid',
    expected: 'Only "Event name is required" is shown; no other field\'s error appears; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects nameTamil left empty while every other mandatory field is valid': {
    testData: 'Event Name (Tamil) left empty; every other mandatory field valid',
    expected: 'Only "Tamil event name is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects venueEnglish left empty while every other mandatory field is valid': {
    testData: 'Venue (English) left empty; every other mandatory field valid',
    expected: 'Only "Venue is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects venueTamil left empty while every other mandatory field is valid': {
    testData: 'Venue (Tamil) left empty; every other mandatory field valid',
    expected: 'Only "Venue (Tamil) is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects cityEnglish left empty while every other mandatory field is valid': {
    testData: 'City (English) left empty; every other mandatory field valid',
    expected: 'Only "City is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects cityTamil left empty while every other mandatory field is valid': {
    testData: 'City (Tamil) left empty; every other mandatory field valid',
    expected: 'Only "City (Tamil) is required" is shown; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects startDate left empty while every other mandatory field is valid': {
    testData: 'Start Date left empty; End Date valid (20-12-2026); every other mandatory field valid',
    expected: 'Only "Start date is required" is shown — no false date-range conflict error; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects endDate left empty while every other mandatory field is valid': {
    testData: 'End Date left empty; Start Date valid (15-12-2026); every other mandatory field valid',
    expected: 'Only "End date is required" is shown — no false date-range conflict error; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects an End Date before the Start Date': {
    testData: 'Event: valid Name/Venue/City · Start Date: 20-12-2026 · End Date: 15-12-2026 (before Start Date)',
    expected: '"End date must be on or after the start date" error shown; wizard stays on step 1, nothing is created.',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\events.spec.ts::requires a ticket category to have an English name before publishing': {
    testData: 'Step 3: Add Ticket Category, leave Name (English)/(Tamil) and both prices empty, click Publish Event',
    expected: '"Enter the English name of every ticket category." banner shown; Publish Event is blocked.',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\events.spec.ts::cancel returns to the events list without saving': {
    testData: 'Create Event wizard, click Cancel',
    expected: 'Returns to /sub/events; no event is created.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::treats whitespace-only text fields as empty': {
    testData: 'Event Name/Venue/City (EN+TA) = "   " (3 spaces only), valid dates, click Next',
    expected: 'Same required-field messages as a truly empty submission — confirms the app trims whitespace before validating rather than treating it as a value.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects Timings End before Timings Start and a negative Max tickets per device': {
    testData: 'Timings Start: 08:00 PM · Timings End: 10:00 AM (before Start) · Max tickets per device: -5',
    expected: '"End time must be after the start time" and "Enter a whole number of 1 or more" both shown together; wizard stays on step 1.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects a second counter employee with an already-used mobile number': {
    testData: 'Add 1st Counter Employee with a mobile number (succeeds). Add a 2nd with the SAME mobile number, different name/username.',
    expected: '"Mobile number <number> is already used by another user." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects a second counter employee with an already-used full name': {
    testData: 'Add 1st Counter Employee named "QA <LastName>" (succeeds). Add a 2nd with the SAME First+Last Name, different username/mobile.',
    expected: '"A user named \'QA <LastName>\' already exists. Use a different name." shown; 2nd employee is not added.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects a non-empty but badly-formatted password and mobile number': {
    testData: 'Counter Employee: valid First/Last Name/Username, Password: "password" (no uppercase/number/special char), Mobile Number: "12345" (5 digits)',
    expected: 'Same complexity/format messages as leaving those fields empty — confirms real format validation, not just a required check.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects a negative weekday price (zero itself is valid)': {
    testData: 'Ticket Category "Adult": Base Price Mon–Fri = -50, Base Price Sat–Sun = 0, click Publish Event',
    expected: '"Enter both prices (0 or more) for Adult." shown; publish blocked. Zero on its own is a valid price — the browser empties the negative value before the app ever sees it.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects a weekday price over the 10000 maximum': {
    testData: 'Ticket Category "Adult": Base Price Mon–Fri = 99999 (field max is 10000), Base Price Sat–Sun = 100, click Publish Event',
    expected: '"Must be 10000 or less" shown; publish blocked.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::rejects two ticket categories sharing the same English name': {
    testData: 'Two Ticket Categories both named "Adult" (English name), different Tamil names/prices, click Publish Event',
    expected: '"Adult is added twice." shown; publish blocked.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::DEF-004: Event Name/Venue/City now reject special-characters-only text': {
    testData: 'Event Name/Venue/City (EN+TA) = "!@#$%^&*()", valid dates, click Next',
    expected: 'Should require at least one letter — special-characters-only text is not a meaningful name/venue/city.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::DEF-005: Employee First/Last Name now reject special-characters-only text': {
    testData: 'Counter Employee: First Name "!@#$%", Last Name "&*()_+", Username "user!@#name", valid Password/Mobile',
    expected: 'Should require at least one letter in First/Last Name — confirmed live via the same character-stripping mechanism as the standalone Employees page (DEF-009), not a dedicated message.',
    priority: 'Low', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::DEF-006: Ticket Category Name now rejects special-characters-only text': {
    testData: 'Ticket Category Name (English) = "!@#$%", valid prices, click Publish Event',
    expected: 'Should require at least one letter — special-characters-only text is not a meaningful category name.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\events.spec.ts::creates an event with only the required fields (no ticket categories)': {
    testData: 'Event: "QA-AUTO Event Minimal <timestamp>" · Venue/City: QA Test Hall, Chennai · Dates: today+10 to today+15 (computed, not a fixed calendar date — keeps the event Upcoming/deletable regardless of when the suite runs) · Employees left empty (auto-filled — now mandatory to leave step 2) · Ticket Pricing left empty (optional)',
    expected: 'Wizard publishes the event, redirects to its detail page, shows a "created with" success toast; event is deleted immediately afterward via a Super Admin session to clean up (Sub Admin has no Delete button of its own on this page).',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\events.spec.ts::creates an event with a ticket category end-to-end': {
    testData: 'Event: "QA-AUTO Event Create <timestamp>" · Venue: QA Test Hall, Chennai · Dates: today+10 to today+15 (computed) · Employees left empty (auto-filled — now mandatory) · Ticket Category: Adult, ₹100 (Mon–Fri) / ₹150 (Sat–Sun)',
    expected: 'Wizard publishes the event, redirects to its detail page (/sub/events/{id}), shows a "created with 1 ticket categories and 0 staff" success toast and the event name as the page heading.',
    priority: 'High', severity: 'Critical',
  },
  'sub-admin\\events.spec.ts::positive: basic info, employees and multiple ticket categories': {
    testData: 'Event: "QA-AUTO Event Complete <timestamp>" · 1 Counter + 1 Gate Employee added · 3 Ticket Categories (Adult/Child/Student) with distinct Mon–Fri/Sat–Sun prices',
    expected: 'Event publishes; success toast reads "created with 3 ticket categories and 2 staff."; event is deleted via a Super Admin session (Sub Admin has no Delete button of its own) and both employees deactivated afterward to clean up.',
    priority: 'High', severity: 'Critical',
  },
  'sub-admin\\events.spec.ts::negative: invalid data is rejected at every step': {
    testData: 'One continuous wizard session: step 1 submitted empty, then with a reversed date range, corrected and advanced; step 2 submitted with an empty employee; step 3 ticket category with no name, attempt Publish',
    expected: 'Each step shows its correct validation message in sequence; the wizard never reaches the detail page at any point — nothing is ever created.',
    priority: 'High', severity: 'Major',
  },
  // Same report-style layout change as tests/super-admin/gate-entries.spec.ts (confirmed live
  // this is the identical component, just a different base path) — see that file's META header.
  'sub-admin\\gate-entries.spec.ts::loads with the Date range picker and summary tiles': {
    testData: 'Navigate to /sub/reports/gate-entries as Sub Admin',
    expected: 'Date range picker and the Persons admitted / Scans / Rejected / Most common reason tiles are visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\gate-entries.spec.ts::exposes the By day, By gate employee and Scans tabs @regression': {
    testData: 'Navigate to /sub/reports/gate-entries as Sub Admin',
    expected: '"By day", "By gate employee" and "Scans" tabs are visible.',
    priority: 'Low', severity: 'Minor',
  },
  'sub-admin\\gate-entries.spec.ts::switches to the Yesterday quick range @regression': {
    testData: 'Open the Date range picker, click "Yesterday", Done, then Apply Filters',
    expected: 'The Date range input\'s value changes from today\'s date.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\gate-entries.spec.ts::switches to the This Week quick range @regression': {
    testData: 'Open the Date range picker, click "This Week", Done, then Apply Filters',
    expected: 'The Date range input\'s value changes from today\'s date.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\gate-entries.spec.ts::exposes the event filter @regression': {
    testData: 'Navigate to /sub/reports/gate-entries as Sub Admin',
    expected: 'Event filter combobox is visible.',
    priority: 'Low', severity: 'Minor',
  },

  // Payment Lookup's sidebar link was hidden on 14 Dec 2026 and its old quick status-shortcut
  // buttons (All/Needs attention/Paid/Pending/Refund due) were removed, replaced by the Status
  // dropdown below (both confirmed live) — the page itself is still directly reachable.
  'sub-admin\\payment-lookup.spec.ts::loads with the search box visible': {
    testData: 'Navigate to /sub/payment-lookup as Sub Admin',
    expected: 'Search box is visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\payment-lookup.spec.ts::exposes channel, status and event filters @regression': {
    testData: 'Navigate to /sub/payment-lookup as Sub Admin',
    expected: 'Channel, Status, Event and Sort by filter dropdowns are visible.',
    priority: 'Low', severity: 'Minor',
  },
  'sub-admin\\payment-lookup.spec.ts::searching for a non-existent reference shows no results @regression': {
    testData: 'Search: "zzz-no-such-payment-zzz"',
    expected: '"No payment matches this search and these filters." message shown.',
    priority: 'Medium', severity: 'Minor',
  },

  'sub-admin\\reports.spec.ts::loads on the Transactions tab by default': {
    testData: 'Navigate to /sub/reports as Sub Admin',
    expected: 'Transactions tab is selected by default; search box is visible.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\reports.spec.ts::switches to Counter Reports @regression': {
    testData: 'Click the Counter Reports tab',
    expected: 'Counter Reports tab becomes selected and its heading is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\reports.spec.ts::switches to GST Reports @regression': {
    testData: 'Click the GST Reports tab',
    expected: 'GST Reports tab becomes selected and its heading is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\reports.spec.ts::switches to Shift Reports @regression': {
    testData: 'Click the Shift Reports tab',
    expected: 'Shift Reports tab becomes selected and its heading is shown.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\reports.spec.ts::exposes the shared date range and event filters on every tab @regression': {
    testData: 'Click through Counter/GST/Shift Reports tabs',
    expected: 'Date range, Event filter, Reset and Apply Filters controls are visible on every tab.',
    priority: 'Low', severity: 'Minor',
  },

  'sub-admin\\settlements.spec.ts::loads read-only on the Settlement reports tab': {
    testData: 'Navigate to /sub/settlements as Sub Admin',
    expected: 'Settlement reports tab selected by default; "View only" notice is visible (Sub Admin cannot fetch bank settlements). Confirmed live 2026-12-15: this tab was previously labeled "Settlement files".',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\settlements.spec.ts::switches to the Unsettled payments tab @regression': {
    testData: 'Click the Unsettled payments tab',
    expected: 'Unsettled payments tab becomes selected.',
    priority: 'Low', severity: 'Minor',
  },

  'sub-admin\\tax-settings.spec.ts::loads the current settings': {
    testData: 'Navigate to /sub/tax-settings as Sub Admin',
    expected: 'GST Rate, GSTIN and HSN/SAC Code fields are populated with the stored values.',
    priority: 'High', severity: 'Major',
  },
  'sub-admin\\tax-settings.spec.ts::exposes the split type selector @regression': {
    testData: 'Navigate to /sub/tax-settings as Sub Admin',
    expected: 'Split Type selector is visible; GST Enabled switch is checked.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\tax-settings.spec.ts::GST Enabled switch is disabled, consistent with the rest of the page': {
    testData: 'Navigate to /sub/tax-settings as Sub Admin',
    expected: 'The GST Enabled switch, GST Rate and Split Type fields should all be consistently disabled for a read-only page.',
    priority: 'Medium', severity: 'Minor',
  },
  'sub-admin\\tax-settings.spec.ts::DEF-012: no Save control exists, and the fields are now properly disabled': {
    testData: 'Navigate to /sub/tax-settings as Sub Admin (Access grid shows GST/Tax Settings: Edit granted)',
    expected: 'Either a Sub Admin granted Edit access should be able to save changes, or — if the module stays Super-Admin-only by design — the fields should be disabled rather than editable-looking with no way to submit.',
    priority: 'Low', severity: 'Minor',
  },

  'public\\shop.spec.ts::loads with the events listing and search box': {
    testData: 'Navigate to /shop as a guest (no login)',
    expected: '"Current & Upcoming Events" heading and the search box are visible.',
    priority: 'Medium', severity: 'Minor',
  },

  'public\\booking.spec.ts::DEF-013: a Completed event has no delete action anywhere in the admin UI': {
    testData: 'Navigate to the permanent "QA-AUTO Ended Check" fixture\'s own /sa/events/{id} page as Super Admin',
    expected: 'Super Admin should be able to delete any event they have authority over.',
    actualOverride: 'The page shows "This event has ended. Nothing can be changed." with no Delete button anywhere — confirmed by actually creating a fully-past event to test this, which left 2 permanent undeletable events in this environment.',
    priority: 'Low', severity: 'Minor',
    defectId: 'DEF-013',
  },
  'public\\booking.spec.ts::DEF-014: an Ongoing (started) event has no delete action either, only Edit': {
    testData: 'Navigate to the permanent "QA-AUTO Public Ongoing SuperAdmin" fixture\'s own /sa/events/{id} page as Super Admin',
    expected: 'Super Admin should be able to delete an Ongoing event, since it is not yet fully Completed (DEF-013).',
    actualOverride: 'The page shows "This event has started..." with only an Edit button, no Delete — confirmed by creating two Ongoing fixtures to test this, which are now permanent for the same reason as DEF-013.',
    priority: 'Low', severity: 'Minor',
    defectId: 'DEF-014',
  },
  'public\\booking.spec.ts::an ended event is not listed on the public shop and its detail page redirects away': {
    testData: 'Permanent "QA-AUTO Ended Check" fixture (fully past dates)',
    expected: 'Not listed on /shop; direct /shop/events/{id} navigation either shows a closed state or redirects — some graceful handling, not an error.',
    priority: 'Medium', severity: 'Minor',
  },
  'public\\booking.spec.ts::ongoing event (Super Admin fixture): past visit days closed, today onward open, bookable to Review & Pay': {
    testData: 'Permanent "QA-AUTO Public Ongoing SuperAdmin" fixture (Dec 8-20 2026, today Dec 11) — select an open visit day, add 2 Adult tickets',
    expected: 'Listed on shop with its own banner image; detail page Dates/Timings/Venue match exactly; calendar shows 8-10 Dec closed (past) and 11 Dec onward open; reaches Review & Pay with the correct total for 2 Adult tickets and a working payment-gateway selection.',
    priority: 'High', severity: 'Major',
  },
  'public\\booking.spec.ts::ongoing event (Sub Admin fixture): shows up identically on the public shop, bookable to Review & Pay': {
    testData: 'Permanent "QA-AUTO PERMANENT Ongoing Fixture (Sub Admin)" (Dec 8-20 2026, 12pm-8pm) — select an open visit day, add 1 Adult ticket',
    expected: 'A Sub-Admin-created event shows up on the public shop identically to a Super-Admin-created one — same banner/venue/dates behavior; reaches Review & Pay with the correct total.',
    priority: 'High', severity: 'Major',
  },
  'public\\booking.spec.ts::Super Admin: fully future dates are all open for booking': {
    testData: 'Fresh event created and published as Super Admin, Dec 20-25 2026 (fully future), with banner/description/1 Counter employee/1 Adult ticket category — deleted again immediately after assertions (safe: not yet started)',
    expected: 'The page is titled "Current & Upcoming Events" — a correctly Upcoming event should appear in that listing.',
    actualOverride: 'Not listed on /shop at all (confirmed not a timing delay — checked immediately and after several reloads) — but IS fully reachable/bookable via its own direct URL: Dates/Timings/Venue match, all 6 calendar days are open (all in the future), reaches Review & Pay with the correct total.',
    priority: 'High', severity: 'Major',
    defectId: 'DEF-015',
  },
  'public\\booking.spec.ts::Sub Admin: fully future dates are all open for booking': {
    testData: 'Fresh event created and published as Sub Admin, Dec 20-25 2026 (fully future), with banner/description/1 Counter employee/1 Adult ticket category — deleted again immediately after assertions (safe: not yet started)',
    expected: 'Same as the Super Admin upcoming test — a correctly Upcoming event should appear in the "Current & Upcoming Events" listing.',
    actualOverride: 'Same DEF-015 gap as the Super Admin upcoming test, confirming a Sub-Admin-created Upcoming event is affected identically — absent from the shop listing, but fully bookable via direct URL.',
    priority: 'High', severity: 'Major',
    defectId: 'DEF-015',
  },

  // --- Security (tests/rbac/) — UI-level RBAC and session/input-handling checks, dev only ---
  'rbac\\unauthenticated-access.spec.ts::redirects /sa/dashboard to /login when there is no session': {
    testData: 'No session (fresh browser context), navigate directly to /sa/dashboard',
    expected: 'Redirected to /login; the real page/data is never reached.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\unauthenticated-access.spec.ts::redirects /sa/events to /login when there is no session': {
    testData: 'No session, navigate directly to /sa/events',
    expected: 'Redirected to /login; the real page/data is never reached.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\unauthenticated-access.spec.ts::redirects /sa/sub-admins to /login when there is no session': {
    testData: 'No session, navigate directly to /sa/sub-admins',
    expected: 'Redirected to /login; the real page/data is never reached.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\unauthenticated-access.spec.ts::redirects /sa/employees to /login when there is no session': {
    testData: 'No session, navigate directly to /sa/employees',
    expected: 'Redirected to /login; the real page/data is never reached.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\unauthenticated-access.spec.ts::redirects /sa/tax-settings to /login when there is no session': {
    testData: 'No session, navigate directly to /sa/tax-settings',
    expected: 'Redirected to /login; the real page/data is never reached.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\unauthenticated-access.spec.ts::redirects /sub/dashboard to /login when there is no session': {
    testData: 'No session, navigate directly to /sub/dashboard',
    expected: 'Redirected to /login; the real page/data is never reached.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\unauthenticated-access.spec.ts::redirects /sub/events to /login when there is no session': {
    testData: 'No session, navigate directly to /sub/events',
    expected: 'Redirected to /login; the real page/data is never reached.',
    priority: 'High', severity: 'Critical',
  },

  'rbac\\cross-role-navigation.spec.ts::redirects /sa/dashboard to /sub/dashboard, not the real page': {
    testData: 'Logged in as Sub Admin, navigate directly to /sa/dashboard',
    expected: 'Redirected to the visitor\'s own /sub/dashboard, not the Super-Admin-only page or an error.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\cross-role-navigation.spec.ts::redirects /sa/sub-admins to /sub/dashboard, not the real page': {
    testData: 'Logged in as Sub Admin, navigate directly to /sa/sub-admins',
    expected: 'Redirected to /sub/dashboard — managing Sub Admins is always Super-Admin-exclusive.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\cross-role-navigation.spec.ts::redirects /sa/employees to /sub/dashboard, not the real page': {
    testData: 'Logged in as Sub Admin, navigate directly to /sa/employees',
    expected: 'Redirected to /sub/dashboard, not the Super Admin Employees page.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\cross-role-navigation.spec.ts::redirects /sa/tax-settings to /sub/dashboard, not the real page': {
    testData: 'Logged in as Sub Admin, navigate directly to /sa/tax-settings',
    expected: 'Redirected to /sub/dashboard, not the Super Admin Tax Settings page.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\cross-role-navigation.spec.ts::redirects /sa/devices to /sub/dashboard, not the real page': {
    testData: 'Logged in as Sub Admin, navigate directly to /sa/devices',
    expected: 'Redirected to /sub/dashboard, not the Super Admin Devices page.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\cross-role-navigation.spec.ts::redirects /sa/audit-log to /sub/dashboard, not the real page': {
    testData: 'Logged in as Sub Admin, navigate directly to /sa/audit-log',
    expected: 'Redirected to /sub/dashboard — Audit Log is not a configurable Access-grid screen, always Super-Admin-exclusive.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\cross-role-navigation.spec.ts::redirects /sub/dashboard to /sa/dashboard, not the real page': {
    testData: 'Logged in as Super Admin, navigate directly to /sub/dashboard',
    expected: 'Redirected to the visitor\'s own /sa/dashboard, not the Sub Admin page.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\cross-role-navigation.spec.ts::redirects /sub/payment-lookup to /sa/dashboard, not the real page': {
    testData: 'Logged in as Super Admin, navigate directly to /sub/payment-lookup (no Super Admin equivalent page exists)',
    expected: 'Redirected to /sa/dashboard, not the Sub-Admin-only Payment Lookup page.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\cross-role-navigation.spec.ts::redirects /sub/settlements to /sa/dashboard, not the real page': {
    testData: 'Logged in as Super Admin, navigate directly to /sub/settlements (Super Admin has its own /sa/settlements instead)',
    expected: 'Redirected to /sa/dashboard, not the Sub Admin\'s read-only Settlements page.',
    priority: 'High', severity: 'Critical',
  },

  'rbac\\access-grid-enforcement.spec.ts::cannot see Events in the sidebar or reach /sub/events directly': {
    testData: 'A fresh Sub Admin account with every Events permission left unchecked in its Access grid (Dashboard View granted, to confirm the account itself isn\'t broken)',
    expected: 'Events link hidden from the sidebar, and typing /sub/events directly redirects back to /sub/dashboard rather than rendering Events data.',
    priority: 'High', severity: 'Critical',
  },

  'rbac\\session-token-handling.spec.ts::a token captured before logout is rejected afterward, even from an unrelated session': {
    testData: 'A valid Super Admin access token, captured just before logout, replayed via a fresh browser context\'s own fetch() call to a protected API endpoint',
    expected: 'The captured token is rejected (401) once the session that issued it has logged out — logout revokes the whole token family server-side, not just the client-side session.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\session-token-handling.spec.ts::a modified signature is rejected': {
    testData: 'A valid access token with its signature segment altered (last 4 characters replaced)',
    expected: 'Rejected (401) — a tampered signature never validates.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\session-token-handling.spec.ts::a garbage value is rejected': {
    testData: 'Authorization header set to the literal string "not.a.real.token"',
    expected: 'Rejected (401).',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\session-token-handling.spec.ts::no Authorization header is rejected': {
    testData: 'A protected API call with no Authorization header at all',
    expected: 'Rejected (401).',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\session-token-handling.spec.ts::editing a Sub Admin token to claim SUPER_ADMIN is rejected (signature no longer matches)': {
    testData: 'A genuine Sub Admin token with its decoded payload\'s "role" claim edited to "SUPER_ADMIN" and re-encoded, signature left as-is (now invalid for the edited payload), replayed against a Super-Admin-exclusive endpoint',
    expected: 'The genuine (unedited) Sub Admin token is confirmed rejected (403) by the endpoint first; the edited token is then rejected outright as an invalid token (401), not merely insufficient permission — the signature check catches the tampered payload before the server ever evaluates the forged role.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\session-token-handling.spec.ts::the access token is a JWT with a bounded expiry, stored in localStorage': {
    testData: 'A genuine Super Admin access token, decoded (not a security assertion — an informational lock-in of the current architecture)',
    expected: 'A bounded expiry (confirmed: 8 hours) is present; separately, the token\'s storage location is recorded for cross-reference with DEF-018 (localStorage, not an httpOnly cookie).',
    priority: 'Medium', severity: 'Minor',
  },

  'rbac\\stored-xss.spec.ts::a script-executing payload in the Name is neutralized, not just escaped for display': {
    testData: 'Sub Admin Name = `<img src=q onerror="window.__xssFired=true">` plus a letters-only unique suffix',
    expected: 'The payload never executes as script anywhere it\'s rendered back (creation toast, Sub Admins list, post-login welcome screen).',
    actualOverride: 'Confirmed live on dev: the Name field strips every non-letter character (including this payload\'s digits, hyphen and `< > = " _ .`) before it\'s ever saved — even for a one-shot `fill()`, not just real keystrokes — so there\'s no literal HTML left to execute in the first place. No execution observed at any of the 3 checkpoints.',
    priority: 'High', severity: 'Critical',
  },
  'rbac\\stored-xss.spec.ts::a script-executing payload is neutralized before it can run': {
    testData: 'Tax Settings HSN/SAC Code = `<img src=q onerror="window.__xssFired=true">` (Super-Admin-only input)',
    expected: 'The payload never executes as script after being saved and the page reloaded.',
    actualOverride: 'Confirmed live: this field now filters to digits-only as typed (DEF-010 fix) — a payload with no digits in it at all is reduced to an empty string well before anything executable would ever be stored. No execution observed after save or reload.',
    priority: 'Medium', severity: 'Minor',
  },
};

// Dev-only META overrides — behavior confirmed to differ between QA and dev for these specific
// tests. Applied on top of META above when REPORT_ENV === 'dev', leaving the QA-env META table
// (and the super-admin report built from it) untouched.
const META_DEV_OVERRIDES = {
  'super-admin\\employees.spec.ts::requires name, username and a strong password for a new Counter Employee @regression': {
    testData: 'Create Counter Employee dialog submitted with all fields empty',
    expected: 'Inline validation blocks submission: name, username and password strength errors are shown.',
    priority: 'Low', severity: 'Minor',
    // No actualOverride/defectId here — DEF-002 (the wrong "Sub admin's name is required" message)
    // is confirmed FIXED on dev: this dialog correctly shows "Name is required" instead.
  },
};
if (REPORT_ENV === 'dev') Object.assign(META, META_DEV_OVERRIDES);

const idCounters = {};
const out = [];

for (const r of functional) {
  const mod = MODULES[r.file];
  if (!mod) {
    console.error('No MODULES entry for spec file:', r.file, '— add one to 2-build-testcases.js');
    process.exit(1);
  }
  idCounters[mod.code] = (idCounters[mod.code] || 0) + 1;
  const seq = String(idCounters[mod.code]).padStart(3, '0');
  const id = `TC-SA-${mod.code}-${seq}`;
  const key = `${r.file}::${r.specTitle}`;
  const m = META[key];
  if (!m) {
    console.error(`Missing META entry for key:\n  '${key}'\nAdd it to the META table in 2-build-testcases.js.`);
    process.exit(1);
  }

  const shotAttachment = r.attachments.find((a) => a.name === 'screenshot');
  let screenshotFile = null;
  if (shotAttachment) {
    screenshotFile = `${id}.png`;
    fs.copyFileSync(shotAttachment.path, path.join(SCREENSHOTS_DIR, screenshotFile));
  }

  const status = m.statusOverride || (r.status === 'passed' ? 'Pass' : r.status === 'skipped' ? 'Blocked' : 'Fail');

  out.push({
    id,
    module: mod.name,
    title: r.specTitle.replace(/\s*@regression\s*/, '').trim(),
    testData: m.testData,
    expected: m.expected,
    actual: m.actualOverride || 'Matches expected result.',
    status,
    priority: m.priority,
    severity: m.severity,
    durationMs: Math.round(r.duration),
    screenshot: screenshotFile,
    defectId: m.defectId || null,
  });
}

// The fixme/skipped test's screenshot is blank (the test body never ran) — not useful evidence.
const blocked = out.find((t) => t.status === 'Blocked' && t.screenshot);
if (blocked) {
  fs.unlinkSync(path.join(SCREENSHOTS_DIR, blocked.screenshot));
  blocked.screenshot = null;
}

const outPath = path.join(REPORT_DIR, 'testcases.json');

// MERGE_WITH_EXISTING=1: append this run's rows to the existing testcases.json instead of
// overwriting it — for regenerating just a subset without re-running the entire suite.
//
// REPLACE_MODULES=CODE1,CODE2: for each listed module code, drop EVERY existing row with that
// prefix (TC-SA-<CODE>-*) and replace with this run's rows for that module, which must be a
// COMPLETE run of every test in that module's source file(s), not a --grep subset. IDs are
// freshly sequential per module within a single run, so matching by id alone (the plain
// MERGE_WITH_EXISTING behavior below) silently collides with unrelated old rows that happen to
// reuse the same low numbers from a DIFFERENT run — replacing the whole module's range sidesteps
// that. Only pass a module code here when you've just run every test in its file(s) in full.
let finalOut = out;
if (process.env.MERGE_WITH_EXISTING === '1' && fs.existsSync(outPath)) {
  const existing = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  const replaceModules = (process.env.REPLACE_MODULES || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (replaceModules.length) {
    const prefixes = replaceModules.map((m) => `TC-SA-${m}-`);
    finalOut = [...existing.filter((t) => !prefixes.some((p) => t.id.startsWith(p))), ...out];
  } else {
    const newIds = new Set(out.map((t) => t.id));
    finalOut = [...existing.filter((t) => !newIds.has(t.id)), ...out];
  }
}

fs.writeFileSync(outPath, JSON.stringify(finalOut, null, 2));
console.log('Wrote', finalOut.length, 'test cases to', outPath, `(${out.length} from this run)`);
console.log('By module:', idCounters);
console.log(
  `\nNEXT: edit ${path.join(REPORT_DIR, 'defects.json')} by hand if any defect changed, then run`,
  'node scripts/qa-report/3-update-html.js and node scripts/qa-report/4-build-xlsx.js',
  '(both honor the same QA_REPORT_ENV env var)',
);
