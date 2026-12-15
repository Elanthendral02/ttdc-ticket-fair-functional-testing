import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';

/** Runs already authenticated as Super Admin via the `setup` project's storageState. */
test.describe('Super Admin dashboard @super-admin @smoke', () => {
  test.beforeEach(async ({ superAdminDashboardPage }) => {
    await superAdminDashboardPage.goto();
  });

  test("loads with today's date range pre-filled", async ({ superAdminDashboardPage }) => {
    await superAdminDashboardPage.expectLoaded();
    await superAdminDashboardPage.sidebar.expectActiveSection('Dashboard');
  });

  test('shows all four summary tiles and the revenue charts @regression', async ({
    superAdminDashboardPage,
  }) => {
    await expect(superAdminDashboardPage.totalRevenueTile).toBeVisible();
    await expect(superAdminDashboardPage.cashTile).toBeVisible();
    await expect(superAdminDashboardPage.onlineTile).toBeVisible();
    await expect(superAdminDashboardPage.ticketsIssuedTile).toBeVisible();
    await expect(superAdminDashboardPage.revenueByHourHeading).toBeVisible();
    await expect(superAdminDashboardPage.revenueByDayHeading).toBeVisible();
    await expect(superAdminDashboardPage.transactionsTable).toBeVisible();
  });

  test('exposes every sidebar navigation item @regression', async ({ superAdminDashboardPage }) => {
    // Confirmed live 2026-12-15: Payment Lookup is Sub-Admin-only (Super Admin never had it —
    // see tests/rbac/cross-role-navigation.spec.ts), and "Support Log" is a new Super Admin item.
    const { sidebar } = superAdminDashboardPage;
    for (const link of [
      sidebar.dashboardLink,
      sidebar.eventsLink,
      sidebar.subAdminsLink,
      sidebar.employeesLink,
      sidebar.devicesLink,
      sidebar.taxSettingsLink,
      sidebar.reportsLink,
      sidebar.gateEntriesLink,
      sidebar.settlementsLink,
      sidebar.auditLogLink,
      sidebar.supportLogLink,
      sidebar.generalSettingsLink,
    ]) {
      await expect(link).toBeVisible();
    }
  });

  test('navigates to Events via the sidebar @regression', async ({
    page,
    superAdminDashboardPage,
  }) => {
    await superAdminDashboardPage.sidebar.eventsLink.click();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });
});

/**
 * Logging out revokes the whole token family server-side (confirmed via the network trace:
 * every other context sharing the `setup`-captured session gets a 401 "Session ended" on its
 * next `/api/v1/auth/me` call and is redirected to /login). Running the logout test against
 * the shared storageState would therefore log every other parallel/sibling test out too, so
 * this test authenticates its own disposable session instead of reusing `setup`'s.
 */
test.describe('Super Admin dashboard logout @super-admin @regression', () => {
  test.use({ storageState: undefined });

  test('logs out back to the login screen', async ({
    page,
    loginPage,
    superAdminDashboardPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(env.SUPER_ADMIN_USERNAME, env.SUPER_ADMIN_PASSWORD);
    await loginPage.expectLoginSuccess(/\/sa\/dashboard/);

    await superAdminDashboardPage.sidebar.logout();
    await expect(page).toHaveURL(/\/login$/);
  });
});
