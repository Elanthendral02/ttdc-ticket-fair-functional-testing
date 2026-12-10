import { test, expect } from '../../src/fixtures';

/**
 * First Sub Admin role test — establishes the foundation other Sub Admin modules build on.
 * The test account (`qa_sub_admin`, see env/.env.qa) was created once by hand with the Create
 * Sub Admin dialog's default Access template: Dashboard (View), Events/Counter Employees/Gate
 * staff/Ticket Categories (View+Add+Edit), every Report (View), GST/Tax Settings (View+Edit).
 * Its first login forced a one-time password change (a "Set your password" screen) — already
 * completed, so ongoing automated logins go straight to /sub/dashboard like any other login.
 */
test.describe('Sub Admin dashboard @sub-admin @smoke', () => {
  test.beforeEach(async ({ subAdminDashboardPage }) => {
    await subAdminDashboardPage.goto();
  });

  test('loads at its own /sub/dashboard route', async ({ subAdminDashboardPage }) => {
    await subAdminDashboardPage.expectLoaded();
  });

  /**
   * Known defect (DEF-011, see docs/qa-reports/super-admin/defects.json): the Sub Admin
   * dashboard's own heading reads "Super Admin Dashboard" — copy-pasted from the Super Admin
   * portal. This test locks in the CURRENT (wrong) text on purpose: if the app ever fixes this,
   * it will start failing — that's the signal to update/close DEF-011, not a regression.
   */
  test('DEF-011: dashboard heading wrongly reads "Super Admin Dashboard"', async ({
    subAdminDashboardPage,
  }) => {
    await subAdminDashboardPage.expectKnownWrongHeading();
  });

  test('sidebar hides Super-Admin-only sections', async ({ subAdminDashboardPage }) => {
    const { sidebar } = subAdminDashboardPage;
    await expect(sidebar.subAdminsLink).toHaveCount(0);
    await expect(sidebar.auditLogLink).toHaveCount(0);
    await expect(sidebar.generalSettingsLink).toHaveCount(0);
  });

  test('sidebar exposes the modules granted to this account', async ({ subAdminDashboardPage }) => {
    const { sidebar } = subAdminDashboardPage;
    await expect(sidebar.dashboardLink).toBeVisible();
    await expect(sidebar.eventsLink).toBeVisible();
    await expect(sidebar.employeesLink).toBeVisible();
    await expect(sidebar.devicesLink).toBeVisible();
    await expect(sidebar.reportsLink).toBeVisible();
    await expect(sidebar.gateEntriesLink).toBeVisible();
    await expect(sidebar.paymentLookupLink).toBeVisible();
    await expect(sidebar.taxSettingsLink).toBeVisible();
    await expect(sidebar.settlementsLink).toBeVisible();
  });
});
