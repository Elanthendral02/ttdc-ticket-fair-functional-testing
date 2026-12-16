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
   * DEF-011 confirmed FIXED on dev 2026-12-15 — the heading used to read "Super Admin Dashboard"
   * (copy-pasted from the Super Admin portal); now correctly reads its own name. Already asserted
   * as part of expectLoaded() above; this just names the defect for cross-reference.
   */
  test('DEF-011: dashboard heading now correctly reads "Sub Admin Dashboard"', async ({
    subAdminDashboardPage,
  }) => {
    await expect(subAdminDashboardPage.heading).toBeVisible();
  });

  test('sidebar hides Super-Admin-only sections', async ({ subAdminDashboardPage }) => {
    const { sidebar } = subAdminDashboardPage;
    await expect(sidebar.subAdminsLink).toHaveCount(0);
    await expect(sidebar.auditLogLink).toHaveCount(0);
    await expect(sidebar.generalSettingsLink).toHaveCount(0);
  });

  /**
   * Devices became Super-Admin-only on 11 Dec 2026, and the Payment Lookup link was hidden from
   * the Sub Admin sidebar on 14 Dec 2026 (both confirmed live) — neither is expected here anymore.
   * Audit Log is omitted too: it's only shown when that access is separately granted, which this
   * test account's default Access template doesn't include.
   */
  test('sidebar exposes the modules granted to this account', async ({ subAdminDashboardPage }) => {
    const { sidebar } = subAdminDashboardPage;
    await expect(sidebar.dashboardLink).toBeVisible();
    await expect(sidebar.eventsLink).toBeVisible();
    await expect(sidebar.employeesLink).toBeVisible();
    await expect(sidebar.reportsLink).toBeVisible();
    await expect(sidebar.gateEntriesLink).toBeVisible();
    await expect(sidebar.taxSettingsLink).toBeVisible();
    await expect(sidebar.settlementsLink).toBeVisible();
    await expect(sidebar.devicesLink).toHaveCount(0);
    await expect(sidebar.paymentLookupLink).toHaveCount(0);
  });
});
