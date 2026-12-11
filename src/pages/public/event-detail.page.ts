import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';

/**
 * Public event detail page at `/shop/events/{id}` — reached from the shop list's "Book tickets"
 * button or by direct navigation (same UUID as the admin side's `/sa/events/{id}` /
 * `/sub/events/{id}`, confirmed live). Shows Dates, Timings, Venue and a "Book tickets" button
 * that starts the booking wizard.
 *
 * Known gap (not a blocker, just documented): unlike the shop list card, this page does NOT
 * render the event's own uploaded banner anywhere — confirmed live on two different events with
 * real banners uploaded (both only show the site's generic decorative images here). Only the
 * list card shows the real per-event banner (`img.event-photo`).
 */
export class PublicEventDetailPage extends BasePage {
  readonly heading: Locator;
  readonly bookTicketsButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading').first();
    this.bookTicketsButton = page.getByRole('button', { name: 'Book tickets' });
  }

  async gotoId(eventId: string): Promise<void> {
    await super.goto(`/shop/events/${eventId}`);
  }

  async expectLoaded(eventName: string): Promise<void> {
    await expect(this.page.getByRole('heading', { name: eventName, exact: true })).toBeVisible();
    await expect(this.page).toHaveURL(/\/shop\/events\/[0-9a-f-]+$/);
  }

  /** Reads the plain-text value shown next to a section label (Dates/Timings/Venue) — confirmed
   * live each is a `<p>Label</p><p>Value</p>` sibling pair (not a semantic heading), so this
   * locates the label by exact text and reads its next sibling `<p>`. */
  async sectionValue(label: 'Dates' | 'Timings' | 'Venue'): Promise<string> {
    const labelEl = this.page.getByText(label, { exact: true });
    const value = labelEl.locator('xpath=following-sibling::p[1]');
    return (await value.innerText()).trim();
  }

  async startBooking(): Promise<void> {
    await this.bookTicketsButton.click();
  }
}
