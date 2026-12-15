import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/**
 * Settlements at `/sa/settlements` — Super Admin's write-capable view, confirmed live to be a
 * materially different page from the Sub Admin one (`src/pages/sub-admin/settlements.page.ts`),
 * not just the same component at a different basePath (unlike ReportsPage/SubAdminReportsPage):
 * this one has a "Fetch from bank" action and no "view only" notice, where the Sub Admin page is
 * explicitly read-only. Kept as a separate, standalone page object rather than a shared base class
 * for that reason.
 *
 * Bank/gateway settlement reports are fetched directly (SBI ePay, Razorpay) — there is no manual
 * file-upload path on this dev environment at all (confirmed live; a prior QA-environment build
 * had an "Upload settlement file" button that doesn't exist here).
 *
 * Deliberately not exercising "Fetch from bank" here — it's a live SBI/Razorpay bank integration
 * call that writes real reconciliation state in a shared dev environment. Smoke coverage below
 * only confirms the UI renders correctly; a real fetch is left for a deliberate follow-up.
 */
export class SettlementsPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly infoBanner: Locator;
  readonly settlementReportsTab: Locator;
  readonly unsettledPaymentsTab: Locator;
  readonly fetchFromBankButton: Locator;
  readonly table: Locator;

  // Settlement reports tab filters.
  readonly settlementDateFilter: Locator;
  readonly bankGatewayFilter: Locator;
  /** Was a boolean "Only Problems" toggle — confirmed live 2026-12-16 this is now a "Has rows"
   * dropdown (All / presumably Yes-No equivalents) instead. */
  readonly hasRowsFilter: Locator;

  // Unsettled payments tab filters.
  readonly saleDateFilter: Locator;
  readonly settlementStatusFilter: Locator;
  readonly sourceFilter: Locator;
  readonly gatewayFilter: Locator;
  readonly searchInput: Locator;
  readonly overdueOnlyToggle: Locator;
  readonly exportExcelButton: Locator;
  readonly exportCsvButton: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Settlements', exact: true });
    // Confirmed live 2026-12-16: the subtitle copy was rewritten (was "Fetch the settlement
    // report from the bank or payment gateway...").
    this.infoBanner = page.getByText(/Settlement reports from Paytm, SBI ePay and Razorpay/);
    this.settlementReportsTab = page.getByRole('tab', { name: 'Settlement reports' });
    this.unsettledPaymentsTab = page.getByRole('tab', { name: 'Unsettled payments' });
    this.fetchFromBankButton = page.getByRole('button', { name: 'Fetch from bank' });
    this.table = page.getByRole('table');

    // Neither Select exposes an accessible name (no aria-label, confirmed live) — positional
    // index is the only reliable handle, in on-screen left-to-right order.
    this.settlementDateFilter = page.getByPlaceholder('All dates');
    this.bankGatewayFilter = page.getByRole('combobox').nth(0);
    this.hasRowsFilter = page.getByRole('combobox').nth(1);

    this.saleDateFilter = page.getByPlaceholder('All dates');
    this.settlementStatusFilter = page.getByRole('combobox').nth(0);
    this.sourceFilter = page.getByRole('combobox').nth(1);
    this.gatewayFilter = page.getByRole('combobox').nth(2);
    this.searchInput = page.getByPlaceholder('Ticket no, order ID, RRN, UTR');
    this.overdueOnlyToggle = page.getByRole('switch').nth(0);
    this.exportExcelButton = page.getByRole('button', { name: 'Excel' });
    this.exportCsvButton = page.getByRole('button', { name: 'CSV' });
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/settlements');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sa\/settlements$/);
  }
}
