# TTDC UI Automation

Frontend (UI) end-to-end test automation for the **TTDC Fair Ticketing System**, built with
[Playwright](https://playwright.dev) + TypeScript.

This project covers the **web user interfaces** on top of the TTDC backend REST API
(`/api/v1`). The backend API itself is covered by the sibling project
[`TTDC_API_Automation`](../TTDC_API_Automation) — this suite reuses the business rules that
project's dev-team conversations confirmed, but drives the browser, not the API, as its
primary subject under test. It does call the API directly for test-data **seeding and
cleanup**, so UI tests stay fast and independent of each other.

## Scope

| Role             | UI                                | Covered flows                                                                                                                                                                  |
| ---------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Super Admin      | Admin web portal                  | Login + MFA, events, categories, devices, counters, users/Sub Admins + permission matrix, settings, tickets/shifts views, gate logs, reports, audit log, payments, settlements |
| Sub Admin        | Admin portal (permission-limited) | Forced first-login password change; only their own events/counters/categories/employees; menus/actions gated by the permission matrix                                          |
| Counter Employee | Counter / POS web app             | Login, counter selection, shift open/close, ticket sale, reprint, shift totals                                                                                                 |
| Gate Employee    | Gate web app                      | Login, gate session, QR validation, admits (incl. partial), re-entry refusal, scan logs                                                                                        |
| Customer         | Public booking site               | Event browsing, guest booking, payment, ticket with QR                                                                                                                         |

See [docs/TEST-STRATEGY.md](docs/TEST-STRATEGY.md) for what is automated vs. `@manual` and why.

## Prerequisites

- Node.js 20 LTS
- npm 10+

## Setup

```bash
npm ci
npx playwright install --with-deps
```

Copy the example env file for the environment you're targeting and fill in real values
(URLs, credentials). Files under `env/.env.*` (other than `.env.example`) are git-ignored —
never commit real credentials.

```bash
cp env/.env.example env/.env.qa
# edit env/.env.qa: ADMIN_URL, COUNTER_URL, GATE_URL, PUBLIC_URL, API_BASE_URL, role credentials
```

`TEST_ENV` selects which `env/.env.<name>` file loads (`dev | qa | uat | prod`). Env values
are validated at start-up with `zod` (see `src/config/env.ts`) — a missing or malformed key
fails fast with a clear message instead of a confusing runtime error later.

## Running tests

```bash
npm run test:qa              # all tests against QA
npm run smoke:qa             # just @smoke tests against QA
npm run role:super-admin     # just the super-admin project
npm run role:sub-admin
npm run role:counter
npm run role:gate
npm run role:customer
npm run e2e                  # cross-role @e2e flows
npm run a11y                 # @a11y accessibility smoke checks
npm run test:prod:readonly   # prod: only @readonly tests
```

Filter by tag with Playwright's built-in `--grep`, e.g.:

```bash
npx playwright test --grep "@regression and @super-admin"
```

### `@manual` tests

Tests tagged `@manual` are `test.fixme()` with the reason in the title — they need a real
MFA OTP, a real Paytm payment, token expiry, a physical device, or next-day data, none of
which automation can currently obtain. See `docs/TEST-STRATEGY.md` for the full list and the
plan to automate them later.

## Reports

```bash
npm run report            # open the Playwright HTML report
npm run allure:generate   # build the Allure report from reports/allure-results
npm run allure:open       # open the generated Allure report
```

JUnit XML is written to `reports/junit/results.xml` for CI integration. Traces, screenshots,
and videos are captured on failure/first-retry and attached to both reports.

## Code quality

```bash
npm run typecheck   # tsc --noEmit
npm run lint         # eslint
npm run lint:fix
npm run format       # prettier --write
```

A Husky pre-commit hook runs `lint-staged` (eslint + prettier) on staged files.

## Folder map

```
src/
  config/     env loader (zod) + role/app URL/storageState config
  api/        APIRequestContext wrapper + per-resource API helpers, used only for seeding/cleanup
  pages/      Page Object Model: base page, shared components, and one folder per role's pages
  fixtures/   custom Playwright fixtures (logged-in page per role, API client, data factories + cleanup)
  data/       test-data factories and static fixtures (permission matrix, menu visibility, i18n messages)
  utils/      date (IST), currency/GST, QR, logging, test-id helpers
  types/      shared TypeScript types matching the API models
tests/
  global.setup.ts / global.teardown.ts   logs in every role / deletes leftover QA-AUTO data
  smoke/ auth/ super-admin/ sub-admin/ counter/ gate/ public/ rbac/ e2e/ a11y/
docs/
  README.md, CONTRIBUTING.md, TEST-STRATEGY.md, traceability.md
```

## Status

This is a work in progress, built in phases:

1. ✅ Scaffold — config, tooling, folder tree
2. ✅ Core — BasePage, fixtures, global setup/teardown (Super Admin only so far)
3. 🟡 Page objects per role — Super Admin: Login, Dashboard, Events, Sub Admins, Employees,
   Devices, GST/Tax Settings, Reports, Gate Entries done; Payment Lookup, Settlements, Audit
   Log, General Settings and other roles still pending
4. 🟡 Specs — `auth` (login) and `super-admin` (dashboard, events, sub-admins, employees,
   devices, tax-settings, reports, gate-entries) done against QA, 46 tests passing (including a
   full Create Event wizard end-to-end flow); rbac, e2e,
   a11y, other roles pending
5. ⬜ CI workflow, Allure wiring, traceability doc
6. 🟡 Locators filled in via live inspection for Super Admin; Counter/Gate pending their URLs

Super Admin credentials/URL are set in `env/.env.qa`. Sub Admin, Counter and Gate still have
placeholder credentials in `env/.env.qa` — `global.setup.ts` skips those roles automatically
until real URLs/creds are supplied. Counter and Gate apps are intentionally out of scope for
now (URLs not yet available).

### Known app issues found while testing

- The "Forgot password?" link on `/login` (href=`/forgot-password`) does not navigate —
  clicking it stays on `/login` and triggers the empty-field validation messages instead.
  Covered by a `test.fixme()` in `tests/auth/login.spec.ts` pending a fix from the dev team.
- The "Create Counter/Gate Employee" dialog's empty-name validation message reads
  `"Sub admin's name is required"` — copy-pasted from the Sub Admin create form instead of an
  employee-specific message. Asserted literally (with a comment) in
  `src/pages/admin/employees.page.ts` pending a dev-team fix.
- The Gate Entries "Today / Yesterday / This Week" quick-range buttons visibly select (and
  correctly change the From/To dates and data) but never update `aria-pressed` — it stays
  `"false"` even on the selected button. A screen-reader user has no way to tell which range is
  active. Minor accessibility gap; `tests/super-admin/gate-entries.spec.ts` asserts the actual
  date change instead of `aria-pressed` to avoid relying on a value the app doesn't maintain.

### Test-suite gotcha: logging out revokes the whole token family

Confirmed via a Playwright trace (`/api/v1/auth/me` → `401 {"message":"Session ended..."}`):
logging out server-side revokes the JWT's whole `fam` (token family), not just the session
that called logout. Since every `super-admin` project test loads the **same** storageState
captured once by `global.setup.ts`, a logout test sharing that storageState would invalidate
every other sibling test's session too — which is exactly what caused a cascade of spurious
"redirected to /login" failures across `events`/`sub-admins`/`employees`/`devices` specs
whenever `dashboard.spec.ts`'s logout test ran in the same invocation.

Fixed by giving the logout test its own disposable login (`test.use({ storageState: undefined
})` + a fresh `loginPage.login(...)` in the test body) instead of reusing the shared session —
see the `Super Admin dashboard logout` describe block in `tests/super-admin/dashboard.spec.ts`.
**Any future test that calls `sidebar.logout()` must follow the same pattern.**
