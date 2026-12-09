import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Reports at `/sa/reports` — four tabs (Transactions, Counter, GST, Shift), each with its own filters/tables. */
export class ReportsPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly pageHeading: Locator;
  readonly transactionsTab: Locator;
  readonly counterReportsTab: Locator;
  readonly gstReportsTab: Locator;
  readonly shiftReportsTab: Locator;
  readonly dateRangeButton: Locator;
  readonly eventFilter: Locator;
  readonly resetButton: Locator;
  readonly applyFiltersButton: Locator;
  readonly searchInput: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.pageHeading = page.getByRole('heading', { name: 'Reports', exact: true });
    this.transactionsTab = page.getByRole('tab', { name: 'Transactions' });
    this.counterReportsTab = page.getByRole('tab', { name: 'Counter Reports' });
    this.gstReportsTab = page.getByRole('tab', { name: 'GST Reports' });
    this.shiftReportsTab = page.getByRole('tab', { name: 'Shift Reports' });
    this.dateRangeButton = page.getByLabel('Date range');
    this.eventFilter = page.getByRole('combobox', { name: 'Event' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.applyFiltersButton = page.getByRole('button', { name: 'Apply Filters' });
    this.searchInput = page.getByPlaceholder('Search by ticket no., visitor, bank ref…');
    this.table = page.getByRole('table');
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/reports');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.pageHeading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sa\/reports(\/transactions)?$/);
  }

  async expectTabHeading(name: string): Promise<void> {
    await expect(this.page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
}
