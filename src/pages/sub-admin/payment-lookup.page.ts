import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/**
 * Sub Admin's Payment Lookup at `/sub/payment-lookup` — a read-only search/filter tool for
 * finding a single payment (ticket no, mobile, order ID, RRN, UTR or payment ref) and checking
 * its status/settlement. No Super Admin equivalent page object exists yet (that module hasn't
 * been covered on the Super Admin side either), so this is built fresh rather than subclassed.
 */
export class PaymentLookupPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly searchInput: Locator;
  readonly channelFilter: Locator;
  readonly statusFilter: Locator;
  readonly eventFilter: Locator;
  readonly sortSelect: Locator;
  readonly allStatusButton: Locator;
  readonly needsAttentionButton: Locator;
  readonly paidButton: Locator;
  readonly pendingButton: Locator;
  readonly refundDueButton: Locator;
  readonly moreFiltersButton: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Payment Lookup', exact: true });
    this.searchInput = page.getByPlaceholder(
      'Search ticket no, mobile, order ID, RRN, UTR or payment ref',
    );
    // Each combobox exposes only its FIELD label via aria-label, not the current value (the
    // value is plain text content) — confirmed live, same pattern as Devices' Type/Status
    // filters on the Super Admin side.
    this.channelFilter = page.getByRole('combobox', { name: 'Channel', exact: true });
    this.statusFilter = page.getByRole('combobox', { name: 'Status', exact: true });
    this.eventFilter = page.getByRole('combobox', { name: 'Event', exact: true });
    this.sortSelect = page.getByRole('combobox', { name: 'Sort by' });
    this.allStatusButton = page.getByRole('button', { name: 'All', exact: true });
    this.needsAttentionButton = page.getByRole('button', { name: 'Needs attention' });
    this.paidButton = page.getByRole('button', { name: 'Paid', exact: true });
    this.pendingButton = page.getByRole('button', { name: 'Pending', exact: true });
    this.refundDueButton = page.getByRole('button', { name: 'Refund due' });
    this.moreFiltersButton = page.getByRole('button', { name: /More filters/ });
  }

  override async goto(): Promise<void> {
    await super.goto('/sub/payment-lookup');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sub\/payment-lookup$/);
  }

  async searchFor(query: string): Promise<void> {
    await this.searchInput.fill(query);
  }
}
