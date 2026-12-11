/**
 * Step 4: builds docs/qa-reports/super-admin/Super-Admin-Test-Data.xlsx (Summary / Test Cases /
 * Defect Log sheets) from the current testcases.json and defects.json.
 *
 * Usage: node scripts/qa-report/4-build-xlsx.js
 * Requires: npm install (exceljs is a devDependency)
 *
 * Note: if the .xlsx is currently open in Excel, the write fails with EBUSY — close it first.
 */
const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

const REPORT_ENV = process.env.QA_REPORT_ENV || 'super-admin';
const REPORT_DIR = path.resolve(__dirname, '..', '..', 'docs', 'qa-reports', REPORT_ENV);
const XLSX_NAME = REPORT_ENV === 'dev' ? 'Dev-Test-Data.xlsx' : 'Super-Admin-Test-Data.xlsx';
const testcases = JSON.parse(fs.readFileSync(path.join(REPORT_DIR, 'testcases.json'), 'utf8'));
const defects = JSON.parse(fs.readFileSync(path.join(REPORT_DIR, 'defects.json'), 'utf8'));

const COLORS = {
  headerBg: 'FF1B3A32',
  headerText: 'FFFFFFFF',
  pass: 'FFE2F3E9', passText: 'FF1F8A5F',
  blocked: 'FFF3E9D6', blockedText: 'FFA56A1F',
  fail: 'FFF8E5E2', failText: 'FFB7372C',
  high: 'FFF8E5E2', highText: 'FFB7372C',
  medium: 'FFF3E9D6', mediumText: 'FFA56A1F',
  low: 'FFEFECE3', lowText: 'FF52605C',
  fixed: 'FFDCEEE8', fixedText: 'FF1F6F5C',
  critical: 'FFF3E0DF', criticalText: 'FF8C2A2A',
  major: 'FFF8E5E2', majorText: 'FFB7372C',
  minor: 'FFF3E9D6', minorText: 'FFA56A1F',
  bandLight: 'FFFFFFFF',
  bandDark: 'FFF6F4EE',
  border: 'FFE1DBCA',
};

function chipFill(color) {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
}

function styleHeaderRow(row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: COLORS.headerText }, size: 10, name: 'Calibri' };
    cell.fill = chipFill(COLORS.headerBg);
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = { bottom: { style: 'thin', color: { argb: 'FF0F241F' } } };
  });
  row.height = 28;
}

