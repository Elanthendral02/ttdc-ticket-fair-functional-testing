import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';

export type PaymentMode = 'Cash' | 'Paytm (online)' | 'SBI ePay (online)';

/**
 * Counter employee's Web Counter POS at `/counter/issue` — confirmed live 2026-12-15. Reached via
 * the SAME `/login` page as every other role (no separate device/app URL needed for the web
 * variant — `env.COUNTER_URL` in this project was set up for a dedicated POS device app that was
 * never provided; the web counter doesn't need it). Landing here requires the logged-in
 * employee's assigned event to actually be running *right now* (today, within its daily Timings
 * window) — confirmed live: outside that window the login redirects straight back to /login with
 * "Your event is not running today, so no counter can be opened."
 */
export class CounterIssuePage extends BasePage {
  readonly openingCashInput: Locator;
  readonly startShiftButton: Locator;
  readonly visitorNameInput: Locator;
  readonly visitorMobileInput: Locator;
  readonly confirmAndPrintButton: Locator;
  readonly resetButton: Locator;
  readonly issuedToast: Locator;
  readonly closedForDayNotice: Locator;
  readonly historyTab: Locator;
  readonly issueTicketTab: Locator;

  constructor(page: Page) {
    super(page);
    this.openingCashInput = page.getByLabel(/Opening cash in drawer/i);
    this.startShiftButton = page.getByRole('button', { name: 'Start shift' });
    this.visitorNameInput = page.getByLabel('Name');
    this.visitorMobileInput = page.getByLabel('Mobile');
    this.confirmAndPrintButton = page.getByRole('button', { name: 'Confirm & Print' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.issuedToast = page.getByRole('alert').filter({ hasText: 'Ticket issued' });
    this.closedForDayNotice = page.getByText('The ticket counter has closed for the day');
    this.historyTab = page.getByRole('tab', { name: 'History' });
    this.issueTicketTab = page.getByRole('tab', { name: 'Issue Ticket' });
  }

  override async goto(): Promise<void> {
    await super.goto('/counter/issue');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/counter\/issue$/);
    // Confirmed live: under parallel load the ticket-category data can take noticeably longer
    // than the default 15s action timeout to arrive, so a quantity button's own `.click()` can
    // time out waiting for something that was simply never going to appear that fast — waiting
    // here instead, with a longer budget, on a heading that's always present once categories have
    // loaded is a much more reliable readiness signal than any individual button.
    await expect(this.page.getByText('Ticket Quantities')).toBeVisible({ timeout: 30_000 });
  }

  /** No-op if the shift is already open (the dialog only appears once per device/day). */
  async startShiftIfPrompted(openingCash = '0'): Promise<void> {
    if (await this.startShiftButton.isVisible().catch(() => false)) {
      await this.openingCashInput.fill(openingCash);
      await this.startShiftButton.click();
      await expect(this.page.getByRole('alert').filter({ hasText: 'Shift started' })).toBeVisible();
    }
  }

  quantityPlusButton(categoryNameEnglish: string): Locator {
    return this.page.getByRole('button', { name: `${categoryNameEnglish} +` });
  }

  quantityMinusButton(categoryNameEnglish: string): Locator {
    return this.page.getByRole('button', { name: `${categoryNameEnglish} −` });
  }

  /** Clicks a category's "+" button `count` times. */
  async addTickets(categoryNameEnglish: string, count: number): Promise<void> {
    const plus = this.quantityPlusButton(categoryNameEnglish);
    for (let i = 0; i < count; i++) {
      await plus.click();
    }
  }

  async selectPaymentMode(mode: PaymentMode): Promise<void> {
    await this.page.getByRole('button', { name: mode, exact: true }).click();
  }

  async confirmAndPrint(): Promise<void> {
    await this.confirmAndPrintButton.click();
  }

  /** Reads the just-issued ticket number from the "Reprint Last Ticket (TTF-...)" control. */
  async lastTicketNumber(): Promise<string> {
    const text = await this.page.getByText(/Reprint Last Ticket \(/).innerText();
    return text.match(/\(([^)]+)\)/)?.[1] ?? '';
  }

  historyRow(ticketNumber: string): Locator {
    return this.page.getByRole('row').filter({ hasText: ticketNumber });
  }
}
