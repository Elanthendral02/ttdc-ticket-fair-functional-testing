/**
 * Builds a standalone Excel test-data workbook for the Create Event wizard — Positive and
 * Negative complete-flow scenarios (matches tests/super-admin/events.spec.ts's
 * "Create Event wizard — complete flow @demo" describe block).
 *
 * This is independent of the QA-report pipeline in this folder (different audience: a
 * reference sheet for manually walking through / demoing the same scenarios the automation
 * covers), so it's a standalone script rather than a numbered step.
 *
 * Usage: node scripts/qa-report/build-create-event-testdata.js
 * Output: docs/qa-reports/super-admin/Create-Event-Test-Data.xlsx
 */
const ExcelJS = require('exceljs');
const path = require('path');

const COLORS = {
  headerBg: 'FF1B3A32',
  headerText: 'FFFFFFFF',
  sectionBg: 'FFE3EEEA',
  pass: 'FFE2F3E9',
  passText: 'FF1F8A5F',
  fail: 'FFF8E5E2',
  failText: 'FFB7372C',
  border: 'FFE1DBCA',
  bandLight: 'FFFFFFFF',
  bandDark: 'FFF6F4EE',
};

function fill(color) {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
}

function styleHeaderRow(row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: COLORS.headerText }, size: 10 };
    cell.fill = fill(COLORS.headerBg);
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  });
  row.height = 26;
}

function addDataRows(ws, rows, startColorIndex = 0) {
  rows.forEach((r, i) => {
    const row = ws.addRow(r);
    const band = (i + startColorIndex) % 2 === 0 ? COLORS.bandLight : COLORS.bandDark;
    row.eachCell((cell) => {
      cell.alignment = { vertical: 'top', wrapText: true };
      cell.font = { size: 10 };
      cell.border = { bottom: { style: 'hair', color: { argb: COLORS.border } } };
      cell.fill = fill(band);
    });
  });
}

function addSectionRow(ws, label, colSpan) {
  const row = ws.addRow([label]);
  row.getCell(1).font = { bold: true, size: 10.5, color: { argb: COLORS.headerBg } };
  row.getCell(1).fill = fill(COLORS.sectionBg);
  for (let c = 2; c <= colSpan; c++) row.getCell(c).fill = fill(COLORS.sectionBg);
  ws.mergeCells(row.number, 1, row.number, colSpan);
}

