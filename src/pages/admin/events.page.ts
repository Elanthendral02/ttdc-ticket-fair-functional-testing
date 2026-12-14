import path from 'path';
import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';
import { requiredLabel } from '../../utils/locators';

/** 1x1 PNG used to satisfy the wizard's event banner upload — content doesn't matter, only that
 * it's a real PNG under the 2MB/PNG-or-JPG limit the dialog enforces. */
const DEFAULT_BANNER_IMAGE_PATH = path.resolve(
  __dirname,
  '..',
  '..',
  '..',
  'tests',
  'assets',
  'event-banner.png',
);

/** Events list at `/sa/events`. */
export class EventsPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminEventsPage. */
  protected readonly basePath: string = '/sa';

  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly createEventButton: Locator;
  readonly searchInput: Locator;
  readonly subAdminFilter: Locator;
  readonly dateFilter: Locator;
  readonly allTab: Locator;
  readonly ongoingTab: Locator;
  readonly upcomingTab: Locator;
  /** Was labeled "Over" — confirmed live this status tab is now labeled "Completed" (renamed in
   * the 2026-12-14 deploy alongside the Audit Log/Settlements/Reports rollout). */
  readonly completedTab: Locator;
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
    this.completedTab = page.getByRole('tab', { name: /^Completed \(\d+\)$/ });
    this.table = page.getByRole('table');
  }

  override async goto(): Promise<void> {
    await super.goto(`${this.basePath}/events`);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(new RegExp(`${this.basePath}/events$`));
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
  /** HHMMAM/PM, e.g. "0800PM". Optional — the form defaults to 10:00 AM if left unfilled. */
  timingsStart?: string;
  /** HHMMAM/PM, e.g. "1000AM". Optional — the form defaults to 08:00 PM if left unfilled. */
  timingsEnd?: string;
  /**
   * Required on dev's build (not on QA's) — defaults to a generic description when omitted so
   * existing call sites don't need to care unless a test specifically exercises this field.
   */
  description?: string;
  /**
   * Required on dev's build (not on QA's) — defaults to a throwaway 1x1 PNG when omitted, for the
   * same reason as `description`.
   */
  bannerImagePath?: string;
}

export interface TicketCategoryInput {
  nameEnglish: string;
  nameTamil: string;
  weekdayPrice: string;
  weekendPrice: string;
}

export interface EmployeeInput {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  /** 10 digits, no +91 prefix — the UI already shows that as fixed text. */
  mobileNumber: string;
}

/**
 * The 3-step Create Event wizard at `/sa/events/new` (Event Details -> Employees -> Ticket
 * Pricing). Employees and ticket categories are both optional — the wizard can be published
 * from step 1 alone — but a ticket category is included here since a real event needs pricing.
 */
