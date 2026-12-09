import { test, expect } from '../../src/fixtures';

test.describe('Reports @super-admin @smoke', () => {
  test.beforeEach(async ({ reportsPage }) => {
    await reportsPage.goto();
  });

  test('loads on the Transactions tab by default', async ({ reportsPage }) => {
    await reportsPage.expectLoaded();
    await reportsPage.sidebar.expectActiveSection('Reports');
    await expect(reportsPage.transactionsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('Transactions');
    await expect(reportsPage.searchInput).toBeVisible();
  });

  test('switches to Counter Reports @regression', async ({ reportsPage }) => {
    await reportsPage.counterReportsTab.click();
    await expect(reportsPage.counterReportsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('Counter Reports');
  });

  test('switches to GST Reports @regression', async ({ reportsPage }) => {
    await reportsPage.gstReportsTab.click();
    await expect(reportsPage.gstReportsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('GST Reports');
  });

  test('switches to Shift Reports @regression', async ({ reportsPage }) => {
    await reportsPage.shiftReportsTab.click();
    await expect(reportsPage.shiftReportsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('Shift Reports');
  });

  test('exposes the shared date range and event filters on every tab @regression', async ({
    reportsPage,
  }) => {
    for (const tab of [
      reportsPage.counterReportsTab,
      reportsPage.gstReportsTab,
      reportsPage.shiftReportsTab,
    ]) {
      await tab.click();
      await expect(reportsPage.dateRangeButton).toBeVisible();
      await expect(reportsPage.eventFilter).toBeVisible();
      await expect(reportsPage.resetButton).toBeVisible();
      await expect(reportsPage.applyFiltersButton).toBeVisible();
    }
  });
});
