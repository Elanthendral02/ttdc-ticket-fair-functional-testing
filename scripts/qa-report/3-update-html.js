/**
 * Step 3: splices the current docs/qa-reports/super-admin/{testcases,defects}.json into the
 * existing index.html's two embedded <script type="application/json"> blocks, in place — this
 * preserves all the hand-written HTML/CSS/JS (tabs, filters, cross-linking, styling) and only
 * swaps the data. There's no separate "template" file; index.html IS the template.
 *
 * If the report directory also has a history.json (currently only docs/qa-reports/dev/), this
 * step appends one new entry to it for this regeneration (date/time, pass/fail/blocked/total,
 * defect count) and splices the updated array into a third <script id="history-data"> block, so
 * the report's own JS can render a run-over-run trend. The super-admin/ frozen snapshot has no
 * history.json and is left alone.
 *
 * Usage: node scripts/qa-report/3-update-html.js
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const REPORT_ENV = process.env.QA_REPORT_ENV || 'super-admin';
const REPORT_DIR = path.resolve(__dirname, '..', '..', 'docs', 'qa-reports', REPORT_ENV);
const htmlPath = path.join(REPORT_DIR, 'index.html');
const historyPath = path.join(REPORT_DIR, 'history.json');

let html = fs.readFileSync(htmlPath, 'utf8');
const testcasesRaw = fs.readFileSync(path.join(REPORT_DIR, 'testcases.json'), 'utf8');
const defectsRaw = fs.readFileSync(path.join(REPORT_DIR, 'defects.json'), 'utf8');
const testcases = testcasesRaw.replace(/</g, '\\u003c');
const defects = defectsRaw.replace(/</g, '\\u003c');

const tcStartMarker = '<script id="testcases-data" type="application/json">';
const defStartMarker = '<script id="defects-data" type="application/json">';

const tcStartIdx = html.indexOf(tcStartMarker) + tcStartMarker.length;
const tcEndIdx = html.indexOf('</script>', tcStartIdx);
const defStartIdx = html.indexOf(defStartMarker) + defStartMarker.length;
const defEndIdx = html.indexOf('</script>', defStartIdx);

if (tcStartIdx < tcStartMarker.length || defStartIdx < defStartMarker.length) {
  console.error('Could not find the testcases-data / defects-data <script> tags in index.html.');
  process.exit(1);
}

const before = html.slice(0, tcStartIdx);
const betweenTcAndDef = html.slice(tcEndIdx, defStartIdx);
const after = html.slice(defEndIdx);

html = before + testcases + betweenTcAndDef + defects + after;

// Local ISO timestamp with offset, e.g. "2026-12-11T14:32:05+05:30" — matches the seeded history.
function localIsoString(d) {
  const pad = (n, len = 2) => String(Math.abs(n)).padStart(len, '0');
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const offH = pad(Math.floor(Math.abs(offsetMin) / 60));
  const offM = pad(Math.abs(offsetMin) % 60);
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${offH}:${offM}`
  );
}

function humanDate(d) {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

if (fs.existsSync(historyPath)) {
  const testcasesParsed = JSON.parse(testcasesRaw);
  const defectsParsed = JSON.parse(defectsRaw);
  const pass = testcasesParsed.filter((t) => t.status === 'Pass').length;
  const fail = testcasesParsed.filter((t) => t.status === 'Fail').length;
  const blocked = testcasesParsed.filter((t) => t.status === 'Blocked').length;

  let commit = null;
  let label = 'Report regenerated';
  try {
    commit = execSync('git rev-parse --short HEAD', { cwd: REPORT_DIR, encoding: 'utf8' }).trim();
    label = execSync('git log -1 --format=%s', { cwd: REPORT_DIR, encoding: 'utf8' }).trim();
  } catch {
    // No git available or not a repo checkout — history entry still gets written, just without
    // a commit reference.
  }

  const now = new Date();
  let history = [];
  try {
    history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
  } catch {
    history = [];
  }
  history.push({
    timestamp: localIsoString(now),
    commit,
    label,
    total: testcasesParsed.length,
    pass,
    fail,
    blocked,
    defects: defectsParsed.length,
  });
  fs.writeFileSync(historyPath, JSON.stringify(history, null, 2) + '\n');

  const historyJson = JSON.stringify(history).replace(/</g, '\\u003c');
  const histStartMarker = '<script id="history-data" type="application/json">';
  const histStartIdx = html.indexOf(histStartMarker);
  if (histStartIdx === -1) {
    console.error(
      'history.json exists for this report but index.html has no <script id="history-data"> block — skipping history splice.',
    );
  } else {
    const histContentStart = histStartIdx + histStartMarker.length;
    const histEndIdx = html.indexOf('</script>', histContentStart);
    html = html.slice(0, histContentStart) + historyJson + html.slice(histEndIdx);
  }

  // Keep the masthead's "Executed" date honest — it's set by a JS assignment at the bottom of
  // the page's own script (the <b id="exec-date"> tag itself is empty in the static markup), and
  // that assignment used to be a one-time hardcoded string that never updated across regens.
  const execDateAssignmentRe = /document\.getElementById\('exec-date'\)\.textContent = '[^']*';/;
  if (execDateAssignmentRe.test(html)) {
    html = html.replace(execDateAssignmentRe, `document.getElementById('exec-date').textContent = '${humanDate(now)}';`);
  } else {
    console.error('Could not find the exec-date assignment in index.html — leaving it as-is.');
  }
}

fs.writeFileSync(htmlPath, html);
console.log('Updated', htmlPath, `(${html.length} bytes)`);
