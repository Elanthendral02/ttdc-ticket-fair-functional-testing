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

  /**
   * Was "GST Enabled off disables GST Rate and Split Type" (toggling the switch client-side to
   * confirm the dependency) — confirmed live 2026-12-15 that the GST Enabled switch itself is
   * now disabled too, alongside every other field on this page (see DEF-012). Nothing left to
   * toggle, so this just confirms the switch is part of the same now-fully-disabled page.
   */
  test('GST Enabled switch is disabled, consistent with the rest of the page', async ({
    subAdminTaxSettingsPage,
  }) => {
    await expect(subAdminTaxSettingsPage.gstEnabledSwitch).toBeDisabled();
    await expect(subAdminTaxSettingsPage.gstRateInput).toBeDisabled();
    await expect(subAdminTaxSettingsPage.splitTypeSelect).toBeDisabled();
  });

  /**
   * DEF-012 confirmed FIXED on dev 2026-12-15 — previously every field stayed interactively
   * editable in the DOM despite there being no Save control for Sub Admin at all (a confusing
   * inconsistency); now the fields are properly disabled too, matching the "view only" messaging.
   */
  test('DEF-012: no Save control exists, and the fields are now properly disabled', async ({
    page,
    subAdminTaxSettingsPage,
  }) => {
    await expect(subAdminTaxSettingsPage.saveButton).toHaveCount(0);
    await expect(
      page.getByText('Only the Super Admin can change GST / tax settings.'),
    ).toBeVisible();
    await expect(subAdminTaxSettingsPage.gstRateInput).toBeDisabled();
    await expect(subAdminTaxSettingsPage.gstinInput).toBeDisabled();
  });
});
