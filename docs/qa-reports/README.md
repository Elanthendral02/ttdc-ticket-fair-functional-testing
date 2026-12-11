# QA Reports

Shareable, self-contained test execution reports for the TTDC Fair UI automation suite.
Each report lives in its own folder and can be opened directly in a browser — no build step,
no server required (open `index.html`). There are two reports, one per environment — they
share the same test suite and build pipeline but are independent, separately-regenerated
snapshots (see "Regenerating" below).

## super-admin/ — QA environment (`demo.skeintech.com:5019`)

Super Admin portal regression pass — Login/Auth, Dashboard, Events, Sub Admins, Employees,
Devices, GST/Tax Settings, Reports, Gate Entries (including a full Create Event wizard
end-to-end flow) and the first Sub Admin role module (Dashboard). 107 test cases: 104 passed,
2 failed (pre-existing app changes, not test bugs), 1 blocked. 11 defects tracked.

- **[`index.html`](super-admin/index.html)** — the report: Summary, Test Cases, Screenshots
  and Defect Log sheets, cross-linked (click a Test ID's evidence button to jump to its
  screenshot; click a defect to jump to the test cases that found it, and back).
- **`screenshots/`** — one evidence capture per executed test case, referenced by `index.html`.
- **`pw-report/`** — Playwright's own built-in HTML report for the same run (step-by-step
  execution trace, network/console logs, timings). Linked from the top of `index.html`
  ("Full Playwright trace report"). Open `pw-report/index.html` directly for the raw view.
- **[`Super-Admin-Test-Data.xlsx`](super-admin/Super-Admin-Test-Data.xlsx)** — the same data as
  an Excel workbook (Summary / Test Cases / Defect Log sheets), for anyone who'd rather work in
  Excel than a browser.
- **`testcases.json` / `defects.json`** — the same data behind the report, as plain JSON, in
  case anyone wants to script against it (e.g. import defects into a tracker).

This report is a **frozen historical snapshot** of the QA environment — not regenerated going
forward now that testing has moved to dev (see below), kept for reference/comparison.

## dev/ — dev environment (`fts-dev.emeetify.com`)

The full Super Admin, Sub Admin AND public customer booking site (`/shop`) suite, run against
the new dev environment, which the team has since adopted as the active test target. Sub Admin
is at full test-count parity with Super Admin wherever its permissions allow it (e.g. Events and
Employees both have 31/21 tests on either side of the role). 189 test cases: 186 passed, 2 failed
(the same pre-existing app differences as QA — Dashboard's Cash/UPI tile split, Events' "Over"
tab renamed "Completed"), 1 blocked. 15 defects tracked, 14 Open / 1 Closed (DEF-002's wrong
validation message, confirmed fixed on dev but still open on QA — kept for cross-reference); the
3 newest (DEF-013/014/015) were found testing the public booking flow — see `HANDOFF.md`'s
"Public booking role" section for the full story, including why this environment now has several
permanent, undeletable `QA-AUTO` test events as a result. Same file layout as `super-admin/`,
just named `Dev-Test-Data.xlsx` instead.

`index.html`'s Test Cases, Module breakdown and Defect Log all group their rows under three
role headings, in this order: **Super Admin**, **Sub Admin**, **Customer App**. This is derived
live in the report's own JS from each row's module name (anything tagged `(Sub Admin)` → Sub
Admin, anything mentioning `Public` → Customer App, everything else → Super Admin) — regenerating
the report via the pipeline below does not disturb this grouping, since that step only swaps the
embedded JSON data, not the HTML/CSS/JS.

**This is the report to keep regenerating** as new tests/modules are added — see
`HANDOFF.md`'s "The dev report" section for the exact commands.

### Viewing

Clone or download the repo and open `docs/qa-reports/<super-admin|dev>/index.html` in a
browser. If this repo has GitHub Pages enabled for the `docs/` folder, they're also reachable at:

```
https://<org>.github.io/<repo>/qa-reports/super-admin/
https://<org>.github.io/<repo>/qa-reports/dev/
```

### Regenerating

Both reports share the same 4-step pipeline in `scripts/qa-report/` (see its own README for the
full steps); set `QA_REPORT_ENV=dev` before steps 2-4 to target `dev/` instead of the default
`super-admin/`. Ask Claude Code to do this — it has the build scripts.
