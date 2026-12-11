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
tab renamed "Completed"), 1 blocked. 17 defects tracked; see "Defect lifecycle" below for how
status is kept current. DEF-013/014/015 were found testing the public booking flow — see
`HANDOFF.md`'s "Public booking role" section for the full story, including why this environment
now has several permanent, undeletable `QA-AUTO` test events as a result. DEF-016/017 were found
comparing the public booking wizard's GST display against a real Counter POS receipt — see their
entries in `defects.json` for the full numbers. Same file layout as `super-admin/`, just named
`Dev-Test-Data.xlsx` instead.

`index.html`'s Test Cases, Module breakdown and Defect Log all group their rows under role
headings, in this fixed order: **Super Admin**, **Sub Admin**, **Counter**, **Customer App**
(a role only appears if at least one row belongs to it — today's Test Cases table only ever
shows 3, since Counter has no automated coverage yet). This is derived live in the report's own
JS from each row's module name (anything tagged `(Sub Admin)` → Sub Admin, anything starting
with `Counter` → Counter, anything mentioning `Public` → Customer App, everything else → Super
Admin) — regenerating the report via the pipeline below does not disturb this grouping, since
that step only swaps the embedded JSON data, not the HTML/CSS/JS.

**This is the report to keep regenerating** as new tests/modules are added — see
`HANDOFF.md`'s "The dev report" section for the exact commands.

### Defect lifecycle — how the dev team marks a defect so the test team knows to retest

Each defect's `status` field in `defects.json` is a normal workflow, not just Open/Closed:

| Status        | Meaning                                                                                            | Chip color |
| ------------- | -------------------------------------------------------------------------------------------------- | ---------- |
| `Open`        | Reported, not yet looked at by dev                                                                 | red        |
| `In Progress` | A developer is actively working on it                                                              | amber      |
| `Fixed`       | Dev believes it's resolved and shipped to this environment — **ready for the test team to retest** | teal       |
| `Not a Bug`   | Dev reviewed it and determined it's expected behavior, not a defect                                | gray       |
| `Closed`      | Test team retested a `Fixed` one and confirmed it — done                                           | green      |

**To use it**: the dev team edits the `status` field (and, optionally, `devNote` — a free-text field
for retest instructions, a build/commit reference, or a rejection reason — rendered as a
highlighted "Dev note" box on the card) directly in `docs/qa-reports/dev/defects.json`, then
whoever owns the report re-runs steps 3 (`3-update-html.js`) and 4 (`4-build-xlsx.js`) of the
pipeline below — no test re-run needed, since only the JSON data changed. The Defect Log sheet in
`index.html` has its own search box and a **Status filter** — the test team filters to `Fixed` to
see exactly what's ready to retest, and flips it to `Closed` (if confirmed) or back to `Open` (if
it reproduces again) once they're done. The Summary sheet's "Defects by status" panel gives an
at-a-glance count of each state. The Excel workbook's Defect Log sheet mirrors the same `Status`
colors and has the same `Dev Note` column, for anyone who'd rather triage in Excel.

### Run history

`docs/qa-reports/dev/history.json` holds one entry per regeneration (timestamp, the triggering
commit, and the total/pass/fail/blocked/defect counts at that point) and renders as a "Run
history" table on the Summary sheet, newest first — so you can see the trend run over run
instead of only the latest snapshot. Step 3 of the pipeline (`3-update-html.js`) appends to it
automatically every time it runs; there's nothing to do by hand. It only exists for `dev/` — the
frozen `super-admin/` snapshot has no `history.json` and step 3 skips this part for it. The same
step also keeps the masthead's "Executed" date honest (it used to be a hardcoded string from the
first time the dev report was built, never updated since).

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
