import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** GST / Tax Settings form at `/sa/tax-settings` — a single global settings record, not a list. */
export class TaxSettingsPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly gstEnabledSwitch: Locator;
  readonly gstRateInput: Locator;
  readonly splitTypeSelect: Locator;
  readonly pricingModeSelect: Locator;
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
    this.pricingModeSelect = page.getByRole('combobox', { name: 'Pricing Mode' });
    this.gstinInput = page.getByLabel('GSTIN');
    this.hsnCodeInput = page.getByLabel('HSN / SAC Code');
    this.roundOffSwitch = page.getByRole('switch', { name: 'Round off to nearest ₹1' });
    this.saveButton = page.getByRole('button', { name: 'Save Settings' });
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/tax-settings');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sa\/tax-settings$/);
  }

  async expectRateOutOfRangeError(): Promise<void> {
    await expect(this.page.getByText('Must be between 0 and 100')).toBeVisible();
  }
}
