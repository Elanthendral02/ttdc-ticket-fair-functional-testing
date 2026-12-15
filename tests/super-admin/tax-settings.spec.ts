import { test, expect } from '../../src/fixtures';
import type { TaxSettingsSnapshot } from '../../src/pages/admin/tax-settings.page';

/**
 * This whole file runs serially (one test at a time, never across parallel workers) — Tax
 * Settings is ONE single shared global record, not per-test isolated data like Events/Employees,
 * so two "write" tests running concurrently would race on the same record (one test's capture +
 * restore could clobber another's in-flight change). The read-only GST Reports math test is
 * included in the same serial run so it never reads settings mid-mutation by another test either.
 */
test.describe.configure({ mode: 'serial' });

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

  test('exposes the split type selector @regression', async ({ taxSettingsPage }) => {
    // Pricing Mode selector was removed by an app deployment (confirmed live, documented as a
    // pre-existing app change in HANDOFF.md) — no longer asserted here. This file also now runs
    // in serial mode (see test.describe.configure above), so a stale assertion against a removed
    // element would cascade-skip every later test in the file, not just fail this one.
    await expect(taxSettingsPage.splitTypeSelect).toBeVisible();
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

  test('rejects an invalid GSTIN format without saving @regression', async ({
    page,
    taxSettingsPage,
  }) => {
    await taxSettingsPage.gstinInput.fill('INVALID123');
    await taxSettingsPage.saveButton.click();
    await taxSettingsPage.expectInvalidGstinError();
    await expect(page).toHaveURL(/\/sa\/tax-settings$/);
  });

  test('GST Enabled off disables GST Rate and Split Type', async ({ taxSettingsPage }) => {
    await taxSettingsPage.gstEnabledSwitch.click(); // never saved — toggled back by test end via fixture reload
    await expect(taxSettingsPage.gstRateInput).toBeDisabled();
    await expect(taxSettingsPage.splitTypeSelect).toBeDisabled();
  });
});

/**
 * These tests actually click Save with a REAL modified value on the live, shared GST settings —
 * every other test in this file deliberately avoids that. Each test captures the full settings
 * snapshot in `beforeEach` and restores it in `afterEach` UNCONDITIONALLY (even if the test body
 * throws), so the shared settings are never left in a modified state. Confirmed live: GST Reports
 * reflects each ticket's tax as LOCKED IN at the time it was sold — changing the rate here does
 * NOT retroactively recompute already-reported figures, so there is no "live price preview" to
 * check post-save without an actual new ticket sale (which needs the Counter/Gate apps or public
 * checkout — not set up in this project, see HANDOFF.md).
 */
test.describe('GST / Tax Settings — live save @super-admin @write', () => {
  let snapshot: TaxSettingsSnapshot;

  test.beforeEach(async ({ taxSettingsPage }) => {
    await taxSettingsPage.goto();
    snapshot = await taxSettingsPage.captureSnapshot();
  });

  test.afterEach(async ({ taxSettingsPage }) => {
    await taxSettingsPage.goto();
    await taxSettingsPage.restoreSnapshot(snapshot);
  });

  test('GST Rate change persists after save and reload', async ({ page, taxSettingsPage }) => {
    const changedRate = snapshot.gstRate === '12' ? '15' : '12';
    await taxSettingsPage.gstRateInput.fill(changedRate);
    await taxSettingsPage.submitSave();
    await taxSettingsPage.expectSavedToast();

    await taxSettingsPage.goto();
    await expect(taxSettingsPage.gstRateInput).toHaveValue(changedRate);
    await expect(page).toHaveURL(/\/sa\/tax-settings$/);
  });

  test('GST Rate boundary 0 is valid and saves', async ({ taxSettingsPage }) => {
    await taxSettingsPage.gstRateInput.fill('0');
    await taxSettingsPage.submitSave();
    await taxSettingsPage.expectSavedToast();

    await taxSettingsPage.goto();
    await expect(taxSettingsPage.gstRateInput).toHaveValue('0');
  });

  test('GST Rate boundary 100 is valid and saves', async ({ taxSettingsPage }) => {
    await taxSettingsPage.gstRateInput.fill('100');
    await taxSettingsPage.submitSave();
    await taxSettingsPage.expectSavedToast();

    await taxSettingsPage.goto();
    await expect(taxSettingsPage.gstRateInput).toHaveValue('100');
  });

  test('Split Type has only one option (CGST + SGST), no way to switch to IGST', async ({
    page,
    taxSettingsPage,
  }) => {
    // Confirmed live 2026-12-15: "IGST" is no longer offered at all — opening the dropdown shows
    // only "CGST + SGST (intra-state)", so there's nothing to change or persist here anymore.
    // Previously both options existed and this test toggled between them; same class of change as
    // the removed "Pricing Mode" selector (see this file's other notes).
    await taxSettingsPage.splitTypeSelect.click();
    await expect(page.getByRole('option')).toHaveCount(1);
    await expect(page.getByRole('option', { name: 'CGST + SGST (intra-state)' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'IGST' })).toHaveCount(0);
  });
});

