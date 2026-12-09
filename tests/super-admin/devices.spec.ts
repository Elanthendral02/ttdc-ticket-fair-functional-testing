import { test, expect } from '../../src/fixtures';

test.describe('Devices @super-admin @smoke', () => {
  test.beforeEach(async ({ devicesPage }) => {
    await devicesPage.goto();
  });

  test('loads the registered device list', async ({ devicesPage }) => {
    await devicesPage.expectLoaded();
    await devicesPage.sidebar.expectActiveSection('Devices');
    await expect(devicesPage.table).toBeVisible();
  });

  test('filters the list by name or hardware ID @regression', async ({ devicesPage }) => {
    await devicesPage.searchFor('zzz-no-such-device-zzz');
    await expect(devicesPage.table).toContainText(/no devices/i);
  });

  test('exposes type and status filters @regression', async ({ devicesPage }) => {
    await expect(devicesPage.typeFilter).toBeVisible();
    await expect(devicesPage.statusFilter).toBeVisible();
  });
});