(async () => {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'TTDC UI Automation';
  wb.created = new Date();

  // ============================================================
  // SHEET 1 — Summary
  // ============================================================
  const sum = wb.addWorksheet('Summary', { views: [{ showGridLines: false }] });
  sum.columns = [{ width: 16 }, { width: 14 }, { width: 46 }, { width: 50 }, { width: 14 }];
  sum.mergeCells('A1:E1');
  sum.getCell('A1').value = 'Create Event — Positive & Negative Test Scenarios';
  sum.getCell('A1').font = { bold: true, size: 15, color: { argb: COLORS.headerBg } };
  sum.getRow(1).height = 26;
  sum.mergeCells('A2:E2');
  sum.getCell('A2').value =
    'App: TTDC Fair Super Admin · URL: https://demo.skeintech.com:5019/sa/events/new · Automated in tests/super-admin/events.spec.ts ("Create Event wizard — complete flow" @demo)';
  sum.getCell('A2').font = { italic: true, size: 9.5, color: { argb: 'FF52605C' } };
  sum.addRow([]);

  const summaryHeader = sum.addRow(['Test Case ID', 'Type', 'Scenario', 'Steps Covered', 'Expected Result']);
  styleHeaderRow(summaryHeader);
  sum.getColumn(1).width = 16;

  addDataRows(sum, [
    [
      'TC-CE-POS-01',
      'Positive',
      'Complete event creation — basic info, 2 employees, 3 ticket categories',
      '1. Event Details (all required fields + valid date range)\n2. Employees (1 Counter + 1 Gate, both actually added via their "+ Add ... Employee" button)\n3. Ticket Pricing (3 categories: Adult, Child, Student)\n4. Publish',
      'Event is published; success toast reads "<event name> created with 3 ticket categories and 2 staff."; detail page shows the event with Counter Employees = 1 active, Gate Employees = 1 active.',
    ],
  ]);
  addDataRows(
    sum,
    [
      [
        'TC-CE-NEG-01',
        'Negative',
        'Invalid data rejected at every step of the same wizard',
        '1. Submit step 1 empty → required-field errors\n2. Submit step 1 with End Date before Start Date → date-range error\n3. Correct the dates, proceed to step 2, submit an employee with every field empty → required-field + format errors\n4. Proceed to step 3, add a ticket category with no name, try to Publish → blocked',
        'Each step shows the correct inline/banner validation message and the wizard never advances past step 1 (date case) / never reaches the detail page (ticket-category case) — nothing is ever created.',
      ],
      [
        'TC-CE-NEG-02',
        'Negative',
        'Duplicate mobile number across employees',
        'On step 2, add one Counter Employee successfully, then attempt to add a second one reusing the same Mobile Number (different name/username)',
        '"Mobile number <number> is already used by another user." is shown; the second employee is not added. (Verified live — this is a real, system-wide uniqueness constraint, not a guess.)',
      ],
      [
        'TC-CE-NEG-03',
        'Negative',
        'Duplicate full name across employees',
        'On step 2, add one Counter Employee successfully, then attempt to add a second one reusing the same first + last name (different username/mobile)',
        '"A user named <full name> already exists. Use a different name." is shown; the second employee is not added. (Verified live.)',
      ],
      [
        'TC-CE-NEG-04',
        'Negative',
        'Whitespace-only text treated as empty',
        'On step 1, fill Event Name / Venue / City (English + Tamil) with spaces only ("   "), fill valid dates, submit',
        'Same required-field messages as a truly empty submission — the app trims whitespace before validating. (Verified live.)',
      ],
      [
        'TC-CE-NEG-05',
        'Negative',
        'Reversed Timings + negative Max tickets per device',
        'On step 1, set Timings Start = 08:00 PM and Timings End = 10:00 AM (end before start), and Max tickets per device = -5',
        '"End time must be after the start time" and "Enter a whole number of 1 or more" both shown together; step does not advance. (Verified live.)',
      ],
      [
        'TC-CE-NEG-06',
        'Negative',
        'Non-empty but badly-formatted employee password/mobile',
        'On step 2, submit a Counter Employee with Password = "password" (no upper/number/special) and Mobile Number = "12345" (5 digits) — every other field valid',
        'Same complexity/format messages as leaving those fields empty — this is real format validation, not just a required check. (Verified live.)',
      ],
      [
        'TC-CE-NEG-07',
        'Negative',
        'Ticket category price boundaries',
        'On step 3: (a) one category with weekday price -50, weekend 0, then Publish; (b) one category with weekday price 99999 (max is 10000), weekend 100, then Publish',
        '(a) "Enter both prices (0 or more) for <name>." — the browser itself empties a negative number input, so it reads as missing; zero on its own is valid. (b) "Must be 10000 or less". Neither publishes. (Verified live.)',
      ],
      [
        'TC-CE-NEG-08',
        'Negative',
        'Duplicate ticket category name',
        'On step 3, add two ticket categories both named "Adult" (English name), different Tamil names/prices, then Publish',
        '"Adult is added twice." is shown; publish is blocked. (Verified live — when combined with an over-max price on the same attempt, only the price error shows, so this was isolated with otherwise-valid prices to confirm independently.)',
      ],
      [
        'DEF-004',
        'Defect',
        'Event Name/Venue/City accept special-characters-only or digits-only text',
        'Fill Event Name/Venue/City (EN+TA) with "!@#$%^&*()" or "123456", valid dates, click Next',
        'EXPECTED a letter-required message; ACTUAL no validation error — the wizard accepts it and advances. Open defect, Minor/Medium. (Verified live.)',
      ],
      [
        'DEF-005',
        'Defect',
        'Employee First/Last Name and Username accept special-characters-only or digits-only text',
        'On step 2, add a Counter Employee with First Name "!@#$%", Last Name "&*()_+", Username "user!@#name" (or all-digits equivalents), valid Password/Mobile',
        'EXPECTED a letter-required/alphanumeric-only message; ACTUAL the employee is added with no validation error. Open defect, Minor/Low. (Verified live.)',
      ],
      [
        'DEF-006',
        'Defect',
        'Ticket Category Name accepts special-characters-only or digits-only text',
        'On step 3, add a ticket category named "!@#$%" or "12345" with valid prices, click Publish',
        'EXPECTED a letter-required message; ACTUAL the event publishes with the symbols/digits-only name. Open defect, Minor/Medium. (Verified live.)',
      ],
    ],
    1,
  );

  sum.addRow([]);
  const noteRow = sum.addRow([
    'Note: employees added during the wizard are NOT removed when the event is deleted afterward (the app\'s own delete-confirmation dialog says "Staff accounts are kept") — the positive test additionally deactivates both employees (Active → off) on the Employees screen since there is no delete action for employees, only Edit / Reset Password / Active toggle.',
  ]);
  sum.mergeCells(noteRow.number, 1, noteRow.number, 5);
  noteRow.getCell(1).font = { italic: true, size: 9, color: { argb: 'FF8C2A2A' } };
  noteRow.getCell(1).alignment = { wrapText: true, vertical: 'top' };

  // ============================================================
  // SHEET 2 — Positive form data
  // ============================================================
  const pos = wb.addWorksheet('Positive - Form Data', {
    views: [{ state: 'frozen', ySplit: 1, showGridLines: false }],
  });
  pos.columns = [
    { header: 'Step', key: 'step', width: 20 },
    { header: 'Field', key: 'field', width: 26 },
    { header: 'Test Data', key: 'data', width: 46 },
    { header: 'Notes', key: 'notes', width: 40 },
  ];
  styleHeaderRow(pos.getRow(1));

  addSectionRow(pos, 'STEP 1 — Event Details', 4);
  addDataRows(pos, [
    { step: 'Event Details', field: 'Event Name (English)', data: 'QA-AUTO Event Complete <timestamp>', notes: '<timestamp> keeps every run unique, e.g. 1796883308303' },
    { step: 'Event Details', field: 'Event Name (Tamil)', data: 'QA-AUTO Nigalvu Complete <timestamp>', notes: '' },
    { step: 'Event Details', field: 'Venue (English)', data: 'QA Test Hall', notes: '' },
    { step: 'Event Details', field: 'Venue (Tamil)', data: 'QA Test Hall TA', notes: '' },
    { step: 'Event Details', field: 'City (English)', data: 'Chennai', notes: '' },
    { step: 'Event Details', field: 'City (Tamil)', data: 'Chennai TA', notes: '' },
    { step: 'Event Details', field: 'Start Date', data: '15-12-2026', notes: 'Typed as 15122026 into the segmented date picker' },
    { step: 'Event Details', field: 'End Date', data: '20-12-2026', notes: 'Must be on/after Start Date' },
    { step: 'Event Details', field: 'Timings Start / End', data: '10:00 AM / 08:00 PM (defaults, left unchanged)', notes: 'Not overridden by the automated test' },
    { step: 'Event Details', field: 'Description / Banner / GST / Max tickets per device', data: 'Left at their defaults', notes: 'Optional fields — not required to publish; see "Manual demo extras" below if you want to show these filled in' },
  ]);

  addSectionRow(pos, 'STEP 2 — Employees', 4);
  addDataRows(
    pos,
    [
      { step: 'Add Counter Employee', field: 'Employee First Name', data: 'QA', notes: '' },
      { step: 'Add Counter Employee', field: 'Employee Last Name', data: 'Counter', notes: '' },
      { step: 'Add Counter Employee', field: 'Username', data: 'qaautocounter<timestamp>', notes: 'Truncated to 20 characters' },
      { step: 'Add Counter Employee', field: 'Password', data: 'QaAuto@12345', notes: '8+ chars, upper+lower+number+special — required by the form' },
      { step: 'Add Counter Employee', field: 'Mobile Number', data: '9001234001', notes: '10-digit Indian mobile; +91 prefix is fixed UI text' },
      { step: 'Add Gate Employee', field: 'Employee First Name', data: 'QA', notes: '' },
      { step: 'Add Gate Employee', field: 'Employee Last Name', data: 'Gate', notes: '' },
      { step: 'Add Gate Employee', field: 'Username', data: 'qaautogate<timestamp>', notes: 'Truncated to 20 characters' },
      { step: 'Add Gate Employee', field: 'Password', data: 'QaAuto@12345', notes: '' },
      { step: 'Add Gate Employee', field: 'Mobile Number', data: '9001234002', notes: '' },
    ],
    1,
  );

  addSectionRow(pos, 'STEP 3 — Ticket Pricing (3 categories via "Add Ticket Category")', 4);
  addDataRows(pos, [
    { step: 'Ticket Category 1', field: 'Name (English) / Name (Tamil)', data: 'Adult / Periyavar', notes: '' },
    { step: 'Ticket Category 1', field: 'Base Price Mon–Fri / Sat–Sun', data: '₹100 / ₹120', notes: '' },
    { step: 'Ticket Category 2', field: 'Name (English) / Name (Tamil)', data: 'Child / Kulandhai', notes: '' },
    { step: 'Ticket Category 2', field: 'Base Price Mon–Fri / Sat–Sun', data: '₹40 / ₹50', notes: '' },
    { step: 'Ticket Category 3', field: 'Name (English) / Name (Tamil)', data: 'Student / Maanavar', notes: '' },
    { step: 'Ticket Category 3', field: 'Base Price Mon–Fri / Sat–Sun', data: '₹35 / ₹45', notes: '' },
  ]);

  addSectionRow(pos, 'EXPECTED RESULT', 4);
  const posResultRow = pos.addRow({
    step: 'Publish Event',
    field: '—',
    data: 'Toast: "<event name> created with 3 ticket categories and 2 staff."',
    notes: 'Redirects to /sa/events/{id}; Counter Employees = 1 active, Gate Employees = 1 active on the detail page',
  });
  posResultRow.eachCell((c) => {
    c.fill = fill(COLORS.pass);
    c.font = { size: 10, color: { argb: COLORS.passText } };
    c.alignment = { wrapText: true, vertical: 'top' };
  });

  // ============================================================
  // SHEET 3 — Negative form data
  // ============================================================
  // Layout: one row per FORM FIELD, with up to 3 "Test Data" columns running in parallel so
  // multiple scenarios that exercise the same fields (e.g. empty vs whitespace-only, or two
  // ticket categories side by side) can be read straight across a row instead of repeating the
  // field name in a separate row per scenario. The Expected column is a single value when every
  // filled Test Data column produces the same result, or "TD1: ... · TD2: ..." when they differ.
  const neg = wb.addWorksheet('Negative - Form Data', {
    views: [{ state: 'frozen', ySplit: 1, showGridLines: false }],
  });
  neg.columns = [
    { header: 'Step', key: 'step', width: 20 },
    { header: 'Form Field', key: 'field', width: 26 },
    { header: 'Test Data 1', key: 'td1', width: 28 },
    { header: 'Test Data 2', key: 'td2', width: 28 },
    { header: 'Test Data 3', key: 'td3', width: 22 },
    { header: 'Expected Validation Message', key: 'error', width: 50 },
  ];
  styleHeaderRow(neg.getRow(1));
  const NEG_COLS = 6;

  function addNegNote(text) {
    const row = neg.addRow([text]);
    neg.mergeCells(row.number, 1, row.number, NEG_COLS);
    row.getCell(1).font = { italic: true, size: 8.5, color: { argb: 'FF52605C' } };
    row.getCell(1).alignment = { wrapText: true, vertical: 'top' };
  }

  addSectionRow(
    neg,
    'STEP 1 — Event Details: required fields — empty submission (TD1) vs whitespace-only (TD2)',
    NEG_COLS,
  );
  addDataRows(neg, [
    { step: 'Event Details', field: 'Event Name (English)', td1: '(empty)', td2: '"   " (3 spaces)', td3: '', error: 'Event name is required (same for TD1 and TD2)' },
    { step: 'Event Details', field: 'Event Name (Tamil)', td1: '(empty)', td2: '"   "', td3: '', error: 'Tamil event name is required (same for TD1 and TD2)' },
    { step: 'Event Details', field: 'Venue (English)', td1: '(empty)', td2: '"   "', td3: '', error: 'Venue is required (same for TD1 and TD2)' },
    { step: 'Event Details', field: 'Venue (Tamil)', td1: '(empty)', td2: '"   "', td3: '', error: 'Venue (Tamil) is required (same for TD1 and TD2)' },
    { step: 'Event Details', field: 'City (English)', td1: '(empty)', td2: '"   "', td3: '', error: 'City is required (same for TD1 and TD2)' },
    { step: 'Event Details', field: 'City (Tamil)', td1: '(empty)', td2: '"   "', td3: '', error: 'City (Tamil) is required (same for TD1 and TD2)' },
    { step: 'Event Details', field: 'Start Date', td1: '(empty)', td2: '15-12-2026 (valid, TD2 only)', td3: '', error: 'TD1: Start date is required · TD2: — (valid)' },
    { step: 'Event Details', field: 'End Date', td1: '(empty)', td2: '20-12-2026 (valid, TD2 only)', td3: '', error: 'TD1: End date is required · TD2: — (valid)' },
  ]);
  addNegNote(
    'Note: whitespace-only text is trimmed and treated as empty — confirmed live the app does not accept "blank-looking" text as a value, it produces the exact same required-field messages as leaving the fields truly empty.',
  );

  addSectionRow(neg, 'STEP 1 — Event Details: invalid date range (name/venue/city valid)', NEG_COLS);
  addDataRows(
    neg,
    [
      { step: 'Event Details', field: 'Start Date', td1: '20-12-2026', td2: '', td3: '', error: '—' },
      { step: 'Event Details', field: 'End Date', td1: '15-12-2026 (before Start Date)', td2: '', td3: '', error: 'End date must be on or after the start date' },
    ],
    1,
  );

  addSectionRow(
    neg,
    'STEP 1 — Event Details: reversed Timings + negative Max tickets per device',
    NEG_COLS,
  );
  addDataRows(
    neg,
    [
      { step: 'Event Details', field: 'Timings Start', td1: '08:00 PM', td2: '', td3: '', error: '—' },
      { step: 'Event Details', field: 'Timings End', td1: '10:00 AM (before Timings Start)', td2: '', td3: '', error: 'End time must be after the start time' },
      { step: 'Event Details', field: 'Max tickets per device', td1: '-5', td2: '', td3: '', error: 'Enter a whole number of 1 or more' },
    ],
    1,
  );

  addSectionRow(
    neg,
    'STEP 2 — Employees: empty submission (TD1) vs non-empty but badly-formatted (TD2)',
    NEG_COLS,
  );
  addDataRows(neg, [
    { step: 'Add Counter Employee', field: 'Employee First Name', td1: '(empty)', td2: 'QA (valid)', td3: '', error: 'TD1: First name is required · TD2: — (valid)' },
    { step: 'Add Counter Employee', field: 'Employee Last Name', td1: '(empty)', td2: 'BadFormat (valid)', td3: '', error: 'TD1: Last name is required · TD2: — (valid)' },
    { step: 'Add Counter Employee', field: 'Username', td1: '(empty)', td2: 'qabadformat<timestamp> (valid)', td3: '', error: 'TD1: Username is required · TD2: — (valid)' },
    {
      step: 'Add Counter Employee',
      field: 'Password',
      td1: '(empty)',
      td2: '"password" (no uppercase/number/special char)',
      td3: '',
      error:
        'Same message for both: Password needs at least 8 characters with an uppercase letter, a lowercase letter, a number and a special character.',
    },
    {
      step: 'Add Counter Employee',
      field: 'Mobile Number',
      td1: '(empty)',
      td2: '"12345" (5 digits, not 10)',
      td3: '',
      error: 'Same message for both: Enter a valid 10-digit Indian mobile number',
    },
  ]);
  addNegNote(
    'Note: TD2 confirms this is real format/complexity validation, not just a required-field check — a non-empty but badly-formatted Password or Mobile Number is rejected with the exact same message as leaving the field empty.',
  );

  addSectionRow(
    neg,
    'STEP 2 — Employees: uniqueness — duplicate mobile (TD1) vs duplicate full name (TD2)',
    NEG_COLS,
  );
  addDataRows(
    neg,
    [
      { step: 'Add 2nd Counter Employee', field: 'Employee First Name', td1: 'QA', td2: 'QA', td3: '', error: '—' },
      { step: 'Add 2nd Counter Employee', field: 'Employee Last Name', td1: 'DupMobileB<timestamp> (unique)', td2: 'DupName<timestamp> (reused — duplicate trigger)', td3: '', error: 'TD1: — · TD2: A user named "QA DupName<timestamp>" already exists. Use a different name.' },
      { step: 'Add 2nd Counter Employee', field: 'Username', td1: 'qadupmob2<timestamp> (unique)', td2: 'qadupname2<timestamp> (unique)', td3: '', error: '—' },
      { step: 'Add 2nd Counter Employee', field: 'Password', td1: 'QaAuto@12345 (valid)', td2: 'QaAuto@12345 (valid)', td3: '', error: '—' },
      { step: 'Add 2nd Counter Employee', field: 'Mobile Number', td1: 'Same as the 1st employee added (reused — duplicate trigger)', td2: '8-prefixed, unique', td3: '', error: 'TD1: Mobile number <number> is already used by another user. · TD2: —' },
    ],
    1,
  );
  addNegNote(
    'Note: both constraints apply across the WHOLE system, not just this event — a name/mobile already used by any existing employee (not only one added in the same session) triggers the same error. The 1st employee added successfully before the duplicate attempt is only a draft at that point: canceling the wizard discards it completely (confirmed live — it never appears in the real Employees list), so no cleanup is needed unless the event is actually published.',
  );

  addSectionRow(neg, 'STEP 3 — Ticket Pricing: category added with no name', NEG_COLS);
  addDataRows(
    neg,
    [
      { step: 'Add Ticket Category', field: 'Name (English)', td1: '(empty)', td2: '', td3: '', error: 'Enter the English name of every ticket category.' },
      { step: 'Add Ticket Category', field: 'Name (Tamil) / Prices', td1: '(left empty too)', td2: '', td3: '', error: 'Same banner — Publish Event is blocked' },
    ],
    1,
  );

  addSectionRow(
    neg,
    'STEP 3 — Ticket Pricing: price boundaries — negative/zero (TD1) vs over-max (TD2); field is type="number" min=0 max=10000 step=1',
    NEG_COLS,
  );
  addDataRows(
    neg,
    [
      { step: 'Ticket Category "Adult"', field: 'Name (English)', td1: 'Adult (valid)', td2: 'Adult (valid)', td3: '', error: '—' },
      { step: 'Ticket Category "Adult"', field: 'Base Price Mon–Fri', td1: '-50', td2: '99999 (max is 10000)', td3: '', error: 'TD1: Enter both prices (0 or more) for Adult. · TD2: Must be 10000 or less' },
      { step: 'Ticket Category "Adult"', field: 'Base Price Sat–Sun', td1: '0 (valid on its own)', td2: '100 (valid)', td3: '', error: 'TD1: same banner, triggered by the Mon–Fri field only · TD2: —' },
    ],
    1,
  );
  addNegNote(
    'Note: a negative value is rejected by the browser\'s own number input before the app ever sees it (the field ends up empty), so it is reported as a missing price rather than as "negative" — confirmed live via the field\'s raw value after typing -50. Zero is a genuinely valid price per the message\'s own "(0 or more)" wording.',
  );

  addSectionRow(
    neg,
    'STEP 3 — Ticket Pricing: duplicate category name — Category 1 (TD1) vs Category 2 (TD2)',
    NEG_COLS,
  );
  addDataRows(
    neg,
    [
      { step: 'Add Ticket Category', field: 'Name (English)', td1: 'Adult', td2: 'Adult (same English name — duplicate trigger)', td3: '', error: 'Adult is added twice.' },
      { step: 'Add Ticket Category', field: 'Name (Tamil)', td1: 'Periyavar', td2: 'Periyavar Dup', td3: '', error: '—' },
      { step: 'Add Ticket Category', field: 'Base Price Mon–Fri / Sat–Sun', td1: '100 / 120 (valid)', td2: '50 / 60 (valid)', td3: '', error: '—' },
    ],
    1,
  );
  addNegNote(
    'Note: both categories had otherwise-valid prices in this test, isolating the duplicate-name check on its own — when a price error (e.g. over-max) is also present on the same publish attempt, only the price error banner shows, which can make the duplicate-name check look untested if the two are combined.',
  );

  addSectionRow(
    neg,
    'KNOWN DEFECTS — missing character-class validation (DEF-004/005/006, see defects.json)',
    NEG_COLS,
  );
  addDataRows(
    neg,
    [
      { step: 'Event Details', field: 'Event Name / Venue / City (EN+TA)', td1: '"!@#$%^&*()" (special chars only)', td2: '"123456" (digits only)', td3: '', error: 'DEF-004 — accepted with no validation error; expected to require at least one letter' },
      { step: 'Add Counter Employee', field: 'First Name / Last Name / Username', td1: '"!@#$%" / "&*()_+" / "user!@#name"', td2: '"12345" / "67890" / "user12345"', td3: '', error: 'DEF-005 — employee added with no validation error; expected to require at least one letter / alphanumeric-only username' },
      { step: 'Add Ticket Category', field: 'Name (English)', td1: '"!@#$%" (special chars only)', td2: '"12345" (digits only)', td3: '', error: 'DEF-006 — event publishes with no validation error; expected to require at least one letter' },
    ],
    1,
  );
  addNegNote(
    'Note: these are confirmed-live findings, not scripted "reject this" tests — there is no validation error to assert because the app currently accepts the value. Automated as regression tests that lock in the CURRENT behaviour (tests/super-admin/events.spec.ts, "Create Event wizard — known defects" describe block): if the app ever adds the missing validation, those tests will start failing — that is the signal to update/close the matching defect, not a regression to undo.',
  );

  addSectionRow(neg, 'EXPECTED RESULT', NEG_COLS);
  const negResultRow = neg.addRow({
    step: 'Overall',
    field: '—',
    td1: 'Wizard never advances past the step with invalid data; never reaches the detail page',
    td2: '',
    td3: '',
    error: 'No event, employee or ticket category is ever created — nothing to clean up',
  });
  negResultRow.eachCell((c) => {
    c.fill = fill(COLORS.fail);
    c.font = { size: 10, color: { argb: COLORS.failText } };
    c.alignment = { wrapText: true, vertical: 'top' };
  });

  const outPath = path.resolve(__dirname, '..', '..', 'docs', 'qa-reports', 'super-admin', 'Create-Event-Test-Data.xlsx');
  await wb.xlsx.writeFile(outPath);
  console.log('Wrote', outPath);
})();
