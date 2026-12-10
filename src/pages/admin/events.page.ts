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

export interface EventDetailsInput {
  nameEnglish: string;
  nameTamil: string;
  venueEnglish: string;
  venueTamil: string;
  cityEnglish: string;
  cityTamil: string;
  /** DDMMYYYY, e.g. "15122026" for 15 Dec 2026. */
  startDate: string;
  /** DDMMYYYY, e.g. "20122026" for 20 Dec 2026. */
  endDate: string;
}

export interface TicketCategoryInput {
  nameEnglish: string;
  nameTamil: string;
  weekdayPrice: string;
  weekendPrice: string;
}

/**
 * The 3-step Create Event wizard at `/sa/events/new` (Event Details -> Employees -> Ticket
 * Pricing). Employees and ticket categories are both optional — the wizard can be published
 * from step 1 alone — but a ticket category is included here since a real event needs pricing.
 */
export class CreateEventPage extends BasePage {
  readonly heading: Locator;
  readonly cancelButton: Locator;
  readonly backButton: Locator;
  readonly nextButton: Locator;
  readonly publishEventButton: Locator;
  readonly eventNameEnglishInput: Locator;
  readonly eventNameTamilInput: Locator;
  readonly venueEnglishInput: Locator;
  readonly venueTamilInput: Locator;
  readonly cityEnglishInput: Locator;
  readonly cityTamilInput: Locator;
  readonly addTicketCategoryButton: Locator;
  readonly ticketCategoryNameEnglishInput: Locator;
  readonly ticketCategoryNameTamilInput: Locator;
  readonly ticketCategoryWeekdayPriceInput: Locator;
  readonly ticketCategoryWeekendPriceInput: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Create Event' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
    this.backButton = page.getByRole('button', { name: 'Back' });
    this.nextButton = page.getByRole('button', { name: 'Next' });
    this.publishEventButton = page.getByRole('button', { name: 'Publish Event' });
    this.eventNameEnglishInput = page.getByLabel('Event Name (English)');
    this.eventNameTamilInput = page.getByLabel('Event Name (Tamil)');
    this.venueEnglishInput = page.getByLabel('Venue (English)');
    this.venueTamilInput = page.getByLabel('Venue (Tamil)');
    this.cityEnglishInput = page.getByLabel('City (English)');
    this.cityTamilInput = page.getByLabel('City (Tamil)');
    this.addTicketCategoryButton = page.getByRole('button', { name: 'Add Ticket Category' });
    this.ticketCategoryNameEnglishInput = page.getByLabel('Name (English)');
    this.ticketCategoryNameTamilInput = page.getByLabel('Name (Tamil)');
    this.ticketCategoryWeekdayPriceInput = page.getByLabel(/Base Price \(Mon.Fri/);
    this.ticketCategoryWeekendPriceInput = page.getByLabel(/Base Price \(Sat.Sun/);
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

  async expectInvalidDateRangeError(): Promise<void> {
    await expect(this.page.getByText('End date must be on or after the start date')).toBeVisible();
  }

  /** Shown as a banner on step 3 when a ticket category was added but left with no English name. */
  async expectTicketCategoryNameRequiredError(): Promise<void> {
    await expect(
      this.page.getByText('Enter the English name of every ticket category.'),
    ).toBeVisible();
  }

  /**
   * The Start/End Date pickers are MUI segmented date fields with no accessible label (a plain
   * `<p>` above them, not a `<label>`) — `getByLabel` can't find them. Locate each one by its
   * preceding label text instead, then type the digits; MUI auto-advances day -> month -> year.
   */
  private dateFieldGroup(labelText: string): Locator {
    return this.page.locator(
      `xpath=//p[contains(., '${labelText}')]/following-sibling::div//*[@role='group']`,
    );
  }

  async fillEventDetails(details: EventDetailsInput): Promise<void> {
    await this.eventNameEnglishInput.fill(details.nameEnglish);
    await this.eventNameTamilInput.fill(details.nameTamil);
    await this.venueEnglishInput.fill(details.venueEnglish);
    await this.venueTamilInput.fill(details.venueTamil);
    await this.cityEnglishInput.fill(details.cityEnglish);
    await this.cityTamilInput.fill(details.cityTamil);
    await this.dateFieldGroup('Start Date').click();
    await this.page.keyboard.type(details.startDate);
    await this.dateFieldGroup('End Date').click();
    await this.page.keyboard.type(details.endDate);
  }

  /** Advances from step 1 (Event Details) or step 2 (Employees) to the next step. */
  async goToNextStep(): Promise<void> {
    await this.nextButton.click();
  }

  /** Step 3 (Ticket Pricing): adds one ticket category with the given name/prices. */
  async addTicketCategory(category: TicketCategoryInput): Promise<void> {
    await this.addTicketCategoryButton.click();
    await this.ticketCategoryNameEnglishInput.fill(category.nameEnglish);
    await this.ticketCategoryNameTamilInput.fill(category.nameTamil);
    await this.ticketCategoryWeekdayPriceInput.fill(category.weekdayPrice);
    await this.ticketCategoryWeekendPriceInput.fill(category.weekendPrice);
  }

  async publish(): Promise<void> {
    await this.publishEventButton.click();
  }
}

/** Single event detail view at `/sa/events/{id}`, reached after publishing or via the list's eye icon. */
export class EventDetailPage extends BasePage {
  readonly deleteEventButton: Locator;
  readonly confirmDeleteButton: Locator;
  readonly cancelDeleteButton: Locator;

  constructor(page: Page) {
    super(page);
    this.deleteEventButton = page.getByRole('button', { name: 'Delete event' });
    this.confirmDeleteButton = page.getByRole('button', { name: 'Delete', exact: true });
    this.cancelDeleteButton = page.getByRole('button', { name: 'Cancel' });
  }

  headingFor(eventName: string): Locator {
    // The event name also renders as the <h1> page title; .last() is the detail card's own <h2>.
    return this.page.getByRole('heading', { name: eventName, exact: true }).last();
  }

  async expectCreatedToast(eventName: string): Promise<void> {
    await expect(this.page.getByRole('alert').filter({ hasText: eventName })).toContainText(
      'created with',
    );
  }

  /** Deletes the event and confirms — this cannot be undone, so only call it on QA-AUTO test data. */
  async deleteEvent(): Promise<void> {
    await this.deleteEventButton.click();
    await this.confirmDeleteButton.click();
  }
}
