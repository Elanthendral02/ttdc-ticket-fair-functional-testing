import { test, expect } from '../../src/fixtures';

/** Sub Admin's `/sub/settlements` — explicitly read-only for this role (the page's own
 * subtitle says so), no Super Admin counterpart built yet. */
test.describe('Sub Admin settlements @sub-admin @smoke', () => {
  test.beforeEach(async ({ settlementsPage }) => {
    await settlementsPage.goto();
  });

  test('loads read-only on the Settlement reports tab', async ({ settlementsPage }) => {
    await settlementsPage.expectLoaded();
    await settlementsPage.sidebar.expectActiveSection('Settlements');
    await expect(settlementsPage.viewOnlyNotice).toBeVisible();
    await expect(settlementsPage.settlementReportsTab).toHaveAttribute('aria-selected', 'true');
  });

  test('switches to the Unsettled payments tab @regression', async ({ settlementsPage }) => {
    await settlementsPage.unsettledPaymentsTab.click();
    await expect(settlementsPage.unsettledPaymentsTab).toHaveAttribute('aria-selected', 'true');
  });
});
