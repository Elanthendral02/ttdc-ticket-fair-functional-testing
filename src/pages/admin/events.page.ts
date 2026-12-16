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

/**
 * Confirmed live on dev: every "(Tamil)" labeled text field in this wizard silently strips any
 * character that isn't actual Tamil script (Unicode block U+0B80–U+0BFF) or whitespace/hyphen —
 * the same character-stripping quirk already documented for Name/Username fields elsewhere
 * (docs/Manual-Test-Data.md), just applied here too. This test suite's long-standing convention
 * of passing plain-English "<value> TA" placeholder text for Tamil fields therefore ends up
 * stored as near-blank whitespace, which then fails that field's own required-field check and
 * blocks the wizard from ever advancing. Rather than rewriting every call site, this substitutes
 * a fixed real-Tamil placeholder whenever the given text has no Tamil script in it at all,
 * preserving any call site that's deliberately testing with real Tamil content already.
 */
function ensureTamilScript(text: string, fallback: string): string {
  // Empty or whitespace-only is left alone — several tests deliberately pass '' or '   ' to
  // trigger that field's own required-field error (the app trims and treats either as empty),
  // and substituting real Tamil text would silently defeat that.
  if (text.trim() === '') return text;
  return /[஀-௿]/.test(text) ? text : fallback;
}

const TAMIL_DIGITS = '௦௧௨௩௪௫௬௭௮௯';

/** Tamil-script digits for `n` — survives the Tamil field's own "real Tamil script only"
 * character filter (confirmed live the Unicode Tamil digit block U+0BE6–U+0BEF counts as Tamil
 * script there), unlike plain ASCII digits. */
function toTamilDigits(n: number): string {
  return String(n)
    .split('')
    .map((d) => TAMIL_DIGITS[Number(d)])
    .join('');
}

/** A fresh, always-unique Tamil fallback for the Event Name field specifically — unlike the
 * fixed fallbacks used for venue/city (never required to be globally unique), an event's Tamil
 * name IS checked for uniqueness on its own, independent of the English name (confirmed live:
 * "An event named நிகழ்வு பெயர் already exists" once a 2nd QA event ever fell back to that same
 * fixed placeholder on the same day). */
