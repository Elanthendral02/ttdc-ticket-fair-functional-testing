import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Events list at `/sa/events`. */
export class EventsPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly createEventButton: Locator;
  readonly searchInput: Locator;
  readonly subAdminFilter: Locator;
  readonly dateFilter: Locator;
  readonly allTab: Locator;
  readonly ongoingTab: Locator;
  readonly upcomingTab: Locator;
  readonly overTab: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Events', exact: true });
    this.createEventButton = page.getByRole('button', { name: 'Create Event' });
    this.searchInput = page.getByPlaceholder('Search by event name, venue or city');
    this.subAdminFilter = page.getByRole('combobox', { name: 'All Sub Admins' });
    this.dateFilter = page.getByRole('button', { name: 'All dates' });
    this.allTab = page.getByRole('tab', { name: /^All \(\d+\)$/ });
    this.ongoingTab = page.getByRole('tab', { name: /^Ongoing \(\d+\)$/ });
    this.upcomingTab = page.getByRole('tab', { name: /^Upcoming \(\d+\)$/ });
    this.overTab = page.getByRole('tab', { name: /^Over \(\d+\)$/ });
    this.table = page.getByRole('table');
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/events');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sa\/events$/);
  }

  async searchFor(query: string): Promise<void> {
    await this.searchInput.fill(query);
  }

  rowByName(eventName: string): Locator {
    return this.table.locator('tbody tr').filter({ hasText: eventName });
  }

  async goToCreateEvent(): Promise<void> {
    await this.createEventButton.click();
  }
}

/** Step 1 ("Event Details") of the Create Event wizard at `/sa/events/new`. */
export class CreateEventPage extends BasePage {
  readonly heading: Locator;
  readonly cancelButton: Locator;
  readonly nextButton: Locator;
  readonly eventNameEnglishInput: Locator;
  readonly eventNameTamilInput: Locator;
  readonly venueEnglishInput: Locator;
  readonly venueTamilInput: Locator;
  readonly cityEnglishInput: Locator;
  readonly cityTamilInput: Locator;
  readonly startDateInput: Locator;
  readonly endDateInput: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Create Event' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
    this.nextButton = page.getByRole('button', { name: 'Next' });
    this.eventNameEnglishInput = page.getByLabel('Event Name (English)');
    this.eventNameTamilInput = page.getByLabel('Event Name (Tamil)');
    this.venueEnglishInput = page.getByLabel('Venue (English)');
    this.venueTamilInput = page.getByLabel('Venue (Tamil)');
    this.cityEnglishInput = page.getByLabel('City (English)');
    this.cityTamilInput = page.getByLabel('City (Tamil)');
    this.startDateInput = page.getByLabel('Start Date');
    this.endDateInput = page.getByLabel('End Date');
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/events/new');
  }

  async expectRequiredFieldErrors(): Promise<void> {
    await expect(this.page.getByText('Event name is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Tamil event name is required')).toBeVisible();
    await expect(this.page.getByText('Venue is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('City is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Start date is required')).toBeVisible();
    await expect(this.page.getByText('End date is required')).toBeVisible();
  }
}
