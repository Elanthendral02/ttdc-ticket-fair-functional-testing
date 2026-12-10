/**
 * Step 1 of regenerating docs/qa-reports/super-admin: flattens a Playwright JSON reporter
 * output into a simple array of {file, specTitle, status, duration, attachments}.
 *
 * Usage: node scripts/qa-report/1-parse-results.js <path-to-results.json>
 * Produces: scripts/qa-report/.cache/results-flat.json
 */
const fs = require('fs');
const path = require('path');

const resultsPath = process.argv[2];
if (!resultsPath) {
  console.error('Usage: node 1-parse-results.js <path-to-playwright-results.json>');
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
console.log('stats:', data.stats);

const rows = [];
function walk(suite, filePath) {
  for (const spec of suite.specs || []) {
    for (const test of spec.tests) {
      for (const result of test.results) {
        rows.push({
          file: filePath,
          specTitle: spec.title,
          projectName: test.projectName,
          status: result.status,
          duration: result.duration,
          attachments: (result.attachments || []).map((a) => ({
            name: a.name,
            path: a.path,
            contentType: a.contentType,
          })),
        });
      }
    }
  }
  for (const sub of suite.suites || []) walk(sub, filePath);
}
for (const s of data.suites) walk(s, s.title);

const cacheDir = path.join(__dirname, '.cache');
fs.mkdirSync(cacheDir, { recursive: true });
fs.writeFileSync(path.join(cacheDir, 'results-flat.json'), JSON.stringify(rows, null, 2));
console.log('Wrote', rows.length, 'rows to scripts/qa-report/.cache/results-flat.json');
