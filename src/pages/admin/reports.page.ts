import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Reports at `/sa/reports` — five tabs (Transactions, Counter, Employee, GST, Shift), each with
 * its own filters/tables. */
export class ReportsPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminReportsPage. */
  protected readonly basePath: string = '/sa';

  readonly sidebar: SidebarComponent;
  readonly pageHeading: Locator;
  readonly transactionsTab: Locator;
  readonly counterReportsTab: Locator;
  readonly employeeReportsTab: Locator;
  readonly gstReportsTab: Locator;
  readonly shiftReportsTab: Locator;
  readonly dateRangeButton: Locator;
  readonly eventFilter: Locator;
  /** Only present on the Transactions tab. */
  readonly salesFilter: Locator;
  /** Only present on the Transactions tab. */
  readonly gatewayFilter: Locator;
  /** Only present on the Transactions tab. */
  readonly statusFilter: Locator;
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
    this.employeeReportsTab = page.getByRole('tab', { name: 'Employee Reports' });
    this.gstReportsTab = page.getByRole('tab', { name: 'GST Reports' });
    this.shiftReportsTab = page.getByRole('tab', { name: 'Shift Reports' });
    this.dateRangeButton = page.getByLabel('Date range');
    this.eventFilter = page.getByRole('combobox', { name: 'Event' });
    this.salesFilter = page.getByRole('combobox', { name: 'Sales' });
    this.gatewayFilter = page.getByRole('combobox', { name: 'Gateway' });
    this.statusFilter = page.getByRole('combobox', { name: 'Status' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.applyFiltersButton = page.getByRole('button', { name: 'Apply Filters' });
    // Confirmed live 2026-12-16: shortened from "Search by ticket no., visitor, bank ref…".
    this.searchInput = page.getByPlaceholder('Search by ticket no.');
    this.table = page.getByRole('table');
  }

  /** Opens the Event combobox, types into its own search box, and picks the matching option —
   * confirmed live this dropdown has its own typeahead search, separate from the page-level
   * ticket/visitor search box. */
  async selectEvent(eventName: string): Promise<void> {
    await this.eventFilter.click();
    await this.page.getByRole('textbox', { name: 'Search' }).fill(eventName);
    await this.page.getByText(eventName, { exact: true }).click();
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

  /** Real transaction rows currently rendered — the only reliable signal that a filter/search
   * actually narrowed anything, since the summary tiles and the "X of Y" count above the table
   * don't reflect the free-text search box (confirmed live). Excludes the Transactions tab's own
   * "Page total" row, which is also a `tbody tr` (confirmed live via its cell text) but is a
   * running-total footer, not a transaction — counting it as a row was the root cause of an
   * earlier false "search never narrows" finding (DEF-019, later retracted): a search correctly
   * narrowed to 1 real match still left 2 `tbody tr` elements (1 data + 1 footer). */
  tableRows(): Locator {
    return this.table.locator('tbody tr').filter({ hasNotText: 'Page total' });
  }

  /** The "Total Tickets Sold" summary tile's container, for reading its value text. */
  totalTicketsSoldTile(): Locator {
    return this.page.getByText('Total Tickets Sold').locator('..');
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
