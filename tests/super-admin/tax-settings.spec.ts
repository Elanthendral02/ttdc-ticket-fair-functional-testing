import { test, expect } from '../../src/fixtures';

/**
 * This is a single global settings record (not a list), and it's live, shared QA data used by
 * every event's pricing/GST calculations. Tests only exercise client-side validation and never
 * click Save with modified values, so the stored settings are never actually changed.
 */
test.describe('GST / Tax Settings @super-admin @smoke', () => {
  test.beforeEach(async ({ taxSettingsPage }) => {
    await taxSettingsPage.goto();
  });

  test('loads the current settings', async ({ taxSettingsPage }) => {
    await taxSettingsPage.expectLoaded();
    await taxSettingsPage.sidebar.expectActiveSection('GST / Tax Settings');
    await expect(taxSettingsPage.gstRateInput).not.toBeEmpty();
    await expect(taxSettingsPage.gstinInput).not.toBeEmpty();
    await expect(taxSettingsPage.hsnCodeInput).not.toBeEmpty();
  });

  test('exposes the split type and pricing mode selectors @regression', async ({
    taxSettingsPage,
  }) => {
    await expect(taxSettingsPage.splitTypeSelect).toBeVisible();
    await expect(taxSettingsPage.pricingModeSelect).toBeVisible();
    await expect(taxSettingsPage.gstEnabledSwitch).toBeChecked();
  });

  test('rejects a GST rate outside 0-100 without saving @regression', async ({
    page,
    taxSettingsPage,
  }) => {
    await taxSettingsPage.gstRateInput.fill('150');
    await taxSettingsPage.saveButton.click();
    await taxSettingsPage.expectRateOutOfRangeError();
    await expect(page).toHaveURL(/\/sa\/tax-settings$/);
  });

  test('requires a GST rate when the field is cleared @regression', async ({ taxSettingsPage }) => {
    await taxSettingsPage.gstRateInput.fill('');
    await taxSettingsPage.saveButton.click();
    await taxSettingsPage.expectRateOutOfRangeError();
  });
});
