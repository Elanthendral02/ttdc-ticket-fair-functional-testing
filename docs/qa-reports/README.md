# QA Reports

Shareable, self-contained test execution reports for the TTDC Fair UI automation suite.
Each report lives in its own folder and can be opened directly in a browser — no build step,
no server required (open `index.html`).

## super-admin/

Super Admin portal regression pass — Login/Auth, Dashboard, Events, Sub Admins, Employees,
Devices, GST/Tax Settings, Reports and Gate Entries (including a full Create Event wizard
end-to-end flow). 45 test cases, 44 passed / 1 blocked.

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

### Viewing

Clone or download the repo and open `docs/qa-reports/super-admin/index.html` in a browser.
If this repo has GitHub Pages enabled for the `docs/` folder, it's also reachable at:

```
https://<org>.github.io/<repo>/qa-reports/super-admin/
```

### Regenerating

These are a point-in-time snapshot (executed 2026-12-09 against the QA environment). To
regenerate after further test runs, re-run the Super Admin + auth suite with screenshots
enabled and the HTML reporter pointed at `pw-report/`, then rebuild `index.html` from the
fresh results. Ask Claude Code to do this — it has the build script.
