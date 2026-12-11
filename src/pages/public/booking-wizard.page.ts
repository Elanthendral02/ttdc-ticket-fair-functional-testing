import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';

export type PaymentGateway = 'iob' | 'sbi';

export interface ContactDetails {
  mobile: string;
  fullName: string;
  email?: string;
}

/**
 * The 3-step guest booking wizard at `/shop/events/{id}/{date,tickets,review}` — confirmed live,
 * reached from the event detail page's "Book tickets" button.
 *
 * Step 3 (Review & Pay) ends at a REAL payment gateway (Paytm, "Secured by Indian Overseas Bank
 * payment gateway" / SBI — confirmed live, not a sandbox indicator anywhere on the page). This
 * class deliberately provides no method that clicks the Pay button — only `expectReadyToPay()`,
 * which asserts the button is visible/enabled/correctly priced and stops there. Never add a
 * "pay" or "completeBooking" method here that clicks it; initiating a real payment transaction
 * is out of scope for automated testing and is blocked at the tooling level for exactly this
 * reason.
 */
export class BookingWizardPage extends BasePage {
  readonly continueButton: Locator;
  readonly backButton: Locator;

  constructor(page: Page) {
    super(page);
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.backButton = page.getByRole('button', { name: 'Back' });
  }

  // ---------------------------------------------------------------- Step 1: Date --------------

  /** A calendar day button's accessible name is "<Weekday>, <D> <Mon> <YYYY>" when open for
   * booking, or "..., not open for booking" when it isn't (confirmed live — the suffix, not a
   * disabled/greyed style, is what distinguishes them; both render the same visually). */
  private dayButton(ariaLabel: string): Locator {
    return this.page.getByRole('button', { name: ariaLabel, exact: true });
  }

  /** Every calendar day currently rendered, with its open/closed state — confirmed live via each
   * button's own accessible name rather than assumed from a CSS class. Waits for the calendar's
   * own month heading first — the day grid renders client-side after the `/date` route change,
   * so reading immediately can otherwise race ahead of it. */
  async readCalendarDays(): Promise<Array<{ label: string; open: boolean }>> {
    await this.page
      .getByRole('button', { name: /^\w+, \d+ \w+ \d{4}/ })
      .first()
      .waitFor();
    const buttons = await this.page.locator('button[aria-label]').all();
    const days: Array<{ label: string; open: boolean }> = [];
    for (const b of buttons) {
      const label = await b.getAttribute('aria-label');
      if (label && /^\w+, \d+ \w+ \d{4}/.test(label)) {
        days.push({ label, open: !label.includes('not open for booking') });
      }
    }
    return days;
  }

  async expectNoOpenDates(): Promise<void> {
    const days = await this.readCalendarDays();
    expect(days.some((d) => d.open)).toBe(false);
  }

  /** Selects the first open day found and returns its label (e.g. "Friday, 11 Dec 2026") — throws
   * if none are open, since every caller needs a real date to proceed. */
  async selectFirstOpenDate(): Promise<string> {
    const days = await this.readCalendarDays();
    const firstOpen = days.find((d) => d.open);
    if (!firstOpen) throw new Error('No open calendar day found to select.');
    await this.dayButton(firstOpen.label).click();
    return firstOpen.label;
  }

  // ---------------------------------------------------------------- Step 2: Tickets ------------

  increaseButton(category: string): Locator {
    return this.page.getByRole('button', { name: `Increase ${category} tickets` });
  }

  decreaseButton(category: string): Locator {
    return this.page.getByRole('button', { name: `Decrease ${category} tickets` });
  }

  async addTicket(category: string, count = 1): Promise<void> {
    for (let i = 0; i < count; i++) {
      await this.increaseButton(category).click();
    }
  }

  // ---------------------------------------------------------------- Step 3: Review & Pay ------

  readonly mobileInput = () => this.page.locator('input[name="mobile"]');
  readonly fullNameInput = () => this.page.locator('input[name="fullName"]');
  readonly emailInput = () => this.page.locator('input[name="email"]');
  readonly consentCheckbox = () => this.page.locator('input[name="consent"]');

  gatewayRadio(gateway: PaymentGateway): Locator {
    return this.page.locator(`input[name="gateway"][value="${gateway}"]`);
  }

  get payButton(): Locator {
    return this.page.getByRole('button', { name: /^Pay ₹/ });
  }

  async fillContactDetails(details: ContactDetails): Promise<void> {
    await this.mobileInput().fill(details.mobile);
    await this.fullNameInput().fill(details.fullName);
    if (details.email) await this.emailInput().fill(details.email);
  }

  async selectGateway(gateway: PaymentGateway): Promise<void> {
    await this.gatewayRadio(gateway).check();
  }

  async acceptConsent(): Promise<void> {
    await this.consentCheckbox().check();
  }

  /**
   * Confirms checkout is fully ready to pay — visible, enabled, correct total — WITHOUT ever
   * clicking it. `expectedTotal` is the exact button text's price portion, e.g. "₹50".
   */
  async expectReadyToPay(expectedTotal: string): Promise<void> {
    await expect(this.payButton).toBeVisible();
    await expect(this.payButton).toBeEnabled();
    await expect(this.payButton).toHaveText(`Pay ${expectedTotal}`);
  }
}
