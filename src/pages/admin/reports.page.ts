import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Reports at `/sa/reports` — four tabs (Transactions, Counter, GST, Shift), each with its own filters/tables. */
export class ReportsPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminReportsPage. */
  protected readonly basePath: string = '/sa';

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
    await super.goto(`${this.basePath}/reports`);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.pageHeading).toBeVisible();
    await expect(this.page).toHaveURL(new RegExp(`${this.basePath}/reports(/transactions)?$`));
  }

  async expectTabHeading(name: string): Promise<void> {
    await expect(this.page.getByRole('heading', { name, exact: true })).toBeVisible();
  }

  /**
   * Reads the GST Reports table's bold "Total" row (Date | Tickets | Taxable Value ₹ | CGST ₹ |
   * SGST ₹ | IGST ₹ | Round-off ₹ | Total ₹) and parses it to numbers. This reflects each
   * ticket's tax as it was LOCKED IN at the time it was sold — changing the live GST Rate/Split
   * Type afterward does not retroactively recompute historical rows here (confirmed live), so
   * this is only meaningful as a snapshot of the CURRENT configuration's effect on past sales,
   * not a live preview of a hypothetical new rate.
   */
  async readGstTotalsRow(): Promise<{
    tickets: number;
    taxable: number;
    cgst: number;
    sgst: number;
    igst: number;
    roundOff: number;
    total: number;
  }> {
    const parseMoney = (text = '') => Number(text.replace(/[₹,]/g, '').trim());
    const row = this.table.locator('tr', { hasText: 'Total' }).last();
    const cells = await row.locator('td').allInnerTexts();
    return {
      tickets: Number(cells[1] ?? ''),
      taxable: parseMoney(cells[2]),
      cgst: parseMoney(cells[3]),
      sgst: parseMoney(cells[4]),
      igst: parseMoney(cells[5]),
      roundOff: parseMoney(cells[6]),
      total: parseMoney(cells[7]),
    };
  }
}
