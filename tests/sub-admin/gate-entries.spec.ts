import { test, expect } from '../../src/fixtures';

/** Sub Admin's own `/sub/reports/gate-entries` — same component as Super Admin's
 * `/sa/reports/gate-entries`, same read-only depth. Confirmed live 2026-12-16 this moved to the
 * same report-style layout as every other Reports tab — see
 * tests/super-admin/gate-entries.spec.ts's file header for the full before/after. */
test.describe('Sub Admin gate entries @sub-admin @smoke', () => {
  test.beforeEach(async ({ subAdminGateEntriesPage }) => {
    await subAdminGateEntriesPage.goto();
  });

  test('loads with the Date range picker and summary tiles', async ({
    subAdminGateEntriesPage,
  }) => {
    await subAdminGateEntriesPage.expectLoaded();
    await subAdminGateEntriesPage.sidebar.expectActiveSection('Gate Entries');
    await expect(subAdminGateEntriesPage.dateRangeInput).toBeVisible();
    await expect(subAdminGateEntriesPage.personsAdmittedTile).toBeVisible();
    await expect(subAdminGateEntriesPage.scansTile).toBeVisible();
    await expect(subAdminGateEntriesPage.rejectedTile).toBeVisible();
    await expect(subAdminGateEntriesPage.mostCommonReasonTile).toBeVisible();
  });

  test('exposes the By day, By gate employee and Scans tabs @regression', async ({
    subAdminGateEntriesPage,
  }) => {
    await expect(subAdminGateEntriesPage.byDayTab).toBeVisible();
    await expect(subAdminGateEntriesPage.byGateEmployeeTab).toBeVisible();
    await expect(subAdminGateEntriesPage.scansTab).toBeVisible();
  });

  test('switches to the Yesterday quick range @regression', async ({ subAdminGateEntriesPage }) => {
    const todayValue = await subAdminGateEntriesPage.dateRangeInput.inputValue();
    await subAdminGateEntriesPage.pickDateRangePreset('Yesterday');
    await subAdminGateEntriesPage.applyFiltersButton.click();
    await expect(subAdminGateEntriesPage.dateRangeInput).not.toHaveValue(todayValue);
  });

  test('switches to the This Week quick range @regression', async ({ subAdminGateEntriesPage }) => {
    const todayValue = await subAdminGateEntriesPage.dateRangeInput.inputValue();
    await subAdminGateEntriesPage.pickDateRangePreset('This Week');
    await subAdminGateEntriesPage.applyFiltersButton.click();
    await expect(subAdminGateEntriesPage.dateRangeInput).not.toHaveValue(todayValue);
  });

  test('exposes the event filter @regression', async ({ subAdminGateEntriesPage }) => {
    await expect(subAdminGateEntriesPage.eventFilter).toBeVisible();
  });
});