function uniqueTamilEventNameFallback(): string {
  return `நிகழ்வு பெயர் ${toTamilDigits(Date.now())}`;
}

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
  /**
   * Required on dev's build (not on QA's) — a street-address line alongside Venue/City, same
   * defaulting pattern as `description`/`bannerImagePath`.
   */
  addressEnglish?: string;
  /** Required on dev's build (not on QA's) — see `addressEnglish`. */
  addressTamil?: string;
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
  readonly addressEnglishInput: Locator;
  readonly addressTamilInput: Locator;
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
    // Required on dev's build only (not QA's) — see EventDetailsInput.addressEnglish/addressTamil.
    this.addressEnglishInput = page.getByLabel(requiredLabel('Address (English)'));
    this.addressTamilInput = page.getByLabel(requiredLabel('Address (Tamil)'));
    // Required on dev's build only (not QA's) — see EventDetailsInput.description/bannerImagePath.
    this.descriptionInput = page.getByLabel(requiredLabel('Description'));
    this.bannerFileInput = page.locator('input[type="file"]');
    // Confirmed live on dev: once a category already exists, an inline "Add Ticket Category"
    // button ALSO appears right below it (in addition to the original top-right one), so this
    // always resolves to the first match rather than hitting a strict-mode ambiguity.
    this.addTicketCategoryButton = page
      .getByRole('button', { name: 'Add Ticket Category' })
      .first();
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
   * Confirmed live on dev (DEF-004, previously open — see docs/qa-reports/dev/defects.json):
   * Event Name/Venue/City (English) now reject special-characters-only text with this message
   * each, shown inline under the field. Not reproduced on QA, where the old DEF-004 steps still
   * apply (silently accepted) — this isn't checked there.
   */
  async expectRequiresLettersErrors(): Promise<void> {
    await expect(this.page.getByText('Enter words, not only numbers or symbols')).toHaveCount(3);
  }

  /** Confirmed live on dev (DEF-006, previously open): a ticket category name with no letters
   * at all is rejected with this message, naming the exact rejected value. */
  async expectCategoryNeedsLettersError(categoryName: string): Promise<void> {
    await expect(
      this.page.getByText(
        `Category name "${categoryName}" needs letters, not only numbers or symbols`,
      ),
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
    await this.eventNameTamilInput.fill(
      ensureTamilScript(details.nameTamil, uniqueTamilEventNameFallback()),
    );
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
    await this.venueTamilInput.fill(ensureTamilScript(details.venueTamil, 'சென்னை மண்டபம்'));
    await this.cityEnglishInput.fill(details.cityEnglish);
    await this.cityTamilInput.fill(ensureTamilScript(details.cityTamil, 'சென்னை'));
    // Address only exists on dev's build, not QA's — same skip-when-absent pattern as
    // description/banner above.
    if (await this.addressEnglishInput.count()) {
      await this.addressEnglishInput.fill(
        details.addressEnglish ?? 'QA-AUTO Test Address, Chennai 600002',
      );
    }
    if (await this.addressTamilInput.count()) {
      await this.addressTamilInput.fill(
        details.addressTamil ?? 'QA-AUTO சோதனை முகவரி, சென்னை 600002',
      );
    }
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

  /**
   * Advances from step 1 (Event Details) or step 2 (Employees) to the next step.
   *
   * Confirmed live on dev: step 2 now blocks advancing unless at least one Counter AND one Gate
   * employee have been assigned ("Add at least one counter employee and one gate employee to
   * continue") — Employees used to be fully optional (QA's build still allows 0 of either). Same
   * pattern as the Address/Description/banner fields: auto-satisfy the new requirement with a
   * throwaway employee when nothing has been added yet, so every existing call site keeps working
   * without having to care. Tests that specifically exercise the Employees step (adding their own
   * employees, or checking its own validation) are unaffected — this only engages when actually
   * LEAVING step 2 (checked before clicking, not after — the banner is a static hint shown
   * whenever step 2 has 0 employees, not only on a rejected click, so checking it post-click would
   * also wrongly fire while simply arriving at step 2 from step 1).
   */
  async goToNextStep(): Promise<void> {
    // A plain `.isVisible()` snapshot here is a real race: confirmed live it can still read false
    // immediately after the PREVIOUS goToNextStep() call's click resolves, because that call
    // returns the instant its own click fires with no further settling wait, so the Employees
    // step's own content may not have finished rendering yet by the time this check runs —
    // silently skipping the auto-fill below and leaving the click that follows stuck on step 2.
    // Waiting (briefly) for the section to actually appear rides out that render instead of
    // trusting whatever's already painted at this exact instant.
    const leavingEmployeesStep = await this.employeeSection('Counter')
      .waitFor({ state: 'visible', timeout: 2000 })
      .then(() => true)
      .catch(() => false);
    await this.nextButton.click();
    // Wait for the step-3-only "Add Ticket Category" button as the success signal (deterministic,
    // unlike re-checking the employee section's visibility right after the click, which races the
    // SPA's own transition) — a timeout here means the click was rejected and we're still on step 2.
    const blocked = leavingEmployeesStep
      ? await this.addTicketCategoryButton
          .waitFor({ state: 'visible', timeout: 3000 })
          .then(() => false)
          .catch(() => true)
      : false;
    if (blocked) {
      // Counter and Gate employees share ONE full-name/mobile uniqueness pool (confirmed
      // live elsewhere in this suite) — distinct suffixes for each, not one shared suffix.
      const randomSuffix = () =>
        Math.random()
          .toString(36)
          .replace(/[^a-z]/g, '')
          .padEnd(6, 'x')
          .slice(0, 6);
      await this.addCounterEmployee({
        firstName: 'QAAUTO',
        lastName: `AutoFillC ${randomSuffix()}`,
        username: `qaautofillc${randomSuffix()}`,
        password: 'QaAuto@12345',
        mobileNumber: `9${Date.now().toString().slice(-9)}`,
      });
      await this.addGateEmployee({
        firstName: 'QAAUTO',
        lastName: `AutoFillG ${randomSuffix()}`,
        username: `qaautofillg${randomSuffix()}`,
        password: 'QaAuto@12345',
        mobileNumber: `8${Date.now().toString().slice(-9)}`,
      });
      // Retry now that the requirement is satisfied — the first click (above) was the one that
      // got rejected, so step 3's own "Next" button genuinely doesn't exist yet to re-click here.
      await this.nextButton.click();
    }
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
    // Confirmed live on dev: the Tamil name is now required too ("Enter the Tamil name for
    // <category>.") — same script-stripping quirk as the Event Details fields above.
    await card.getByLabel('Name (Tamil)').fill(ensureTamilScript(category.nameTamil, 'வகை'));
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

  /**
   * Confirmed live on dev: publishing now also requires at least one ticket category to exist at
   * all ("Add at least one ticket category to publish the event.") — same new-requirement pattern
   * as Employees in `goToNextStep()`. Only engages when the event genuinely has zero categories;
   * a test that already added one (even an invalid/empty one, to test ITS OWN validation message)
   * never sees this banner in the first place, so this can't interfere with those.
   */
  async publish(): Promise<void> {
    await this.publishEventButton.click();
    const noCategoryBanner = this.page.getByText(
      'Add at least one ticket category to publish the event',
    );
    const blocked = await noCategoryBanner
      .waitFor({ state: 'visible', timeout: 2000 })
      .then(() => true)
      .catch(() => false);
    if (blocked) {
      await this.addTicketCategory({
        nameEnglish: 'QAAUTO AutoFill Category',
        nameTamil: 'வகை',
        weekdayPrice: '100',
        weekendPrice: '150',
      });
      await this.publishEventButton.click();
    }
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
