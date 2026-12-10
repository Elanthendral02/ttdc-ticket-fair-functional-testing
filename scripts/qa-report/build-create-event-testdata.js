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
        'TC-CE-NEG-14',
        'Negative',
        'Each mandatory field on step 1 validated in isolation (every other field valid)',
        'For each of Event Name (EN/TA), Venue (EN/TA), City (EN/TA), Start Date, End Date: fill every OTHER mandatory field validly, leave just that one empty, click Next — 8 separate attempts',
        'Each attempt shows ONLY that field\'s own required message, nothing else, and the wizard never advances past step 1. No bug found — confirms the bundled "all empty" test (TC-CE-NEG-01) doesn\'t mask a field whose own check only fires as a side effect of others also being empty. (Verified live for all 8.)',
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
  // SHEET 3 — Negative test cases
  // ============================================================
  // Layout: one row = one test case = ONE expected result (strict 1:1, no row bundles several
  // messages together). Where a single real-world action (e.g. submitting step 1 fully empty)
  // produces several independent validation messages at once, that's still split into one row
  // per message, with a shared scenario prefix (NEG-1.1, NEG-1.2, ...) and the Test Data column
  // noting it was one combined submission — Step(s) | Test Data | Expected Result, no columns to
  // cross-reference. Matches the automated tests in tests/super-admin/events.spec.ts's
  // "Create Event wizard — negative..." describe blocks.
  const neg = wb.addWorksheet('Negative - Test Cases', {
    views: [{ state: 'frozen', ySplit: 1, showGridLines: false }],
  });
  neg.columns = [
    { header: 'Test Case', key: 'scenario', width: 34 },
    { header: 'Step(s)', key: 'step', width: 16 },
    { header: 'Test Data', key: 'data', width: 50 },
    { header: 'Expected Result', key: 'expected', width: 44 },
  ];
  styleHeaderRow(neg.getRow(1));
  const NEG_COLS = 4;

  function addNegNote(text) {
    const row = neg.addRow([text]);
    neg.mergeCells(row.number, 1, row.number, NEG_COLS);
    row.getCell(1).font = { italic: true, size: 8.5, color: { argb: 'FF52605C' } };
    row.getCell(1).alignment = { wrapText: true, vertical: 'top' };
  }

  addSectionRow(neg, 'STEP 1 — EVENT DETAILS', NEG_COLS);
  addDataRows(neg, [
    {
      scenario: 'NEG-1.1 — Event Name (English) required',
      step: 'Step 1',
      data: 'Event Name (English) left empty (every other required field was also left empty in this one submission — see NEG-1.2 to NEG-1.6). Click Next.',
      expected: 'Event name is required',
    },
    {
      scenario: 'NEG-1.2 — Event Name (Tamil) required',
      step: 'Step 1',
      data: 'Event Name (Tamil) left empty (same submission as NEG-1.1). Click Next.',
      expected: 'Tamil event name is required',
    },
    {
      scenario: 'NEG-1.3 — Venue (English) required',
      step: 'Step 1',
      data: 'Venue (English) left empty (same submission as NEG-1.1). Click Next.',
      expected: 'Venue is required',
    },
    {
      scenario: 'NEG-1.4 — City (English) required',
      step: 'Step 1',
      data: 'City (English) left empty (same submission as NEG-1.1). Click Next.',
      expected: 'City is required',
    },
    {
      scenario: 'NEG-1.5 — Start Date required',
      step: 'Step 1',
      data: 'Start Date left empty (same submission as NEG-1.1). Click Next.',
      expected: 'Start date is required',
    },
    {
      scenario: 'NEG-1.6 — End Date required',
      step: 'Step 1',
      data: 'End Date left empty (same submission as NEG-1.1). Click Next.',
      expected: 'End date is required',
    },
  ]);

  addSectionRow(
    neg,
    'STEP 1 — EVENT DETAILS: each mandatory field tested ISOLATED (every other field valid)',
    NEG_COLS,
  );
  addDataRows(
    neg,
    [
      {
        scenario: 'NEG-14.1 — Event Name (English) required, alone',
        step: 'Step 1',
        data: 'Event Name (English) left empty; Event Name (Tamil), Venue (EN/TA), City (EN/TA) and Start/End Date all valid. Click Next.',
        expected: 'Event name is required — and ONLY this message, nothing else.',
      },
      {
        scenario: 'NEG-14.2 — Event Name (Tamil) required, alone',
        step: 'Step 1',
        data: 'Event Name (Tamil) left empty; every other mandatory field valid. Click Next.',
        expected: 'Tamil event name is required — and ONLY this message.',
      },
      {
        scenario: 'NEG-14.3 — Venue (English) required, alone',
        step: 'Step 1',
        data: 'Venue (English) left empty; every other mandatory field valid. Click Next.',
        expected: 'Venue is required — and ONLY this message.',
      },
      {
        scenario: 'NEG-14.4 — Venue (Tamil) required, alone',
        step: 'Step 1',
        data: 'Venue (Tamil) left empty; every other mandatory field valid. Click Next.',
        expected: 'Venue (Tamil) is required — and ONLY this message.',
      },
      {
        scenario: 'NEG-14.5 — City (English) required, alone',
        step: 'Step 1',
        data: 'City (English) left empty; every other mandatory field valid. Click Next.',
        expected: 'City is required — and ONLY this message.',
      },
      {
        scenario: 'NEG-14.6 — City (Tamil) required, alone',
        step: 'Step 1',
        data: 'City (Tamil) left empty; every other mandatory field valid. Click Next.',
        expected: 'City (Tamil) is required — and ONLY this message.',
      },
      {
        scenario: 'NEG-14.7 — Start Date required, alone',
        step: 'Step 1',
        data: 'Start Date left empty; End Date valid (20-12-2026); every other mandatory field valid. Click Next.',
        expected: 'Start date is required — and ONLY this message (no date-range conflict error).',
      },
      {
        scenario: 'NEG-14.8 — End Date required, alone',
        step: 'Step 1',
        data: 'End Date left empty; Start Date valid (15-12-2026); every other mandatory field valid. Click Next.',
        expected: 'End date is required — and ONLY this message (no date-range conflict error).',
      },
    ],
    1,
  );
  addNegNote(
    'Note: NEG-14.1 to NEG-14.8 are the complement of NEG-1.1 to NEG-1.6 — instead of every field being empty at once, exactly ONE mandatory field is left empty per test while every other mandatory field holds a valid value. This proves each field\'s own required check works independently, rather than only firing as a side effect of other fields also being empty. Confirmed live for all 8: no bug found — each field validates correctly in isolation, with no other error appearing and no advance past step 1. Automated 1:1 in tests/super-admin/events.spec.ts as a data-driven loop ("rejects <field> left empty while every other mandatory field is valid").',
  );

  addDataRows(neg, [
    {
      scenario: 'NEG-2 — End Date before Start Date',
      step: 'Step 1',
      data: 'Name/Venue/City all valid. Start Date = 20-12-2026, End Date = 15-12-2026 (before Start Date). Click Next.',
      expected: 'End date must be on or after the start date — stays on step 1.',
    },
    {
      scenario: 'NEG-5.1 — Whitespace-only Event Name (English) treated as empty',
      step: 'Step 1',
      data: 'Event Name (English) = "   " (3 spaces). Every other name/venue/city field also whitespace-only in this one submission (see NEG-5.2 to NEG-5.6); Start/End Date valid. Click Next.',
      expected: 'Event name is required (same message as a truly empty field — confirmed the app trims whitespace before validating)',
    },
    {
      scenario: 'NEG-5.2 — Whitespace-only Event Name (Tamil) treated as empty',
      step: 'Step 1',
      data: 'Event Name (Tamil) = "   " (same submission as NEG-5.1). Click Next.',
      expected: 'Tamil event name is required',
    },
    {
      scenario: 'NEG-5.3 — Whitespace-only Venue (English) treated as empty',
      step: 'Step 1',
      data: 'Venue (English) = "   " (same submission as NEG-5.1). Click Next.',
      expected: 'Venue is required',
    },
    {
      scenario: 'NEG-5.4 — Whitespace-only Venue (Tamil) treated as empty',
      step: 'Step 1',
      data: 'Venue (Tamil) = "   " (same submission as NEG-5.1). Click Next.',
      expected: 'Venue (Tamil) is required',
    },
    {
      scenario: 'NEG-5.5 — Whitespace-only City (English) treated as empty',
      step: 'Step 1',
      data: 'City (English) = "   " (same submission as NEG-5.1). Click Next.',
      expected: 'City is required',
    },
    {
      scenario: 'NEG-5.6 — Whitespace-only City (Tamil) treated as empty',
      step: 'Step 1',
      data: 'City (Tamil) = "   " (same submission as NEG-5.1). Click Next.',
      expected: 'City (Tamil) is required',
    },
    {
      scenario: 'NEG-6.1 — Timings End before Timings Start',
      step: 'Step 1',
      data: 'Name/Venue/City/Dates valid. Timings Start = 08:00 PM, Timings End = 10:00 AM (before Start). Click Next.',
      expected: 'End time must be after the start time',
    },
    {
      scenario: 'NEG-6.2 — Negative Max tickets per device',
      step: 'Step 1',
      data: 'Max tickets per device = -5 (same submission as NEG-6.1). Click Next.',
      expected: 'Enter a whole number of 1 or more',
    },
  ]);

  addSectionRow(neg, 'STEP 2 — EMPLOYEES', NEG_COLS);
  addDataRows(
    neg,
    [
      {
        scenario: 'NEG-7 — Duplicate mobile number across employees',
        step: 'Step 2',
        data: 'Add 1st Counter Employee with a mobile number, e.g. 9123456789 — succeeds. Add a 2nd Counter Employee with a different name/username but the SAME mobile number.',
        expected: 'Mobile number 9123456789 is already used by another user. — 2nd employee is not added.',
      },
      {
        scenario: 'NEG-8 — Duplicate full name across employees',
        step: 'Step 2',
        data: 'Add 1st Counter Employee named "QA DupName123456" — succeeds. Add a 2nd Counter Employee with the SAME First+Last Name, but a different username/mobile.',
        expected: 'A user named "QA DupName123456" already exists. Use a different name. — 2nd employee is not added.',
      },
      {
        scenario: 'NEG-9.1 — Non-empty but badly-formatted Password',
        step: 'Step 2',
        data: 'Add Counter Employee: First/Last Name and Username all valid, Password = "password" (no uppercase/number/special char). Mobile Number is also badly formatted in this same submission (see NEG-9.2).',
        expected:
          'Password needs at least 8 characters with an uppercase letter, a lowercase letter, a number and a special character. (identical to the message shown for an empty Password — confirms real format validation, not just a required check)',
      },
      {
        scenario: 'NEG-9.2 — Non-empty but badly-formatted Mobile Number',
        step: 'Step 2',
        data: 'Mobile Number = "12345" (5 digits, not 10) — same submission as NEG-9.1.',
        expected:
          'Enter a valid 10-digit Indian mobile number (identical to the message shown for an empty Mobile Number — confirms real format validation)',
      },
    ],
    1,
  );
  addNegNote(
    'Note: the mobile/name uniqueness constraints (NEG-7, NEG-8) apply across the WHOLE system, not just this event. The employee added successfully before the duplicate attempt is only a draft at that point — canceling the wizard discards it completely (confirmed live, it never appears in the real Employees list), so no cleanup is needed unless the event is actually published.',
  );

  addSectionRow(neg, 'STEP 3 — TICKET PRICING', NEG_COLS);
  addDataRows(
    neg,
    [
      {
        scenario: 'NEG-3 — Ticket category with no English name',
        step: 'Step 3',
        data: 'Click "Add Ticket Category", leave Name (English)/(Tamil) and both prices empty. Click Publish Event.',
        expected: 'Enter the English name of every ticket category. — Publish Event is blocked.',
      },
      {
        scenario: 'NEG-10 — Negative price is rejected (zero itself is valid)',
        step: 'Step 3',
        data: 'Ticket Category "Adult": Base Price Mon–Fri = -50, Base Price Sat–Sun = 0 (zero on its own is a valid price). Click Publish Event.',
        expected:
          "Enter both prices (0 or more) for Adult. — the browser's own number input empties a negative value before the app ever sees it, so it reads as missing.",
      },
      {
        scenario: 'NEG-11 — Price over the 10000 maximum',
        step: 'Step 3',
        data: 'Ticket Category "Adult": Base Price Mon–Fri = 99999 (field max is 10000), Base Price Sat–Sun = 100 (valid). Click Publish Event.',
        expected: 'Must be 10000 or less',
      },
      {
        scenario: 'NEG-12 — Duplicate ticket category name',
        step: 'Step 3',
        data: 'Add Ticket Category 1 named "Adult" (valid prices). Add Ticket Category 2 also named "Adult" (different Tamil name/prices, both otherwise valid). Click Publish Event.',
        expected:
          'Adult is added twice. — publish is blocked. (When combined with a price error on the same attempt, only the price error banner shows — isolate the two to confirm this check independently.)',
      },
    ],
    1,
  );

  addSectionRow(neg, 'CANCEL / COMPOSITE', NEG_COLS);
  addDataRows(
    neg,
    [
      {
        scenario: 'NEG-4 — Cancel discards the draft',
        step: 'Any step',
        data: 'On a fresh /sa/events/new with no data entered, click Cancel.',
        expected: 'Redirects to /sa/events — nothing was saved.',
      },
      {
        scenario: 'NEG-13 — Composite: invalid data at every step (tag @demo)',
        step: 'Steps 1-3',
        data: 'One continuous wizard session: submit step 1 empty (NEG-1.x) → fix name/venue/city but use a reversed date range (NEG-2) → correct the dates and advance → submit an empty employee on step 2 → advance → add a ticket category with no name and try to Publish (NEG-3).',
        expected: 'Each step shows its correct validation message in sequence; the wizard never reaches the detail page at any point. Run on its own: npx playwright test --project=super-admin --grep @demo',
      },
    ],
    1,
  );

  addSectionRow(neg, 'KNOWN DEFECTS — missing character-class validation', NEG_COLS);
  addDataRows(
    neg,
    [
      {
        scenario: 'DEF-004 — Event Name/Venue/City accept symbols-only or digits-only text',
        step: 'Step 1',
        data: 'Event Name/Venue/City (EN+TA) = "!@#$%^&*()" (or "123456"), valid dates. Click Next.',
        expected:
          'DEFECT: no validation error — the wizard accepts it and advances to step 2. Expected to require at least one letter. See defects.json.',
      },
      {
        scenario: 'DEF-005 — Employee First/Last Name and Username accept symbols-only or digits-only text',
        step: 'Step 2',
        data: 'Add Counter Employee: First Name = "!@#$%", Last Name = "&*()_+", Username = "user!@#name" (or all-digits equivalents), valid Password/Mobile.',
        expected:
          'DEFECT: employee added with no validation error. Expected to require at least one letter / alphanumeric-only username. See defects.json.',
      },
      {
        scenario: 'DEF-006 — Ticket Category Name accepts symbols-only or digits-only text',
        step: 'Step 3',
        data: 'Add Ticket Category named "!@#$%" (or "12345") with valid prices. Click Publish Event.',
        expected: 'DEFECT: event publishes with the symbols/digits-only name, no validation error. Expected to require at least one letter. See defects.json.',
      },
    ],
    1,
  );
  addNegNote(
    'Note: these three are confirmed-live findings, not "reject this" tests — there is no validation error to assert because the app currently accepts the value. Automated as regression tests that lock in the CURRENT behaviour (tests/super-admin/events.spec.ts, "Create Event wizard — known defects" describe block): if the app ever adds the missing validation, those tests will start failing — that is the signal to update/close the matching defect, not a regression to undo.',
  );

  addSectionRow(neg, 'OVERALL EXPECTED RESULT', NEG_COLS);
  const negResultRow = neg.addRow({
    scenario: 'NEG-1 through NEG-12',
    step: 'All steps',
    data: 'The wizard never advances past a step with invalid data, and Publish Event never succeeds while any check above is failing.',
    expected: 'No event, employee or ticket category is ever created by a negative scenario — nothing to clean up.',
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
