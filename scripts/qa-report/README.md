# Regenerating the QA report

`docs/qa-reports/super-admin/` (the shareable HTML report, Excel workbook, and Playwright's own
HTML report) is a point-in-time snapshot. Regenerate it after adding or changing tests:

**Two environments, one pipeline**: the exact same 4 scripts also build
`docs/qa-reports/dev/` (the dev environment's report) — set `QA_REPORT_ENV=dev` before running
steps 2-4 below, and `TEST_ENV=dev` + `PLAYWRIGHT_HTML_REPORT="docs/qa-reports/dev/pw-report"`
for step 1. Everything else is identical. `dev/` is the one to keep regenerating going forward
(see `HANDOFF.md`); `super-admin/` (QA) is a frozen historical snapshot.

```bash
# 1. Run the suite with full screenshots + the HTML reporter pointed at pw-report/.
#    (PowerShell: use $env:PLAYWRIGHT_HTML_REPORT = "..." instead of the inline form)
#    Temporarily set `screenshot: 'on'` in playwright.config.ts first (it's 'only-on-failure'
#    normally) — revert that line back after the run.
PLAYWRIGHT_HTML_REPORT="docs/qa-reports/super-admin/pw-report" \
  TEST_ENV=qa npx playwright test --project=super-admin --project=auth \
  --reporter=html,json --output=reports/test-results > results.json

# 2. Flatten the JSON reporter output.
node scripts/qa-report/1-parse-results.js results.json

# 3. Rebuild testcases.json + copy fresh screenshots into docs/qa-reports/super-admin/screenshots.
#    If you added a new test, this step FAILS with the exact META key to add — open
#    2-build-testcases.js, add that test's row to the META table, and MODULES if it's a new
#    spec file, then re-run.
node scripts/qa-report/2-build-testcases.js

# 4. If any defect changed/was added/resolved, hand-edit docs/qa-reports/super-admin/defects.json.

# 5. Splice the fresh data into index.html (in place — the HTML/CSS/JS structure doesn't change).
node scripts/qa-report/3-update-html.js

# 6. Rebuild the Excel workbook. Close Super-Admin-Test-Data.xlsx in Excel first if it's open
#    (the write fails with EBUSY otherwise).
node scripts/qa-report/4-build-xlsx.js

# 7. Clean up.
rm results.json
rm -rf reports/test-results scripts/qa-report/.cache
```

## Gotchas discovered building this (don't relearn these)

- **Never hardcode the real QA password** in test data/META strings — use `••••••••`. One test
  (`login.spec.ts`'s password-visibility-toggle) used to have the literal password; it's now a
  dummy value since that test never needs a real one.
- The MUI date pickers (Create Event's Start/End Date) have **no accessible label** —
  `getByLabel` silently times out. Locate them via the preceding `<p>` text with XPath, click,
  then `page.keyboard.type('DDMMYYYY')` — MUI auto-advances day → month → year. See
  `CreateEventPage.dateFieldGroup()` in `src/pages/admin/events.page.ts`.
- **Logging out revokes the whole JWT token family server-side**, not just one session. Any
  test that calls `sidebar.logout()` MUST use its own disposable login
  (`test.use({ storageState: undefined })` + a fresh `loginPage.login(...)`) instead of the
  shared `setup`-captured storageState — otherwise it silently logs out every other test
  sharing that session mid-run. See the `Super Admin dashboard logout` describe block in
  `tests/super-admin/dashboard.spec.ts`.
- Some MUI combobox/select fields expose their current value via `aria-label` directly (e.g.
  Sub Admins' status filter: `aria-label="All status"`); others expose only the _field label_
  via `aria-label` with the value as plain text content (e.g. Devices' type filter:
  `aria-label="Type"`, text "All types"). Check the live DOM before assuming either pattern.
- `SidebarComponent.expectActiveSection()` has to disambiguate the active sidebar link from an
  identically-named breadcrumb link on pages like Reports/GST-Tax-Settings — it uses
  `.and()` with an `[aria-current="page"]` filter, not a plain name match. Don't simplify this.