(async () => {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'TTDC UI Automation';
  wb.created = new Date();

  // ---------------- Summary ----------------
  const sum = wb.addWorksheet('Summary', { views: [{ showGridLines: false }] });
  sum.columns = [{ width: 28 }, { width: 18 }, { width: 44 }];

  sum.mergeCells('A1:C1');
  sum.getCell('A1').value = 'TTDC Fair — Super Admin Portal QA Report';
  sum.getCell('A1').font = { bold: true, size: 16, color: { argb: COLORS.headerBg } };
  sum.getRow(1).height = 28;

  sum.mergeCells('A2:C2');
  sum.getCell('A2').value =
    REPORT_ENV === 'dev'
      ? 'Environment: Dev (fts-dev.emeetify.com)  ·  Role: Super Admin  ·  Framework: Playwright + TypeScript'
      : 'Environment: QA (demo.skeintech.com:5019)  ·  Role: Super Admin  ·  Framework: Playwright + TypeScript';
  sum.getCell('A2').font = { italic: true, size: 10, color: { argb: 'FF52605C' } };

  const total = testcases.length;
  const pass = testcases.filter((t) => t.status === 'Pass').length;
  const blocked = testcases.filter((t) => t.status === 'Blocked').length;
  const fail = testcases.filter((t) => t.status === 'Fail').length;
  const rate = Math.round((pass / total) * 1000) / 10;

  const stats = [
    ['Total test cases', total],
    ['Passed', pass],
    ['Blocked', blocked],
    ['Failed', fail],
    ['Pass rate', rate + '%'],
    ['Open defects', defects.length],
  ];
  let r = 4;
  sum.getCell(`A${r}`).value = 'Execution Summary';
  sum.getCell(`A${r}`).font = { bold: true, size: 12 };
  r++;
  for (const [label, value] of stats) {
    sum.getCell(`A${r}`).value = label;
    sum.getCell(`A${r}`).font = { size: 10.5 };
    sum.getCell(`B${r}`).value = value;
    sum.getCell(`B${r}`).font = { bold: true, size: 12 };
    r++;
  }

  r += 1;
  sum.getCell(`A${r}`).value = 'Module Breakdown';
  sum.getCell(`A${r}`).font = { bold: true, size: 12 };
  r++;
  const headerRowModules = sum.getRow(r);
  headerRowModules.getCell(1).value = 'Module';
  headerRowModules.getCell(2).value = 'Total';
  headerRowModules.getCell(3).value = 'Pass / Blocked';
  styleHeaderRow(headerRowModules);
  r++;
  const byModule = {};
  for (const t of testcases) {
    byModule[t.module] = byModule[t.module] || { total: 0, pass: 0, blocked: 0 };
    byModule[t.module].total++;
    if (t.status === 'Pass') byModule[t.module].pass++;
    if (t.status === 'Blocked') byModule[t.module].blocked++;
  }
  for (const [name, m] of Object.entries(byModule)) {
    sum.getCell(`A${r}`).value = name;
    sum.getCell(`B${r}`).value = m.total;
    sum.getCell(`C${r}`).value = `${m.pass} / ${m.blocked}`;
    r++;
  }

  r += 1;
  sum.getCell(`A${r}`).value = 'Defects by Severity';
  sum.getCell(`A${r}`).font = { bold: true, size: 12 };
  r++;
  const sevCounts = {};
  for (const d of defects) sevCounts[d.severity] = (sevCounts[d.severity] || 0) + 1;
  for (const sev of ['Critical', 'Major', 'Minor']) {
    if (!sevCounts[sev]) continue;
    sum.getCell(`A${r}`).value = sev;
    sum.getCell(`B${r}`).value = sevCounts[sev];
    r++;
  }

  // ---------------- Test Cases ----------------
  const tc = wb.addWorksheet('Test Cases', { views: [{ state: 'frozen', ySplit: 1, showGridLines: false }] });
  tc.columns = [
    { header: 'Test ID', key: 'id', width: 16 },
    { header: 'Module', key: 'module', width: 20 },
    { header: 'Test Case', key: 'title', width: 36 },
    { header: 'Test Data', key: 'testData', width: 34 },
    { header: 'Expected Result', key: 'expected', width: 42 },
    { header: 'Actual Result', key: 'actual', width: 42 },
    { header: 'Status', key: 'status', width: 10 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Severity', key: 'severity', width: 10 },
    { header: 'Defect ID', key: 'defectId', width: 11 },
    { header: 'Screenshot', key: 'screenshot', width: 24 },
  ];
  styleHeaderRow(tc.getRow(1));
  tc.autoFilter = { from: 'A1', to: 'K1' };

  testcases.forEach((t, i) => {
    const row = tc.addRow({
      id: t.id,
      module: t.module,
      title: t.title,
      testData: t.testData,
      expected: t.expected,
      actual: t.actual,
      status: t.status,
      priority: t.priority,
      severity: t.severity,
      defectId: t.defectId || '—',
      screenshot: t.screenshot ? `screenshots/${t.screenshot}` : 'not captured',
    });
    const band = i % 2 === 0 ? COLORS.bandLight : COLORS.bandDark;
    row.eachCell((cell, colNumber) => {
      cell.alignment = { vertical: 'top', wrapText: true };
      cell.font = { size: 10 };
      cell.border = { bottom: { style: 'hair', color: { argb: COLORS.border } } };
      if (![7, 8, 9].includes(colNumber)) cell.fill = chipFill(band);
    });
    row.getCell('id').font = { size: 10, bold: true, name: 'Consolas' };

    const statusCell = row.getCell('status');
    if (t.status === 'Pass') {
      statusCell.fill = chipFill(COLORS.pass);
      statusCell.font = { bold: true, color: { argb: COLORS.passText }, size: 10 };
    } else if (t.status === 'Blocked') {
      statusCell.fill = chipFill(COLORS.blocked);
      statusCell.font = { bold: true, color: { argb: COLORS.blockedText }, size: 10 };
    } else {
      statusCell.fill = chipFill(COLORS.fail);
      statusCell.font = { bold: true, color: { argb: COLORS.failText }, size: 10 };
    }
    statusCell.alignment = { vertical: 'top', horizontal: 'center' };

    const prioCell = row.getCell('priority');
    const prioMap = {
      High: [COLORS.high, COLORS.highText],
      Medium: [COLORS.medium, COLORS.mediumText],
      Low: [COLORS.low, COLORS.lowText],
    };
    const [pf, pt] = prioMap[t.priority];
    prioCell.fill = chipFill(pf);
    prioCell.font = { bold: true, color: { argb: pt }, size: 10 };
    prioCell.alignment = { vertical: 'top', horizontal: 'center' };

    const sevCell = row.getCell('severity');
    const sevMap = {
      Critical: [COLORS.critical, COLORS.criticalText],
      Major: [COLORS.major, COLORS.majorText],
      Minor: [COLORS.minor, COLORS.minorText],
    };
    const [sf, st] = sevMap[t.severity];
    sevCell.fill = chipFill(sf);
    sevCell.font = { bold: true, color: { argb: st }, size: 10 };
    sevCell.alignment = { vertical: 'top', horizontal: 'center' };

    if (t.defectId) {
      row.getCell('defectId').font = { bold: true, color: { argb: COLORS.majorText }, size: 10 };
    }
  });

  // ---------------- Defect Log ----------------
  const dl = wb.addWorksheet('Defect Log', { views: [{ state: 'frozen', ySplit: 1, showGridLines: false }] });
  dl.columns = [
    { header: 'Defect ID', key: 'id', width: 11 },
    { header: 'Title', key: 'title', width: 32 },
    { header: 'Module', key: 'module', width: 18 },
    { header: 'Linked Test Case(s)', key: 'linked', width: 24 },
    { header: 'Severity', key: 'severity', width: 10 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Status', key: 'status', width: 10 },
    { header: 'Steps to Reproduce', key: 'steps', width: 42 },
    { header: 'Expected', key: 'expected', width: 36 },
    { header: 'Actual', key: 'actual', width: 36 },
    { header: 'Impact', key: 'impact', width: 36 },
    { header: 'Dev Note', key: 'devNote', width: 36 },
  ];
  styleHeaderRow(dl.getRow(1));
  dl.autoFilter = { from: 'A1', to: 'L1' };

  defects.forEach((d, i) => {
    const row = dl.addRow({
      id: d.id,
      title: d.title,
      module: d.module,
      linked: d.linkedTests.join(', '),
      severity: d.severity,
      priority: d.priority,
      status: d.status,
      steps: d.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n'),
      expected: d.expected,
      actual: d.actual,
      impact: d.impact,
      devNote: d.devNote || '',
    });
    const band = i % 2 === 0 ? COLORS.bandLight : COLORS.bandDark;
    row.eachCell((cell) => {
      cell.alignment = { vertical: 'top', wrapText: true };
      cell.font = { size: 10 };
      cell.border = { bottom: { style: 'hair', color: { argb: COLORS.border } } };
      cell.fill = chipFill(band);
    });
    row.getCell('id').font = { size: 10, bold: true, name: 'Consolas' };

    const sevCell = row.getCell('severity');
    const sevMap = {
      Critical: [COLORS.critical, COLORS.criticalText],
      Major: [COLORS.major, COLORS.majorText],
      Minor: [COLORS.minor, COLORS.minorText],
    };
    const [sf, st] = sevMap[d.severity];
    sevCell.fill = chipFill(sf);
    sevCell.font = { bold: true, color: { argb: st }, size: 10 };
    sevCell.alignment = { vertical: 'top', horizontal: 'center' };

    const prioCell = row.getCell('priority');
    const prioMap = {
      High: [COLORS.high, COLORS.highText],
      Medium: [COLORS.medium, COLORS.mediumText],
      Low: [COLORS.low, COLORS.lowText],
    };
    const [pf, pt] = prioMap[d.priority];
    prioCell.fill = chipFill(pf);
    prioCell.font = { bold: true, color: { argb: pt }, size: 10 };
    prioCell.alignment = { vertical: 'top', horizontal: 'center' };

    const statusCell = row.getCell('status');
    const statusMap = {
      Open: [COLORS.fail, COLORS.failText],
      'In Progress': [COLORS.blocked, COLORS.blockedText],
      Fixed: [COLORS.fixed, COLORS.fixedText],
      'Not a Bug': [COLORS.low, COLORS.lowText],
      Closed: [COLORS.pass, COLORS.passText],
    };
    const [stf, stt] = statusMap[d.status] || [COLORS.low, COLORS.lowText];
    statusCell.fill = chipFill(stf);
    statusCell.font = { bold: true, color: { argb: stt }, size: 10 };
    statusCell.alignment = { vertical: 'top', horizontal: 'center' };
  });

  const outPath = path.join(REPORT_DIR, XLSX_NAME);
  await wb.xlsx.writeFile(outPath);
  console.log('Wrote', outPath);
})();
