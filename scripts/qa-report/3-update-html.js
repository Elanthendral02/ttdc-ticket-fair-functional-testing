/**
 * Step 3: splices the current docs/qa-reports/super-admin/{testcases,defects}.json into the
 * existing index.html's two embedded <script type="application/json"> blocks, in place — this
 * preserves all the hand-written HTML/CSS/JS (tabs, filters, cross-linking, styling) and only
 * swaps the data. There's no separate "template" file; index.html IS the template.
 *
 * Usage: node scripts/qa-report/3-update-html.js
 */
const fs = require('fs');
const path = require('path');

const REPORT_ENV = process.env.QA_REPORT_ENV || 'super-admin';
const REPORT_DIR = path.resolve(__dirname, '..', '..', 'docs', 'qa-reports', REPORT_ENV);
const htmlPath = path.join(REPORT_DIR, 'index.html');

let html = fs.readFileSync(htmlPath, 'utf8');
const testcases = fs.readFileSync(path.join(REPORT_DIR, 'testcases.json'), 'utf8').replace(/</g, '\\u003c');
const defects = fs.readFileSync(path.join(REPORT_DIR, 'defects.json'), 'utf8').replace(/</g, '\\u003c');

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
fs.writeFileSync(htmlPath, html);
console.log('Updated', htmlPath, `(${html.length} bytes)`);
