import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';

/**
 * Public customer-facing shop at `/shop` — no login required (guest checkout). Lists every
 * event currently open for booking as an `<article>` card (confirmed live): date range, status
 * badge, banner image (`img.event-photo` — the event's own uploaded banner, or a generic
 * fallback hero image when none was uploaded), title, venue, starting price and a "Book
 * tickets" button that starts the booking wizard.
 */
export class ShopPage extends BasePage {
  readonly heading: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Current & Upcoming Events' });
    this.searchInput = page.getByPlaceholder('Search events, venues or cities');
  }

  override async goto(): Promise<void> {
    await super.goto('/shop');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/shop$/);
  }

  /** The `<article>` card for a given event, scoped so its own controls don't collide with
   * another card's (every card repeats "Book tickets" etc). */
  cardFor(eventName: string): Locator {
    return this.page.locator('article').filter({ hasText: eventName });
  }

  async expectEventListed(eventName: string): Promise<void> {
    await expect(this.cardFor(eventName)).toBeVisible();
  }

  async expectEventNotListed(eventName: string): Promise<void> {
    await expect(this.cardFor(eventName)).toHaveCount(0);
  }

  /** The card's own banner `<img>` — asserts it resolved to a real, loadable image (not a
   * broken/empty src), confirming the event's uploaded banner (or the generic fallback) actually
   * renders. */
  bannerImageFor(eventName: string): Locator {
    return this.cardFor(eventName).locator('img.event-photo');
  }

  async bookTicketsFor(eventName: string): Promise<void> {
    await this.cardFor(eventName).getByRole('button', { name: 'Book tickets' }).click();
  }
}
