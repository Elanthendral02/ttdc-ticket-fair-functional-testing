import { test, expect } from '../../src/fixtures';

/**
 * Sub Admin's own `/sub/tax-settings` — same shared global record as Super Admin's own
 * `/sa/tax-settings`. Confirmed live this is fully READ-ONLY for Sub Admin despite the Access
 * grid showing GST/Tax Settings as View+Edit (see DEF-012) — there is no Save Settings button
 * at all, so none of Super Admin's "rejects an invalid value on Save" tests apply here; nothing
 * in this file can ever persist a change, so there's no risk of racing Super Admin's own
 * write tests on the same shared record.
 */
test.describe('Sub Admin GST / Tax Settings @sub-admin @smoke', () => {
  test.beforeEach(async ({ subAdminTaxSettingsPage }) => {
    await subAdminTaxSettingsPage.goto();
  });

  test('loads the current settings', async ({ subAdminTaxSettingsPage }) => {
    await subAdminTaxSettingsPage.expectLoaded();
    await subAdminTaxSettingsPage.sidebar.expectActiveSection('GST / Tax Settings');
    await expect(subAdminTaxSettingsPage.gstRateInput).not.toBeEmpty();
    await expect(subAdminTaxSettingsPage.gstinInput).not.toBeEmpty();
    await expect(subAdminTaxSettingsPage.hsnCodeInput).not.toBeEmpty();
  });

  test('exposes the split type selector @regression', async ({ subAdminTaxSettingsPage }) => {
    await expect(subAdminTaxSettingsPage.splitTypeSelect).toBeVisible();
    await expect(subAdminTaxSettingsPage.gstEnabledSwitch).toBeChecked();
  });

  test('GST Enabled off disables GST Rate and Split Type', async ({ subAdminTaxSettingsPage }) => {
    await subAdminTaxSettingsPage.gstEnabledSwitch.click(); // client-side only — nothing to save
    await expect(subAdminTaxSettingsPage.gstRateInput).toBeDisabled();
    await expect(subAdminTaxSettingsPage.splitTypeSelect).toBeDisabled();
  });

  /**
   * Known defect (DEF-012): the Create Sub Admin Access grid lets a Super Admin check
   * GST/Tax Settings' "Edit" box for this account (confirmed live, see sub-admins.page.ts usage
   * in HANDOFF.md), but the page itself never exposes a Save control for Sub Admin — every field
   * stays interactively editable in the DOM (not disabled), but there's no way to ever submit a
   * change. Locks in the CURRENT (inconsistent) behavior on purpose.
   */
  test('DEF-012: Access grid grants Edit but no Save control exists', async ({
    page,
    subAdminTaxSettingsPage,
  }) => {
    await expect(subAdminTaxSettingsPage.saveButton).toHaveCount(0);
    await expect(
      page.getByText('Only the Super Admin can change GST / tax settings.'),
    ).toBeVisible();
    await expect(subAdminTaxSettingsPage.gstRateInput).toBeEditable();
    await expect(subAdminTaxSettingsPage.gstinInput).toBeEditable();
  });
});
