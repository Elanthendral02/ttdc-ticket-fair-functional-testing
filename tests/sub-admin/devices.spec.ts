import { test, expect } from '../../src/fixtures';

/** Sub Admin's own `/sub/devices` — same read-only component as Super Admin's `/sa/devices`
 * (this account's sidebar shows Devices despite it not being an Access-grid row — confirmed
 * live it's always-on for every Sub Admin, same as Payment Lookup and Settlements). */
test.describe('Sub Admin devices @sub-admin @smoke', () => {
  test.beforeEach(async ({ subAdminDevicesPage }) => {
    await subAdminDevicesPage.goto();
  });

  test('loads the registered device list', async ({ subAdminDevicesPage }) => {
    await subAdminDevicesPage.expectLoaded();
    await subAdminDevicesPage.sidebar.expectActiveSection('Devices');
    await expect(subAdminDevicesPage.table).toBeVisible();
  });

  test('filters the list by name or hardware ID @regression', async ({ subAdminDevicesPage }) => {
    await subAdminDevicesPage.searchFor('zzz-no-such-device-zzz');
    await expect(subAdminDevicesPage.table).toContainText(/no devices/i);
  });

  test('exposes type and status filters @regression', async ({ subAdminDevicesPage }) => {
    await expect(subAdminDevicesPage.typeFilter).toBeVisible();
    await expect(subAdminDevicesPage.statusFilter).toBeVisible();
  });
});
