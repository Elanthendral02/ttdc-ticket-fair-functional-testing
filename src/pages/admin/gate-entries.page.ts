import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/**
 * Gate Entries report at `/sa/reports/gate-entries`. Confirmed live 2026-12-16 this now uses the
 * same report-style layout as every other Reports tab (Date range picker + Event filter +
 * Reset/Apply Filters, tabs instead of section headings) — the old standalone
 * Today/Yesterday/This Week buttons and separate From/To date fields are gone. The same 3 quick
 * presets still exist, just inside the Date range picker's own popover (opened by clicking the
 * "Date range" input) alongside a calendar and a "Done" button; each preset button still exposes
 * its selected state via aria-pressed, same as before.
 */
export class GateEntriesPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminGateEntriesPage. Confirmed live
   * both paths render the identical component. */
  protected readonly basePath: string = '/sa';

  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly dateRangeInput: Locator;
  readonly eventFilter: Locator;
  readonly resetButton: Locator;
  readonly applyFiltersButton: Locator;
  readonly excelButton: Locator;
  readonly csvButton: Locator;
  readonly personsAdmittedTile: Locator;
  readonly scansTile: Locator;
  readonly rejectedTile: Locator;
  readonly mostCommonReasonTile: Locator;
  readonly byDayTab: Locator;
  readonly byGateEmployeeTab: Locator;
  readonly scansTab: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Gate Entries' }).first();
    this.dateRangeInput = page.getByLabel('Date range');
    this.eventFilter = page.getByRole('combobox', { name: 'Event' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.applyFiltersButton = page.getByRole('button', { name: 'Apply Filters' });
    this.excelButton = page.getByRole('button', { name: 'Excel' });
    this.csvButton = page.getByRole('button', { name: 'CSV' });
    this.personsAdmittedTile = page.getByText('Persons admitted').locator('..');
    // "Scans" exact-text also matches the "Scans" tab below (see byDayTab/scansTab) — both
    // resolve via getByText + "..", so this must be narrowed to the first (the summary tile,
    // which renders before the tabs in DOM order — confirmed live).
    this.scansTile = page.getByText('Scans', { exact: true }).locator('..').first();
    this.rejectedTile = page.getByText('Rejected', { exact: true }).locator('..');
    this.mostCommonReasonTile = page.getByText('Most common reason').locator('..');
    this.byDayTab = page.getByRole('tab', { name: 'By day' });
    this.byGateEmployeeTab = page.getByRole('tab', { name: 'By gate employee' });
    this.scansTab = page.getByRole('tab', { name: 'Scans' });
  }

  override async goto(): Promise<void> {
    await super.goto(`${this.basePath}/reports/gate-entries`);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(new RegExp(`${this.basePath}/reports/gate-entries$`));
  }

  /** Opens the Date range picker, clicks one of its 3 presets ("Today" | "Yesterday" |
   * "This Week"), and closes the popover via "Done" — leaving Apply Filters for the caller, same
   * as the Event filter elsewhere in Reports. */
  async pickDateRangePreset(preset: 'Today' | 'Yesterday' | 'This Week'): Promise<void> {
    await this.dateRangeInput.click();
    const presetButton = this.page.getByRole('button', { name: preset, exact: true });
    await presetButton.click();
    await expect(presetButton).toHaveAttribute('aria-pressed', 'true');
    await this.page.getByRole('button', { name: 'Done' }).click();
  }
}
