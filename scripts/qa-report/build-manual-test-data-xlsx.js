/**
 * Builds a standalone Excel workbook of manual test data — Positive and Negative cases — for
 * Create Event, Add Counter Employee, Add Gate Employee, Add Sub Admin and GST/Tax Settings.
 * One sheet per module. Mirrors docs/Manual-Test-Data.md (same data, spreadsheet form).
 *
 * Independent of the QA-report pipeline (different audience: a reference sheet for manually
 * walking through scenarios), so it's a standalone script, same pattern as
 * build-create-event-testdata.js.
 *
 * Usage: node scripts/qa-report/build-manual-test-data-xlsx.js
 * Output: docs/Manual-Test-Data.xlsx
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

function addSectionRow(ws, label, colSpan) {
  const row = ws.addRow([label]);
  row.getCell(1).font = { bold: true, size: 11.5, color: { argb: COLORS.headerBg } };
  row.getCell(1).fill = fill(COLORS.sectionBg);
  for (let c = 2; c <= colSpan; c++) row.getCell(c).fill = fill(COLORS.sectionBg);
  ws.mergeCells(row.number, 1, row.number, colSpan);
  row.height = 20;
}

/** Adds rows; cells whose text contains "DEFECT" get flagged fail-red, everything else banded normally. */
function addDataRows(ws, rows, flagColumnIndex) {
  rows.forEach((r, i) => {
    const row = ws.addRow(r);
    const isDefect = flagColumnIndex != null && String(r[flagColumnIndex - 1] || '').includes('DEFECT');
    const band = isDefect ? COLORS.fail : i % 2 === 0 ? COLORS.bandLight : COLORS.bandDark;
    row.eachCell((cell, colNum) => {
      cell.alignment = { vertical: 'top', wrapText: true };
      cell.font = {
        size: 10,
        color: { argb: isDefect && colNum === flagColumnIndex ? COLORS.failText : 'FF171B1A' },
        bold: isDefect && colNum === flagColumnIndex,
      };
      cell.border = { bottom: { style: 'hair', color: { argb: COLORS.border } } };
      cell.fill = fill(band);
    });
  });
}

function titleBlock(ws, colSpan, title, subtitle) {
  ws.mergeCells(1, 1, 1, colSpan);
  ws.getCell(1, 1).value = title;
  ws.getCell(1, 1).font = { bold: true, size: 15, color: { argb: COLORS.headerBg } };
  ws.getRow(1).height = 26;
  ws.mergeCells(2, 1, 2, colSpan);
  ws.getCell(2, 1).value = subtitle;
  ws.getCell(2, 1).font = { italic: true, size: 9.5, color: { argb: 'FF52605C' } };
  ws.addRow([]);
}

