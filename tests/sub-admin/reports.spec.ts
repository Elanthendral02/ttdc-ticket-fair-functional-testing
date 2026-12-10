import { test, expect } from '../../src/fixtures';

/** Sub Admin's own `/sub/reports` — same component as Super Admin's `/sa/reports`. This
 * account's Access grid grants every report View-only, matching Super Admin's own read-only
 * test depth here. */
test.describe('Sub Admin reports @sub-admin @smoke', () => {
  test.beforeEach(async ({ subAdminReportsPage }) => {
    await subAdminReportsPage.goto();
  });

  test('loads on the Transactions tab by default', async ({ subAdminReportsPage }) => {
    await subAdminReportsPage.expectLoaded();
    await subAdminReportsPage.sidebar.expectActiveSection('Reports');
    await expect(subAdminReportsPage.transactionsTab).toHaveAttribute('aria-selected', 'true');
    await subAdminReportsPage.expectTabHeading('Transactions');
    await expect(subAdminReportsPage.searchInput).toBeVisible();
  });

  test('switches to Counter Reports @regression', async ({ subAdminReportsPage }) => {
    await subAdminReportsPage.counterReportsTab.click();
    await expect(subAdminReportsPage.counterReportsTab).toHaveAttribute('aria-selected', 'true');
    await subAdminReportsPage.expectTabHeading('Counter Reports');
  });

  test('switches to GST Reports @regression', async ({ subAdminReportsPage }) => {
    await subAdminReportsPage.gstReportsTab.click();
    await expect(subAdminReportsPage.gstReportsTab).toHaveAttribute('aria-selected', 'true');
    await subAdminReportsPage.expectTabHeading('GST Reports');
  });

  test('switches to Shift Reports @regression', async ({ subAdminReportsPage }) => {
    await subAdminReportsPage.shiftReportsTab.click();
    await expect(subAdminReportsPage.shiftReportsTab).toHaveAttribute('aria-selected', 'true');
    await subAdminReportsPage.expectTabHeading('Shift Reports');
  });

  test('exposes the shared date range and event filters on every tab @regression', async ({
    subAdminReportsPage,
  }) => {
    for (const tab of [
      subAdminReportsPage.counterReportsTab,
      subAdminReportsPage.gstReportsTab,
      subAdminReportsPage.shiftReportsTab,
    ]) {
      await tab.click();
      await expect(subAdminReportsPage.dateRangeButton).toBeVisible();
      await expect(subAdminReportsPage.eventFilter).toBeVisible();
      await expect(subAdminReportsPage.resetButton).toBeVisible();
      await expect(subAdminReportsPage.applyFiltersButton).toBeVisible();
    }
  });
});
