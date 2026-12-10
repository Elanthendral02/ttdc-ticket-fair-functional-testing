import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Full snapshot of the settings form, for capture-before/restore-after write tests. */
export interface TaxSettingsSnapshot {
  gstEnabled: boolean;
  gstRate: string;
  splitType: string;
  gstin: string;
  hsnCode: string;
  roundOff: boolean;
}

/** GST / Tax Settings form at `/sa/tax-settings` — a single global settings record, not a list. */
export class TaxSettingsPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminTaxSettingsPage. */
  protected readonly basePath: string = '/sa';

  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly gstEnabledSwitch: Locator;
  readonly gstRateInput: Locator;
  readonly splitTypeSelect: Locator;
  readonly gstinInput: Locator;
  readonly hsnCodeInput: Locator;
  readonly roundOffSwitch: Locator;
  readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'GST / Tax Settings' });
    this.gstEnabledSwitch = page.getByRole('switch', { name: 'GST Enabled' });
    this.gstRateInput = page.getByLabel('GST Rate (%)');
    this.splitTypeSelect = page.getByRole('combobox', { name: 'Split Type' });
    this.gstinInput = page.getByLabel('GSTIN');
    this.hsnCodeInput = page.getByLabel('HSN / SAC Code');
    this.roundOffSwitch = page.getByRole('switch', { name: 'Round off to nearest ₹1' });
    this.saveButton = page.getByRole('button', { name: 'Save Settings' });
  }

  override async goto(): Promise<void> {
    await super.goto(`${this.basePath}/tax-settings`);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(new RegExp(`${this.basePath}/tax-settings$`));
  }

  async expectRateOutOfRangeError(): Promise<void> {
    await expect(this.page.getByText('Must be between 0 and 100')).toBeVisible();
  }

  async expectInvalidGstinError(): Promise<void> {
    await expect(
      this.page.getByText('Enter a valid 15-character GSTIN, e.g. 33AAAAA0000A1Z5'),
    ).toBeVisible();
  }

  /**
   * Saving shows 2 elements containing this text at once (a toast and an inline in-form banner,
   * one with a trailing period, one without) — `.first()` instead of asserting on the bare
   * locator, which is a strict-mode violation (2 matches).
   */
  async expectSavedToast(): Promise<void> {
    await expect(this.page.getByText('Tax settings saved').first()).toBeVisible();
  }

  async submitSave(): Promise<void> {
    await this.saveButton.click();
  }

  async selectSplitType(name: 'CGST + SGST (intra-state)' | 'IGST'): Promise<void> {
    await this.splitTypeSelect.click();
    await this.page.getByRole('option', { name }).click();
  }

  /** Reads every field on a freshly-loaded page — call right after `goto()`. */
  async captureSnapshot(): Promise<TaxSettingsSnapshot> {
    return {
      gstEnabled: await this.gstEnabledSwitch.isChecked(),
      gstRate: await this.gstRateInput.inputValue(),
      splitType: await this.splitTypeSelect.innerText(),
      gstin: await this.gstinInput.inputValue(),
      hsnCode: await this.hsnCodeInput.inputValue(),
      roundOff: await this.roundOffSwitch.isChecked(),
    };
  }

  /**
   * Restores every field to a previously captured snapshot and saves — used in an `afterEach` so
   * a write test restores the live shared settings even if it fails partway through (confirmed
   * the hard way: a crashed exploration script once left the live GST Rate stuck at a test value
   * until the next manual check caught it).
   */
  async restoreSnapshot(snapshot: TaxSettingsSnapshot): Promise<void> {
    if ((await this.gstEnabledSwitch.isChecked()) !== snapshot.gstEnabled) {
      await this.gstEnabledSwitch.click();
    }
    await this.gstRateInput.fill(snapshot.gstRate);
    const currentSplit = await this.splitTypeSelect.innerText();
    if (currentSplit !== snapshot.splitType) {
      await this.selectSplitType(snapshot.splitType as 'CGST + SGST (intra-state)' | 'IGST');
    }
    await this.gstinInput.fill(snapshot.gstin);
    await this.hsnCodeInput.fill(snapshot.hsnCode);
    if ((await this.roundOffSwitch.isChecked()) !== snapshot.roundOff) {
      await this.roundOffSwitch.click();
    }
    await this.submitSave();
    await this.expectSavedToast();
  }
}
