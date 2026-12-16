import { test, expect } from '../../src/fixtures';

/**
 * Confirmed live 2026-12-16: this report moved to the same layout as every other Reports tab
 * (Date range picker + Event filter + Reset/Apply Filters, tabs instead of section headings) —
 * the old standalone Today/Yesterday/This Week buttons and From/To date fields are gone. See
 * src/pages/admin/gate-entries.page.ts for the full before/after.
 */
test.describe('Gate Entries @super-admin @smoke', () => {
  test.beforeEach(async ({ gateEntriesPage }) => {
    await gateEntriesPage.goto();
  });

  test('loads with the Date range picker and summary tiles', async ({ gateEntriesPage }) => {
    await gateEntriesPage.expectLoaded();
    await gateEntriesPage.sidebar.expectActiveSection('Gate Entries');
    await expect(gateEntriesPage.dateRangeInput).toBeVisible();
    await expect(gateEntriesPage.personsAdmittedTile).toBeVisible();
    await expect(gateEntriesPage.scansTile).toBeVisible();
    await expect(gateEntriesPage.rejectedTile).toBeVisible();
    await expect(gateEntriesPage.mostCommonReasonTile).toBeVisible();
  });

  test('exposes the By day, By gate employee and Scans tabs @regression', async ({
    gateEntriesPage,
  }) => {
    await expect(gateEntriesPage.byDayTab).toBeVisible();
    await expect(gateEntriesPage.byGateEmployeeTab).toBeVisible();
    await expect(gateEntriesPage.scansTab).toBeVisible();
  });

  test('switches to the Yesterday quick range @regression', async ({ gateEntriesPage }) => {
    const todayValue = await gateEntriesPage.dateRangeInput.inputValue();
    await gateEntriesPage.pickDateRangePreset('Yesterday');
    await gateEntriesPage.applyFiltersButton.click();
    await expect(gateEntriesPage.dateRangeInput).not.toHaveValue(todayValue);
  });

  test('switches to the This Week quick range @regression', async ({ gateEntriesPage }) => {
    const todayValue = await gateEntriesPage.dateRangeInput.inputValue();
    await gateEntriesPage.pickDateRangePreset('This Week');
    await gateEntriesPage.applyFiltersButton.click();
    await expect(gateEntriesPage.dateRangeInput).not.toHaveValue(todayValue);
  });

  test('exposes the event filter @regression', async ({ gateEntriesPage }) => {
    await expect(gateEntriesPage.eventFilter).toBeVisible();
  });
});