export class CreateEventPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminCreateEventPage. */
  protected readonly basePath: string = '/sa';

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
  readonly descriptionInput: Locator;
  readonly bannerFileInput: Locator;
  readonly addTicketCategoryButton: Locator;
  readonly maxTicketsPerDeviceInput: Locator;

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
    // Required on dev's build only (not QA's) — see EventDetailsInput.description/bannerImagePath.
    this.descriptionInput = page.getByLabel(requiredLabel('Description'));
    this.bannerFileInput = page.locator('input[type="file"]');
    this.addTicketCategoryButton = page.getByRole('button', { name: 'Add Ticket Category' });
    this.maxTicketsPerDeviceInput = page.getByLabel('Max tickets per device');
  }

  override async goto(): Promise<void> {
    await super.goto(`${this.basePath}/events/new`);
  }

  async expectRequiredFieldErrors(): Promise<void> {
    await expect(this.page.getByText('Event name is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Tamil event name is required')).toBeVisible();
    await expect(this.page.getByText('Venue is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('City is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Start date is required')).toBeVisible();
    await expect(this.page.getByText('End date is required')).toBeVisible();
  }

  /**
   * One specific required-field message, for tests that leave a single mandatory field empty
   * while every other field is valid (as opposed to `expectRequiredFieldErrors()`, which checks
   * the bundle shown when every field is empty at once). `exact: true` because the full message
   * is unambiguous and some of these are substrings of each other's neighbours (e.g. "City is
   * required" vs "City (Tamil) is required").
   */
  async expectFieldRequiredError(message: string): Promise<void> {
    await expect(this.page.getByText(message, { exact: true })).toBeVisible();
  }

  /**
   * Whitespace-only text (e.g. "   ") in Event Name/Venue/City is trimmed and treated as empty —
   * confirmed live, same messages as leaving the fields blank. Doesn't check Start/End Date since
   * this is meant for a submission where dates are filled validly.
   */
  async expectTextFieldRequiredErrors(): Promise<void> {
    await expect(this.page.getByText('Event name is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Tamil event name is required')).toBeVisible();
    await expect(this.page.getByText('Venue is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Venue (Tamil) is required')).toBeVisible();
    await expect(this.page.getByText('City is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('City (Tamil) is required')).toBeVisible();
  }

  async expectInvalidDateRangeError(): Promise<void> {
    await expect(this.page.getByText('End date must be on or after the start date')).toBeVisible();
  }

  /** Step 1: Timings End set earlier than Timings Start. */
  async expectInvalidTimingsRangeError(): Promise<void> {
    await expect(this.page.getByText('End time must be after the start time')).toBeVisible();
  }

  /** Step 1: Max tickets per device filled with a negative number. */
  async expectMaxTicketsPerDeviceError(): Promise<void> {
    await expect(this.page.getByText('Enter a whole number of 1 or more')).toBeVisible();
  }

  /** Shown as a banner on step 3 when a ticket category was added but left with no English name. */
  async expectTicketCategoryNameRequiredError(): Promise<void> {
    await expect(
      this.page.getByText('Enter the English name of every ticket category.'),
    ).toBeVisible();
  }

  /**
   * The Start/End Date and Timings Start/End pickers are all MUI segmented fields with no
   * accessible label (a plain `<p>` above them, not a `<label>`) — `getByLabel` can't find them.
   * Locate each one by its preceding label text instead, then type the digits; MUI auto-advances
   * day -> month -> year (dates) or hour -> minute -> AM/PM (times).
   */
  private pickerFieldGroup(labelText: string): Locator {
    return this.page.locator(
      `xpath=//p[contains(., '${labelText}')]/following-sibling::div//*[@role='group']`,
    );
  }

  async fillEventDetails(details: EventDetailsInput): Promise<void> {
    await this.eventNameEnglishInput.fill(details.nameEnglish);
    await this.eventNameTamilInput.fill(details.nameTamil);
    // Description and the banner upload only exist on dev's build, not QA's — confirmed live
    // (QA's step 1 has no such fields at all), so these are skipped entirely when absent rather
    // than failing on QA.
    if (await this.descriptionInput.count()) {
      await this.descriptionInput.fill(details.description ?? 'QA-AUTO event description');
    }
    if (await this.bannerFileInput.count()) {
      await this.bannerFileInput.setInputFiles(
        details.bannerImagePath ?? DEFAULT_BANNER_IMAGE_PATH,
      );
    }
    await this.venueEnglishInput.fill(details.venueEnglish);
    await this.venueTamilInput.fill(details.venueTamil);
    await this.cityEnglishInput.fill(details.cityEnglish);
    await this.cityTamilInput.fill(details.cityTamil);
    await this.pickerFieldGroup('Start Date').click();
    await this.page.keyboard.type(details.startDate);
    await this.pickerFieldGroup('End Date').click();
    await this.page.keyboard.type(details.endDate);
    if (details.timingsStart) {
      await this.pickerFieldGroup('Timings Start').click();
      await this.page.keyboard.type(details.timingsStart);
    }
    if (details.timingsEnd) {
      await this.pickerFieldGroup('Timings End').click();
      await this.page.keyboard.type(details.timingsEnd);
    }
  }

  async fillMaxTicketsPerDevice(value: string): Promise<void> {
    await this.maxTicketsPerDeviceInput.fill(value);
  }

  /** Advances from step 1 (Event Details) or step 2 (Employees) to the next step. */
  async goToNextStep(): Promise<void> {
    await this.nextButton.click();
  }

  /**
   * Step 2 (Employees): the "Add Counter Employees" / "Add Gate Employees" cards share
   * identical field labels (Employee First Name, Username, Password, ...), so every field
   * and the section's own "Add ... Employee" button must be scoped to one card or the other —
   * a plain `getByLabel`/`getByRole` at the page level hits a strict-mode violation (2 matches).
   */
  private employeeSection(kind: 'Counter' | 'Gate'): Locator {
    return this.page.locator(`xpath=//h6[contains(., 'Add ${kind} Employees')]/parent::div`);
  }

  /**
   * "Assigned Counter/Gate Employees (N)" only increments once the add has actually gone
   * through — confirmed (the hard way) that clicking the add button and immediately moving on
   * is a real race: the button click returns before the employee is assigned, so a fast
   * `goToNextStep()`/`publish()` right after can leave the event with 0 staff even though the
   * employee record itself got created. Reading the count before and waiting for +1 after is
   * the actual signal to wait on, not an arbitrary timeout.
   */
  private async assignedEmployeeCount(kind: 'Counter' | 'Gate'): Promise<number> {
    const text = await this.page
      .getByText(new RegExp(`Assigned ${kind} Employees \\(\\d+\\)`))
      .innerText();
    return Number(text.match(/\((\d+)\)/)?.[1] ?? 0);
  }

  private async fillEmployeeForm(kind: 'Counter' | 'Gate', employee: EmployeeInput): Promise<void> {
    const section = this.employeeSection(kind);
    await section.getByLabel('Employee First Name').fill(employee.firstName);
    await section.getByLabel('Employee Last Name').fill(employee.lastName);
    await section.getByLabel('Username').fill(employee.username);
    await section.getByLabel(requiredLabel('Password')).fill(employee.password);
    await section.getByLabel('Mobile Number').fill(employee.mobileNumber);
  }

  /**
   * Fills and submits the Counter Employee form but does NOT wait for the assigned-count to
   * increment — use this for negative scenarios where the submission is expected to be
   * rejected (e.g. a duplicate mobile number or name). For the happy path use
   * `addCounterEmployee()`, which waits for confirmed success.
   */
  async submitCounterEmployee(employee: EmployeeInput): Promise<void> {
    await this.fillEmployeeForm('Counter', employee);
    await this.employeeSection('Counter')
      .getByRole('button', { name: 'Add Counter Employee' })
      .click();
  }

  async expectDuplicateMobileError(mobileNumber: string): Promise<void> {
    await expect(
      this.page.getByText(`Mobile number ${mobileNumber} is already used by another user.`),
    ).toBeVisible();
  }

  async expectDuplicateEmployeeNameError(fullName: string): Promise<void> {
    await expect(
      this.page.getByText(`A user named ${fullName} already exists. Use a different name.`),
    ).toBeVisible();
  }

  async addCounterEmployee(employee: EmployeeInput): Promise<void> {
    const before = await this.assignedEmployeeCount('Counter');
    await this.submitCounterEmployee(employee);
    await expect(this.page.getByText(`Assigned Counter Employees (${before + 1})`)).toBeVisible();
  }

  async addGateEmployee(employee: EmployeeInput): Promise<void> {
    const before = await this.assignedEmployeeCount('Gate');
    await this.fillEmployeeForm('Gate', employee);
    await this.employeeSection('Gate').getByRole('button', { name: 'Add Gate Employee' }).click();
    await expect(this.page.getByText(`Assigned Gate Employees (${before + 1})`)).toBeVisible();
  }

  /** Clicks "Add Counter Employee" with the form left empty, to trigger its validation. */
  async submitEmptyCounterEmployee(): Promise<void> {
    await this.employeeSection('Counter')
      .getByRole('button', { name: 'Add Counter Employee' })
      .click();
  }

  async expectCounterEmployeeRequiredErrors(): Promise<void> {
    const section = this.employeeSection('Counter');
    await expect(section.getByText('First name is required')).toBeVisible();
    await expect(section.getByText('Last name is required')).toBeVisible();
    await expect(section.getByText('Username is required')).toBeVisible();
    await expect(section.getByText(/Password needs at least 8 characters/)).toBeVisible();
    await expect(section.getByText('Enter a valid 10-digit Indian mobile number')).toBeVisible();
  }

  /**
   * A non-empty but badly-formatted password/mobile number (e.g. "password", "12345") is
   * rejected with the exact same messages as leaving those fields empty — confirmed live, this
   * is real format validation, not just a required check.
   */
  async expectCounterEmployeeFormatErrors(): Promise<void> {
    const section = this.employeeSection('Counter');
    await expect(section.getByText(/Password needs at least 8 characters/)).toBeVisible();
    await expect(section.getByText('Enter a valid 10-digit Indian mobile number')).toBeVisible();
  }

  /**
   * Step 3 (Ticket Pricing): each click of "Add Ticket Category" appends a new "Ticket
   * Category N" card with its own identically-labeled fields, so adding a second or third
   * category needs the same per-card scoping as the Employees section above. Counting the
   * cards already on the page before clicking tells us which index the new one got.
   */
  private ticketCategoryCard(index: number): Locator {
    return this.page.locator(
      `xpath=//p[normalize-space(text())='Ticket Category ${index}']/ancestor::div[contains(@class,'MuiPaper-root')][1]`,
    );
  }

  /** Adds one ticket category with the given name/prices (safe to call more than once). */
  async addTicketCategory(category: TicketCategoryInput): Promise<void> {
    const existing = await this.page.locator("xpath=//p[contains(., 'Ticket Category')]").count();
    await this.addTicketCategoryButton.click();
    const card = this.ticketCategoryCard(existing + 1);
    await card.getByLabel('Name (English)').fill(category.nameEnglish);
    await card.getByLabel('Name (Tamil)').fill(category.nameTamil);
    await card.getByLabel(/Base Price \(Mon.Fri/).fill(category.weekdayPrice);
    await card.getByLabel(/Base Price \(Sat.Sun/).fill(category.weekendPrice);
  }

  /** Adds a ticket category row but leaves every field empty, to trigger its validation. */
  async addEmptyTicketCategory(): Promise<void> {
    await this.addTicketCategoryButton.click();
  }

  /**
   * Shown on Publish when a category's price is negative — the browser itself rejects a
   * negative value typed into the `type="number" min="0"` field (it ends up empty), and the app
   * then reports it as missing rather than as "negative". Zero is a valid price (the message's
   * own "(0 or more)" wording), so this only fires when at least one price field is truly empty.
   */
  async expectCategoryPriceRequiredError(categoryName: string): Promise<void> {
    await expect(
      this.page.getByText(`Enter both prices (0 or more) for ${categoryName}.`),
    ).toBeVisible();
  }

  /** Shown on Publish when a category's price exceeds the field's max (10000). */
  async expectCategoryPriceMaxExceededError(): Promise<void> {
    await expect(this.page.getByText('Must be 10000 or less')).toBeVisible();
  }

  /** Shown on Publish when two ticket categories share the same English name. */
  async expectDuplicateTicketCategoryNameError(categoryName: string): Promise<void> {
    await expect(this.page.getByText(`${categoryName} is added twice.`)).toBeVisible();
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

  async expectCreatedToast(
    eventName: string,
    counts?: { ticketCategories: number; staff: number },
  ): Promise<void> {
    const toast = this.page.getByRole('alert').filter({ hasText: eventName });
    if (counts) {
      await expect(toast).toContainText(
        `created with ${counts.ticketCategories} ticket categories and ${counts.staff} staff.`,
      );
    } else {
      await expect(toast).toContainText('created with');
    }
  }

  /** Deletes the event and confirms — this cannot be undone, so only call it on QA-AUTO test data. */
  async deleteEvent(): Promise<void> {
    await this.deleteEventButton.click();
    await this.confirmDeleteButton.click();
  }
}
