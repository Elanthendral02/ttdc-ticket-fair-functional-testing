import { test, expect } from '../../src/fixtures';

/** Sub Admin's own `/sub/reports/gate-entries` — same component as Super Admin's
 * `/sa/reports/gate-entries`, same read-only depth. */
test.describe('Sub Admin gate entries @sub-admin @smoke', () => {
  test.beforeEach(async ({ subAdminGateEntriesPage }) => {
    await subAdminGateEntriesPage.goto();
  });

  test('loads with quick date-range shortcuts and summary tiles', async ({
    subAdminGateEntriesPage,
  }) => {
    await subAdminGateEntriesPage.expectLoaded();
    await subAdminGateEntriesPage.sidebar.expectActiveSection('Gate Entries');
    await expect(subAdminGateEntriesPage.todayButton).toBeVisible();
    await expect(subAdminGateEntriesPage.yesterdayButton).toBeVisible();
    await expect(subAdminGateEntriesPage.thisWeekButton).toBeVisible();
    await expect(subAdminGateEntriesPage.fromDateGroup).toBeVisible();
    await expect(subAdminGateEntriesPage.toDateGroup).toBeVisible();
  });

  test('exposes the By day, By gate employee and Scans sections @regression', async ({
    subAdminGateEntriesPage,
  }) => {
    await expect(subAdminGateEntriesPage.byDayHeading).toBeVisible();
    await expect(subAdminGateEntriesPage.byGateEmployeeHeading).toBeVisible();
    await expect(subAdminGateEntriesPage.scansHeading).toBeVisible();
  });

  test('switches to the Yesterday quick range @regression', async ({ subAdminGateEntriesPage }) => {
    const todayDate = await subAdminGateEntriesPage.fromDateGroup.innerText();
    await subAdminGateEntriesPage.yesterdayButton.click();
    await expect(subAdminGateEntriesPage.fromDateGroup).not.toHaveText(todayDate);
    // DEF-003 confirmed fixed on dev 2026-12-15 — see tests/super-admin/gate-entries.spec.ts.
    await expect(subAdminGateEntriesPage.yesterdayButton).toHaveAttribute('aria-pressed', 'true');
  });

  test('switches to the This Week quick range @regression', async ({ subAdminGateEntriesPage }) => {
    const todayDate = await subAdminGateEntriesPage.fromDateGroup.innerText();
    await subAdminGateEntriesPage.thisWeekButton.click();
    await expect(subAdminGateEntriesPage.fromDateGroup).not.toHaveText(todayDate);
    await expect(subAdminGateEntriesPage.thisWeekButton).toHaveAttribute('aria-pressed', 'true');
  });

  test('exposes the event filter @regression', async ({ subAdminGateEntriesPage }) => {
    await expect(subAdminGateEntriesPage.eventFilter).toBeVisible();
  });
});