(async () => {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'TTDC UI Automation';
  wb.created = new Date();

  // ============================================================
  // SHEET 1 — Create Event
  // ============================================================
  const evt = wb.addWorksheet('Create Event', { views: [{ showGridLines: false }] });
  const EVT_COLS = 6;
  evt.columns = [{ width: 20 }, { width: 18 }, { width: 14 }, { width: 24 }, { width: 24 }, { width: 46 }];
  titleBlock(evt, EVT_COLS, 'Create Event — Manual Test Data', 'App: TTDC Fair Super Admin · https://fts-dev.emeetify.com/sa/events/new');

  addSectionRow(evt, 'POSITIVE', EVT_COLS);
  styleHeaderRow(evt.addRow(['Event Name (EN)', 'Venue (EN)', 'City (EN)', 'Dates', 'Ticket Category / Price', 'Expected']));
  addDataRows(evt, [
    ['Chennai Winter Fair', 'YMCA Grounds', 'Chennai', '15/12/2026 – 20/12/2026, 10:00 AM–8:00 PM', 'Adult ₹50/₹70', 'Publishes; appears under "Upcoming"'],
    ['Madurai Trade Expo', 'Tamukkam Grounds', 'Madurai', '18/12/2026 – 22/12/2026, 9:00 AM–7:00 PM', 'Adult ₹60/₹80, Child ₹20/₹30', 'Publishes with both categories, both bookable'],
    ['Coimbatore Cultural Mela', 'Codissia Trade Fair Complex', 'Coimbatore', '05/01/2027 – 10/01/2027, 11:00 AM–9:00 PM', 'Adult ₹40/₹60, Senior Citizen ₹25/₹35', 'Publishes successfully'],
    ['Trichy Heritage Walk Fest', 'Srirangam Grounds', 'Trichy', '12/01/2027 – 14/01/2027, 10:00 AM–6:00 PM', 'Adult ₹30/₹45', 'Publishes successfully'],
  ]);

  evt.addRow([]);
  addSectionRow(evt, 'NEGATIVE', EVT_COLS);
  styleHeaderRow(evt.addRow(['Field(s)', 'Test data', '', 'Expected', '', 'Actual (confirmed)']));
  evt.mergeCells(evt.rowCount, 1, evt.rowCount, 1);
  addDataRows(
    evt,
    [
      ['Event Name/Venue/City', '"" (empty)', '', '"required" error, step 1 blocked', '', 'Matches expected'],
      ['Event Name/Venue/City', '"   " (whitespace only)', '', 'Treated as empty, "required" error', '', 'Matches expected'],
      ['Event Name/Venue/City (EN+TA)', '"!@#$%^&*()" (symbols only)', '', 'Should be rejected — not a meaningful name', '', 'DEFECT: accepted with no validation — DEF-004'],
      ['Event Name/Venue/City (EN+TA)', '"123456" (digits only)', '', 'Should be rejected', '', 'DEFECT: accepted with no validation — DEF-004'],
      ['Start/End Date', 'Start 20/12/2026, End 15/12/2026 (reversed)', '', '"End Date must be on or after the start date" error', '', 'Matches expected'],
      ['Timings', 'End time before Start time', '', 'Rejected', '', 'Matches expected'],
      ['Max tickets per device', '-1 (negative)', '', 'Rejected', '', 'Matches expected'],
      ['Employee step — Name/Username', '"!@#$%" / "12345"', '', 'Should be rejected', '', 'DEFECT: accepted with no validation — DEF-005'],
      ['Employee step — 2nd employee', 'Same mobile as the first employee added', '', '"Mobile number already in use" error', '', 'Matches expected'],
      ['Employee step — 2nd employee', 'Same full name as the first employee added', '', '"Name already in use" error', '', 'Matches expected'],
      ['Ticket Pricing — category name', '"!@#$%" or "12345"', '', 'Should be rejected', '', 'DEFECT: accepted, event publishes — DEF-006'],
      ['Ticket Pricing — price', '-10 (negative)', '', 'Rejected', '', 'Matches expected (0 itself is valid)'],
      ['Ticket Pricing — price', '10001 (over the 10000 max)', '', 'Rejected', '', 'Matches expected'],
      ['Ticket Pricing — two categories', 'Both named "Adult"', '', '"Duplicate category name" error', '', 'Matches expected'],
      ['Ticket Pricing — no category name', 'Leave Name blank, fill prices', '', '"required" error, publish blocked', '', 'Matches expected'],
    ],
    6,
  );

  // ============================================================
  // Shared layout for Counter/Gate Employee + Sub Admin sheets
  // ============================================================
  function buildPersonSheet(name, subtitle, positiveRows, positiveHasAccessCol, negativeRows) {
    const ws = wb.addWorksheet(name, { views: [{ showGridLines: false }] });
    const cols = positiveHasAccessCol ? 6 : 5;
    ws.columns = positiveHasAccessCol
      ? [{ width: 22 }, { width: 20 }, { width: 14 }, { width: 14 }, { width: 22 }, { width: 40 }]
      : [{ width: 22 }, { width: 20 }, { width: 14 }, { width: 14 }, { width: 46 }];
    titleBlock(ws, cols, `${name} — Manual Test Data`, subtitle);

    addSectionRow(ws, 'POSITIVE', cols);
    styleHeaderRow(
      ws.addRow(
        positiveHasAccessCol
          ? ['Name', 'Username', 'Mobile', 'Password', 'Access grid', 'Expected']
          : ['Name', 'Username', 'Mobile', 'Password', 'Expected'],
      ),
    );
    addDataRows(ws, positiveRows);

    ws.addRow([]);
    addSectionRow(ws, 'NEGATIVE', cols);
    styleHeaderRow(ws.addRow(['Field', 'Test data', '', 'Expected', ...(positiveHasAccessCol ? [''] : []), 'Actual (confirmed)']));
    addDataRows(ws, negativeRows, cols);
    return ws;
  }

  // ============================================================
  // SHEET 2 — Add Counter Employee
  // ============================================================
  const counterNeg = [
    ['Name, Username, Password', 'all empty', '', '"required" errors on Name/Username/Password', 'Matches expected'],
    ['Mobile', '"12345" (too short)', '', '"Invalid Mobile Number format"', 'Matches expected'],
    ['Email', '"not-an-email"', '', '"Invalid Email format"', 'Matches expected'],
    ['Password', '"short1!" (7 chars)', '', 'Complexity error shown', 'Matches expected'],
    ['Password', '"alllowercase1!" (no uppercase)', '', 'Complexity error shown', 'Matches expected'],
    ['Username', 'Same username as an existing active employee', '', '"Username already exists"', 'Matches expected'],
    ['Name', 'Same full name as an existing active employee', '', '"Full name already exists" (or similar)', 'Matches expected'],
    ['Name', '"###" (symbols only)', '', 'Should be rejected — not a meaningful name', 'DEFECT: accepted with no validation — DEF-009'],
  ];
  buildPersonSheet(
    'Counter Employee',
    'App: TTDC Fair Super Admin · /sa/employees · Counter Employees tab',
    [
      ['QA Counter Alpha', 'qacounteralpha', '9876543210', 'QaTest@123', 'Created, "Counter employee ... created." toast'],
      ['QA Counter Bravo', 'qacounterbravo', '9876543211', 'QaTest@123', 'Created successfully'],
      ['QA Counter Charlie', 'qacounterchar', '9876543212', 'QaTest@123', 'Created successfully'],
    ],
    false,
    counterNeg,
  );

  // ============================================================
  // SHEET 3 — Add Gate Employee
  // ============================================================
  buildPersonSheet(
    'Gate Employee',
    'App: TTDC Fair Super Admin · /sa/employees · Gate Employees tab (same dialog/validation as Counter — confirmed live)',
    [
      ['QA Gate Alpha', 'qagatealpha', '9876543220', 'QaTest@123', 'Created successfully'],
      ['QA Gate Bravo', 'qagatebravo', '9876543221', 'QaTest@123', 'Created successfully'],
    ],
    false,
    counterNeg.map((r) => [...r]), // confirmed independently on both dialogs, same results
  );

  // ============================================================
  // SHEET 4 — Add Sub Admin
  // ============================================================
  buildPersonSheet(
    'Sub Admin',
    'App: TTDC Fair Super Admin · /sa/sub-admins',
    [
      ['QA SubAdmin Alpha', 'qasubadminalpha', '9876543230', 'QaTest@123', 'Default template', 'Created successfully'],
      ['QA SubAdmin Bravo', 'qasubadminbravo', '9876543231', 'QaTest@123', 'Every permission cleared', 'Created successfully — confirmed live this is allowed, not an error'],
    ],
    true,
    [
      ['Name, Username, Password', 'all empty', '', '"required" errors — Password shows complexity message even while empty', '', 'Matches expected'],
      ['Mobile', '"12345"', '', '"Invalid Mobile Number format" (optional, but checked if filled)', '', 'Matches expected'],
      ['Email', '"not-an-email"', '', '"Invalid Email format" (optional, but checked if filled)', '', 'Matches expected'],
      ['Username', 'Same username as an existing sub admin', '', '"Username already exists"', '', 'Matches expected'],
      ['Name', 'Same full name as an existing sub admin', '', '"Full name already exists"', '', 'Matches expected'],
      ['Name', '"###" (symbols only)', '', 'Should be rejected', '', 'DEFECT: accepted with no validation — DEF-007'],
      ['Access grid', 'Check Add/Edit without checking View first', '', '"View" auto-checks itself', '', 'Matches expected (dependency works)'],
      ['Access grid', 'Uncheck View after Add/Edit were checked', '', 'Add/Edit auto-clear', '', 'Matches expected (dependency works)'],
    ],
  );

  // ============================================================
  // SHEET 5 — GST / Tax Settings
  // ============================================================
  const tax = wb.addWorksheet('GST Tax Settings', { views: [{ showGridLines: false }] });
  const TAX_COLS = 5;
  tax.columns = [{ width: 16 }, { width: 26 }, { width: 30 }, { width: 10 }, { width: 46 }];
  titleBlock(tax, TAX_COLS, 'GST / Tax Settings — Manual Test Data', 'App: TTDC Fair Super Admin · /sa/tax-settings');

  addSectionRow(tax, 'POSITIVE', TAX_COLS);
  styleHeaderRow(tax.addRow(['GST Rate', 'GSTIN', 'HSN/SAC Code', 'Split Type', 'Expected']));
  addDataRows(tax, [
    [9, '33AAAAA0000A1Z5', '999692', 'CGST+SGST', 'Saves, "Tax settings saved" toast'],
    [0, '33AAAAA0000A1Z5', '999692', 'CGST+SGST', 'Saves — 0 is a valid boundary'],
    [100, '33AAAAA0000A1Z5', '999692', 'IGST', 'Saves — 100 is a valid boundary'],
  ]);

  tax.addRow([]);
  addSectionRow(tax, 'NEGATIVE', TAX_COLS);
  styleHeaderRow(tax.addRow(['Field', 'Test data', 'Expected', '', 'Actual (confirmed)']));
  addDataRows(
    tax,
    [
      ['GST Rate', '"" (empty)', '"required" error', '', 'Matches expected'],
      ['GST Rate', '101 (over 100)', '"Must be between 0 and 100"', '', 'Matches expected'],
      ['GST Rate', '-1 (negative)', '"Must be between 0 and 100"', '', 'Matches expected'],
      ['GSTIN', '"invalid-gstin"', '"Enter a valid 15-character GSTIN, e.g. 33AAAAA0000A1Z5"', '', 'Matches expected'],
      ['HSN/SAC Code', '"!!!" (symbols only)', 'Should be rejected, consistent with GSTIN validation', '', 'DEFECT: accepted and saved, no validation — DEF-010 (feeds GST Reports filing summary — real compliance impact)'],
    ],
    5,
  );

  // ============================================================
  // SHEET 6 — Audit Log
  // ============================================================
  const audit = wb.addWorksheet('Audit Log', { views: [{ showGridLines: false }] });
  const AUDIT_COLS = 3;
  audit.columns = [{ width: 46 }, { width: 50 }, { width: 50 }];
  titleBlock(audit, AUDIT_COLS, 'Audit Log — Manual Test Data', 'App: TTDC Fair Super Admin · /sa/audit-log (Super Admin only)');

  addSectionRow(audit, 'POSITIVE', AUDIT_COLS);
  styleHeaderRow(audit.addRow(['Steps', 'Expected', '']));
  addDataRows(audit, [
    ['Go to /sa/audit-log', 'Table is populated; filters, Export CSV/Excel are visible', ''],
    ['Click the "Login" Action chip', 'Table narrows to Login entries only; Action dropdown shows "Login" as selected', ''],
    ['Type a real ticket number into Search', 'Table narrows to entries referencing that ticket (e.g. "Ticket Sold")', ''],
    ['Click any row', 'Detail dialog opens: Action, Entry ID + timestamp, User, Entity, Details, retention notice', ''],
    ['Click "Copy Entry ID" in the detail dialog', "Entry's UUID is copied", ''],
    ['Click "Export CSV" / "Export Excel"', 'File downloads, matching the currently filtered rows', ''],
    ['Create a Sub Admin/Employee with a planted <img onerror> name (see DEF-005/009), find their entry here', 'Markup renders as literal escaped text, not executed — 4th independent XSS checkpoint', ''],
  ]);

  audit.addRow([]);
  addSectionRow(audit, 'NEGATIVE', AUDIT_COLS);
  styleHeaderRow(audit.addRow(['Steps', 'Expected', 'Actual (confirmed)']));
  addDataRows(
    audit,
    [
      ['As a Sub Admin, look at the sidebar', 'No "Audit Log" link anywhere', 'Matches expected'],
      ['As a Sub Admin, navigate directly to /sa/audit-log or /sub/audit-log', 'Redirected to /sub/dashboard — not even a read-only view', 'Matches expected'],
      ['Search for a plain nonsense string, e.g. "zzz-no-such-entry-zzz"', 'Table shows 0 rows / an empty state, no error', 'Matches expected — "No entries match your filters."'],
      ['Search a SQL-injection-style string, e.g. \' OR 1=1 --', 'Treated as a literal search term — no error, no data leak, correctly matches nothing', 'Matches expected — confirmed via the numeric summary, not just a row count'],
      ['Search an extremely long string (3000+ characters)', 'No crash/truncation error; correctly matches nothing', 'Matches expected — page stays stable'],
      ['Filter by an Action + User + Event combination that matches nothing', 'Empty result, not an error page', 'Matches expected'],
      ['Filter down to 0 matching rows, then look at Export CSV/Export Excel', 'Buttons should be disabled (nothing meaningful to export)', 'Matches expected — both disabled when the filtered set is empty'],
      ['Look for an Edit or Delete action on any row', 'None exists anywhere — read-only by design', 'Matches expected'],
    ],
    3,
  );

  // ============================================================
  // SHEET 7 — Support Log
  // ============================================================
  const support = wb.addWorksheet('Support Log', { views: [{ showGridLines: false }] });
  const SUPPORT_COLS = 3;
  support.columns = [{ width: 46 }, { width: 50 }, { width: 50 }];
  titleBlock(
    support,
    SUPPORT_COLS,
    'Support Log — Manual Test Data',
    'App: TTDC Fair Super Admin · /sa/support-log (Super Admin only) — a raw server/API request log, not a business-action trail like Audit Log',
  );

  addSectionRow(support, 'POSITIVE', SUPPORT_COLS);
  styleHeaderRow(support.addRow(['Steps', 'Expected', '']));
  addDataRows(support, [
    ['Go to /sa/support-log', 'Loads populated, defaulted to "Last 1 hour" / "All areas"', ''],
    ['Click the "Login" category chip', 'Table narrows to Login-area requests; Area dropdown updates to "Login" (confirmed: 427 -> 48 entries)', ''],
    ['Click "Export CSV" / "Export Excel"', 'File downloads', ''],
    ['Open an entry', 'Shows the full detail the server logged for that request', ''],
    ['Perform any search here, then check Audit Log afterward', 'A "Server Log Searched" entry appears in the Audit Log — this screen is itself audited', ''],
  ]);

  support.addRow([]);
  addSectionRow(support, 'NEGATIVE', SUPPORT_COLS);
  styleHeaderRow(support.addRow(['Steps', 'Expected', 'Actual (confirmed)']));
  addDataRows(
    support,
    [
      ['As a Sub Admin, look at the sidebar', 'No "Support Log" link anywhere', 'Matches expected'],
      ['As a Sub Admin, navigate directly to /sa/support-log', 'Redirected away (same pattern as Audit Log)', 'Matches expected'],
      ['Search a known ticket number, or real text visibly present in several rows, e.g. "audit logs"', 'Entry count should narrow to just the matching requests', 'DEF-020 (Not a Bug, per team direction): entry count never changes — 437 before and after typing "audit logs" (real keystrokes, 3s settle)'],
      ['Search a plain nonsense string, e.g. "zzz-no-such-entry-zzz"', '0 matching entries', 'DEF-020 (Not a Bug): count stays at the full unfiltered total'],
      ['Search a SQL-injection-style string, e.g. \' OR 1=1 --', 'No error, correctly matches nothing', 'No crash (safe); also DEF-020 (Not a Bug): does not filter'],
      ['Search an extremely long string (3000+ characters)', 'No crash; correctly matches nothing', 'No crash (safe); also DEF-020 (Not a Bug): does not filter'],
      ['Apply the "Login" chip, then ALSO type a non-matching search term', 'Should narrow further than the chip alone', 'Stays at the chip-only count (48) — search adds nothing, consistent with DEF-020 (Not a Bug)'],
      ['Toggle "Only problems" during a period with no failed requests', 'Empty result, not an error state', 'Not independently re-verified this session — dev traffic is mostly 200 OK, a genuine failure may be hard to find on demand'],
    ],
    3,
  );

  // ============================================================
  // SHEET 8 — Gate Ticket Scanner (Android app — NOT reachable via this website/automation)
  // ============================================================
  const gate = wb.addWorksheet('Gate Scanner (Android)', { views: [{ showGridLines: false }] });
  const GATE_COLS = 2;
  gate.columns = [{ width: 60 }, { width: 60 }];
  titleBlock(
    gate,
    GATE_COLS,
    'Gate Ticket Scanner — Manual Test Data (UNVERIFIED)',
    'Confirmed live 2026-12-16: Gate Employees have NO web scanning UI at all — logging in via the shared /login redirects to /gate-app, which only says ' +
      '"Gate employees scan tickets on the TTDC gate app on the Android phone. There is nothing to do on this website." ' +
      'Scanning is a native Android app feature, out of reach of this website/automation. Every row below is written from standard QR-admission expectations, NOT confirmed against the real app — run on the actual device and report back real findings.',
  );

  addSectionRow(gate, 'ABOUT YOUR "TICKET NOT PRINTED" SCENARIO', GATE_COLS);
  const noteRow = gate.addRow([
    'There is no physical receipt printer in this dev environment, so every ticket sold here ends up "not printed" in the literal sense — that is expected, not a defect.',
    'What matters for scanning is whether the ticket was confirmed/issued in the system (a "Ticket Sold" row in the Audit Log with a real TTF-... number) — that is what the QR encodes and what the scanner checks, not whether paper came out of a printer. Your existing unprinted ticket should be valid to scan.',
  ]);
  noteRow.eachCell((cell) => {
    cell.alignment = { vertical: 'top', wrapText: true };
    cell.font = { size: 10, italic: true };
  });
  gate.addRow([]);

  addSectionRow(gate, 'POSITIVE (run on the Android device)', GATE_COLS);
  styleHeaderRow(gate.addRow(['Steps', 'Expected']));
  addDataRows(gate, [
    ["Log in on the Android app with a valid Gate Employee's username/password, assigned to today's running event", 'Login succeeds, app reaches its scanning screen'],
    ["Scan the QR code of a real, confirmed-but-unprinted ticket for today's event", 'Clear "Admitted" / success state; shows ticket details (category, event)'],
    ['Immediately after, check Super Admin/Sub Admin Gate Entries report for that event', '"Persons admitted" / "Scans" counts increase by 1'],
    ['Check the Audit Log around the same timestamp', 'A scan/admission-related entry exists for that ticket'],
    ['Scan a second, different valid ticket for the same event', 'Also admitted successfully'],
  ]);

  gate.addRow([]);
  addSectionRow(gate, 'NEGATIVE (run on the Android device)', GATE_COLS);
  styleHeaderRow(gate.addRow(['Steps', 'Expected']));
  addDataRows(gate, [
    ['Scan the exact same ticket a second time', 'Rejected — "Already scanned" / duplicate message, not silently re-admitted'],
    ['Scan a valid ticket belonging to a DIFFERENT event than this device/employee is assigned to', 'Rejected — "wrong event" or similar, not admitted'],
    ["Scan a ticket whose visit date isn't today (if the event supports date-specific visit days)", 'Rejected as out-of-date'],
    ['Scan an invalid/garbled QR code (not a real ticket at all)', 'Clear error shown — no crash, no false "Admitted"'],
    ['Deactivate this Gate Employee from Super Admin > Employees, then try logging in again', 'Login rejected'],
    ["Scan a valid ticket for an event that hasn't started yet, or has already ended", "Rejected outside the event's valid day window"],
  ]);

  const outPath = path.resolve(__dirname, '..', '..', 'docs', 'Manual-Test-Data.xlsx');
  await wb.xlsx.writeFile(outPath);
  console.log('Wrote', outPath);
})();
