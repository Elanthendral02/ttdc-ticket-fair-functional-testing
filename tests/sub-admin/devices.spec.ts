import { test, expect } from '../../src/fixtures';

/** Devices became a Super-Admin-only screen as of 11 Dec 2026 (confirmed live) — a Sub Admin has
 * no Devices link in the sidebar at all (see dashboard.spec.ts's own sidebar test), and
 * navigating straight to `/sub/devices` bounces to their own dashboard instead of rendering the
 * device list. The list/filter functionality itself is still covered, just under the Super Admin
 * role (tests/super-admin/devices.spec.ts) — there's nothing Sub-Admin-specific left to filter
 * here. */
test.describe('Sub Admin devices @sub-admin @smoke', () => {
  test('/sub/devices redirects away instead of showing a device list', async ({
    subAdminDevicesPage,
    page,
  }) => {
    await subAdminDevicesPage.goto();
    await expect(page).not.toHaveURL(/\/sub\/devices$/);
    await expect(subAdminDevicesPage.table).toBeHidden();
  });
});