/**
 * DEF-010 (see docs/qa-reports/super-admin/defects.json — the frozen QA snapshot, where it's
 * still Open): confirmed FIXED on dev 2026-12-15. The field now filters to digits-only as typed
 * (a symbols-only value collapses to empty, mixed letters+digits keep only the digits) and has a
 * maxlength of 8, matching real HSN/SAC code format — confirmed via direct live testing, not
 * guessed. Restored via the same afterEach pattern as the live-save block above.
 */
test.describe('GST / Tax Settings — character-class validation (fixed on dev) @super-admin @write', () => {
  let snapshot: TaxSettingsSnapshot;

  test.beforeEach(async ({ taxSettingsPage }) => {
    await taxSettingsPage.goto();
    snapshot = await taxSettingsPage.captureSnapshot();
  });

  test.afterEach(async ({ taxSettingsPage }) => {
    await taxSettingsPage.goto();
    await taxSettingsPage.restoreSnapshot(snapshot);
  });

  test('DEF-010: HSN/SAC Code now filters to digits-only and validates the length', async ({
    page,
    taxSettingsPage,
  }) => {
    await taxSettingsPage.hsnCodeInput.fill('!!!');
    await expect(taxSettingsPage.hsnCodeInput).toHaveValue('');

    await taxSettingsPage.hsnCodeInput.fill('abc123');
    await expect(taxSettingsPage.hsnCodeInput).toHaveValue('123');

    // A real format check too, not just character filtering: anything other than exactly 4, 6
    // or 8 digits is rejected on Save with a specific message (confirmed live).
    await taxSettingsPage.submitSave();
    await expect(
      page.getByText('Enter a valid HSN / SAC code: 4, 6 or 8 digits, e.g. 999692'),
    ).toBeVisible();

    await taxSettingsPage.hsnCodeInput.fill('123456');
    await taxSettingsPage.submitSave();
    await taxSettingsPage.expectSavedToast();
    await taxSettingsPage.goto();
    await expect(taxSettingsPage.hsnCodeInput).toHaveValue('123456');
  });
});

/**
 * Read-only verification that the GST Reports figures are mathematically consistent with the
 * CURRENT live settings (GST Rate / Split Type / Round-off) — no Save is ever clicked here.
 * Confirmed live: this report reflects each ticket's tax as it was computed AT THE TIME OF SALE,
 * not a live recalculation, so this only verifies "the math is internally consistent for
 * whatever is currently configured," not "a just-changed rate retroactively updates history."
 */
test.describe('GST / Tax Settings — GST Reports math (read-only) @super-admin @regression', () => {
  test('Taxable + CGST + SGST + IGST + Round-off equals Total, and CGST+SGST matches the configured rate', async ({
    taxSettingsPage,
    reportsPage,
  }) => {
    await taxSettingsPage.goto();
    const settings = await taxSettingsPage.captureSnapshot();

    await reportsPage.goto();
    await reportsPage.gstReportsTab.click();
    await reportsPage.expectTabHeading('GST Reports');
    const totals = await reportsPage.readGstTotalsRow();

    const sumOfParts = totals.taxable + totals.cgst + totals.sgst + totals.igst + totals.roundOff;
    expect(Math.abs(sumOfParts - totals.total)).toBeLessThan(0.02); // sub-paisa float rounding only

    const configuredRate = Number(settings.gstRate) / 100;
    const actualTaxCollected = totals.cgst + totals.sgst + totals.igst;
    const expectedTax = totals.taxable * configuredRate;
    // Allow a small tolerance for per-ticket rounding before the day's figures are summed.
    expect(Math.abs(actualTaxCollected - expectedTax)).toBeLessThan(
      Math.max(1, totals.tickets * 0.1),
    );
  });
});
