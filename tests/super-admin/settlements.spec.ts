import { test, expect } from '../../src/fixtures';

/**
 * Settlements at `/sa/settlements` — Super Admin's write-capable view (contrast with the Sub
 * Admin's explicitly read-only `/sub/settlements`, tests/sub-admin/settlements.spec.ts). Smoke
 * coverage only: confirms the UI around "Fetch from bank" renders correctly, without ever
 * clicking it — it writes real reconciliation state (a live SBI ePay/Razorpay bank fetch) in a
 * shared dev environment, which needs a deliberate, separately-scoped test rather than being
 * folded into a smoke pass.
 */
test.describe('Settlements @super-admin @smoke', () => {
  test.beforeEach(async ({ superAdminSettlementsPage }) => {
    await superAdminSettlementsPage.goto();
  });

  test('loads on Settlement reports with the fetch action and existing reports visible', async ({
    superAdminSettlementsPage,
  }) => {
    await superAdminSettlementsPage.expectLoaded();
    await superAdminSettlementsPage.sidebar.expectActiveSection('Settlements');
    await expect(superAdminSettlementsPage.infoBanner).toBeVisible();
    await expect(superAdminSettlementsPage.settlementReportsTab).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(superAdminSettlementsPage.fetchFromBankButton).toBeVisible();
    await expect(superAdminSettlementsPage.fetchFromBankButton).toBeEnabled();
    await expect(superAdminSettlementsPage.settlementDateFilter).toBeVisible();
    await expect(superAdminSettlementsPage.bankGatewayFilter).toBeVisible();
    await expect(superAdminSettlementsPage.onlyProblemsToggle).toBeVisible();
    await expect(superAdminSettlementsPage.table).toBeVisible();
  });

  test('switches to Unsettled payments with its filters and exports @regression', async ({
    superAdminSettlementsPage,
  }) => {
    await superAdminSettlementsPage.unsettledPaymentsTab.click();
    await expect(superAdminSettlementsPage.unsettledPaymentsTab).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(superAdminSettlementsPage.saleDateFilter).toBeVisible();
    await expect(superAdminSettlementsPage.settlementStatusFilter).toHaveText('Pending');
    await expect(superAdminSettlementsPage.sourceFilter).toBeVisible();
    await expect(superAdminSettlementsPage.gatewayFilter).toBeVisible();
    await expect(superAdminSettlementsPage.searchInput).toBeVisible();
    await expect(superAdminSettlementsPage.overdueOnlyToggle).toBeVisible();
    await expect(superAdminSettlementsPage.exportExcelButton).toBeVisible();
    await expect(superAdminSettlementsPage.exportCsvButton).toBeVisible();
    await expect(superAdminSettlementsPage.table).toBeVisible();
  });
});
