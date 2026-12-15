import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';
import { roleConfigs } from '../../src/config/roles';
import type { Browser, Page } from '@playwright/test';

/** Letters-only unique suffix — the Employee Username/Last Name fields strip every digit as
 * typed (confirmed live on dev), so a numeric timestamp suffix can't tell two values apart there. */
function uniqueLetters(): string {
  return Math.random()
    .toString(36)
    .replace(/[^a-z]/g, '')
    .padEnd(8, 'x')
    .slice(0, 8);
}

/** DDMMYYYY, N days from today — for any test that deletes the event afterward. A fixed
 * calendar date (e.g. "15122026") eventually becomes today and then the past, turning the
 * created event Ongoing/Completed, which can never be deleted (DEF-013/014, by design) — this
 * keeps the event safely Upcoming (and therefore deletable) regardless of when the suite runs. */
function futureDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}${mm}${d.getFullYear()}`;
}

/**
 * Sub Admin's own `/sub/events` + `/sub/events/new` wizard — identical components to Super
 * Admin's own `/sa/events` + `/sa/events/new`. This account's Access grid grants Events/Counter
 * Employees/Gate staff/Ticket Categories View+Add+Edit, so this mirrors Super Admin's FULL
 * 31-test depth 1:1 (same scenarios, same structure) rather than a trimmed subset, confirmed
 * live scenario by scenario rather than assumed identical just because the component is shared.
 *
 * Sub Admin cannot delete an Event it created (no "Delete event" button exists on its own detail
 * page, confirmed live) — every positive test that publishes a real event cleans up via a
 * disposable Super-Admin-authenticated browser context instead, since Super Admin CAN see and
 * delete the same event at the same ID under /sa/. See `deleteEventAsSuperAdmin()` below.
 */
async function deleteEventAsSuperAdmin(page: Page, browser: Browser): Promise<void> {
  const eventId = page.url().split('/').pop();
  const superAdminContext = await browser.newContext({
    storageState: roleConfigs['super-admin'].storageStatePath ?? undefined,
  });
  const superAdminPage = await superAdminContext.newPage();
  await superAdminPage.goto(`${roleConfigs['super-admin'].baseURL}/sa/events/${eventId}`);
  await superAdminPage.getByRole('button', { name: 'Delete event' }).click();
  await superAdminPage.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(superAdminPage).toHaveURL(/\/sa\/events$/);
  await superAdminContext.close();
}

test.describe('Sub Admin events @sub-admin @smoke', () => {
  test.beforeEach(async ({ subAdminEventsPage }) => {
    await subAdminEventsPage.goto();
  });

  test('loads with status tabs', async ({ subAdminEventsPage }) => {
    await subAdminEventsPage.expectLoaded();
    await subAdminEventsPage.sidebar.expectActiveSection('Events');
    await expect(subAdminEventsPage.allTab).toBeVisible();
    await expect(subAdminEventsPage.ongoingTab).toBeVisible();
    await expect(subAdminEventsPage.upcomingTab).toBeVisible();
  });

  test('filters the list by search term @regression', async ({ subAdminEventsPage }) => {
    await subAdminEventsPage.searchFor('zzz-no-such-event-zzz');
    await expect(subAdminEventsPage.table).toContainText('No events match your filters.');
  });

  test('switches between status tabs @regression', async ({ subAdminEventsPage }) => {
    await subAdminEventsPage.upcomingTab.click();
    await expect(subAdminEventsPage.upcomingTab).toHaveAttribute('aria-selected', 'true');
  });

  test('opens the Create Event wizard @regression', async ({ page, subAdminEventsPage }) => {
    await subAdminEventsPage.goToCreateEvent();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
    await expect(page.getByRole('heading', { name: 'Create Event' })).toBeVisible();
  });
});

test.describe('Sub Admin create event wizard — negative @sub-admin @regression', () => {
  test.beforeEach(async ({ subAdminCreateEventPage }) => {
    await subAdminCreateEventPage.goto();
  });

  test('requires the core event-details fields before continuing', async ({
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.nextButton.click();
    await subAdminCreateEventPage.expectRequiredFieldErrors();
  });

  for (const { field, expectedError } of [
    { field: 'nameEnglish', expectedError: 'Event name is required' },
    { field: 'nameTamil', expectedError: 'Tamil event name is required' },
    { field: 'venueEnglish', expectedError: 'Venue is required' },
    { field: 'venueTamil', expectedError: 'Venue (Tamil) is required' },
    { field: 'cityEnglish', expectedError: 'City is required' },
    { field: 'cityTamil', expectedError: 'City (Tamil) is required' },
    { field: 'startDate', expectedError: 'Start date is required' },
    { field: 'endDate', expectedError: 'End date is required' },
  ] as const) {
    test(`rejects ${field} left empty while every other mandatory field is valid`, async ({
      page,
      subAdminCreateEventPage,
    }) => {
      const suffix = Date.now();
      await subAdminCreateEventPage.fillEventDetails({
        nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Isolated ${suffix}`,
        nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Isolated TA ${suffix}`,
        venueEnglish: 'QA Test Hall',
        venueTamil: 'QA Test Hall TA',
        cityEnglish: 'Chennai',
        cityTamil: 'Chennai TA',
        startDate: '15122026',
        endDate: '20122026',
        [field]: '',
      });
      await subAdminCreateEventPage.nextButton.click();
      await subAdminCreateEventPage.expectFieldRequiredError(expectedError);
      await expect(page).toHaveURL(/\/sub\/events\/new$/);
    });
  }

  test('rejects an End Date before the Start Date', async ({ page, subAdminCreateEventPage }) => {
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Neg Date Order ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Neg Date Order TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '20122026',
      endDate: '15122026',
    });

    await subAdminCreateEventPage.nextButton.click();
    await subAdminCreateEventPage.expectInvalidDateRangeError();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });

  test('requires a ticket category to have an English name before publishing', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Neg Ticket Category ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Neg Ticket Category TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await subAdminCreateEventPage.goToNextStep();
    await subAdminCreateEventPage.goToNextStep();

    await subAdminCreateEventPage.addEmptyTicketCategory();
    await subAdminCreateEventPage.publish();

    await subAdminCreateEventPage.expectTicketCategoryNameRequiredError();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });

  test('cancel returns to the events list without saving', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sub\/events$/);
  });

  test('treats whitespace-only text fields as empty', async ({ page, subAdminCreateEventPage }) => {
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: '   ',
      nameTamil: '   ',
      venueEnglish: '   ',
      venueTamil: '   ',
      cityEnglish: '   ',
      cityTamil: '   ',
      startDate: '15122026',
      endDate: '20122026',
    });
    await subAdminCreateEventPage.nextButton.click();
    await subAdminCreateEventPage.expectTextFieldRequiredErrors();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });

  test('rejects Timings End before Timings Start and a negative Max tickets per device', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Neg Timings ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Neg Timings TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
      timingsStart: '0800PM',
      timingsEnd: '1000AM',
    });
    await subAdminCreateEventPage.fillMaxTicketsPerDevice('-5');

    await subAdminCreateEventPage.nextButton.click();
    await subAdminCreateEventPage.expectInvalidTimingsRangeError();
    await subAdminCreateEventPage.expectMaxTicketsPerDeviceError();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });
});

test.describe('Sub Admin create event wizard — negative: employee uniqueness @sub-admin @regression', () => {
  test.beforeEach(async ({ subAdminCreateEventPage }) => {
    const suffix = Date.now();
    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Neg Employee Dup ${suffix}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Neg Employee Dup TA ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await subAdminCreateEventPage.goToNextStep();
  });

  test('rejects a second counter employee with an already-used mobile number', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    const suffix = Date.now();
    const sharedMobile = `9${String(suffix).slice(-9)}`;
    // Confirmed live on dev: Username strips every digit as typed — a numeric-only suffix
    // collapses both usernames to the same stripped value, defeating their uniqueness.
    const letters = uniqueLetters();

    await subAdminCreateEventPage.addCounterEmployee({
      firstName: 'QA',
      lastName: `SADupMobA${String(suffix).slice(-6)}`,
      username: `sadupmoba${letters}`,
      password: 'QaAuto@12345',
      mobileNumber: sharedMobile,
    });

    await subAdminCreateEventPage.submitCounterEmployee({
      firstName: 'QA',
      lastName: `SADupMobB${String(suffix).slice(-6)}`,
      username: `sadupmobb${letters}`,
      password: 'QaAuto@12345',
      mobileNumber: sharedMobile,
    });
    await subAdminCreateEventPage.expectDuplicateMobileError(sharedMobile);

    await subAdminCreateEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sub\/events$/);
  });

  test('rejects a second counter employee with an already-used full name', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    // Confirmed live on dev: Last Name strips digits too — a letters-only suffix avoids the
    // mismatch between what's typed and what's actually stored/shown.
    const letters = uniqueLetters();
    const sharedLastName = `SADupName${letters}`;

    await subAdminCreateEventPage.addCounterEmployee({
      firstName: 'QA',
      lastName: sharedLastName,
      username: `sadupnamea${letters}`,
      password: 'QaAuto@12345',
      mobileNumber: `9${String(Date.now()).slice(-9)}`,
    });

    await subAdminCreateEventPage.submitCounterEmployee({
      firstName: 'QA',
      lastName: sharedLastName,
      username: `sadupnameb${letters}`,
      password: 'QaAuto@12345',
      mobileNumber: `8${String(Date.now()).slice(-9)}`,
    });
    await subAdminCreateEventPage.expectDuplicateEmployeeNameError(`QA ${sharedLastName}`);

    await subAdminCreateEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sub\/events$/);
  });

  test('rejects a non-empty but badly-formatted password and mobile number', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.submitCounterEmployee({
      firstName: 'QA',
      lastName: 'SABadFormat',
      username: `sabadformat${Date.now()}`.slice(-20),
      password: 'password',
      mobileNumber: '12345',
    });
    await subAdminCreateEventPage.expectCounterEmployeeFormatErrors();

    await subAdminCreateEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sub\/events$/);
  });
});

test.describe('Sub Admin create event wizard — negative: ticket category validation @sub-admin @regression', () => {
  test.beforeEach(async ({ subAdminCreateEventPage }) => {
    const suffix = Date.now();
    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Neg Category ${suffix}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Neg Category TA ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await subAdminCreateEventPage.goToNextStep();
    await subAdminCreateEventPage.goToNextStep();
  });

  test('rejects a negative weekday price (zero itself is valid)', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '-50',
      weekendPrice: '0',
    });
    await subAdminCreateEventPage.publish();
    await subAdminCreateEventPage.expectCategoryPriceRequiredError('Adult');
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });

  test('rejects a weekday price over the 10000 maximum', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '99999',
      weekendPrice: '100',
    });
    await subAdminCreateEventPage.publish();
    await subAdminCreateEventPage.expectCategoryPriceMaxExceededError();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });

  test('rejects two ticket categories sharing the same English name', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '100',
      weekendPrice: '120',
    });
    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar Dup',
      weekdayPrice: '50',
      weekendPrice: '60',
    });
    await subAdminCreateEventPage.publish();
    await subAdminCreateEventPage.expectDuplicateTicketCategoryNameError('Adult');
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });
});

/**
 * DEF-004/005/006 (see docs/qa-reports/super-admin/defects.json — the frozen QA snapshot, where
 * all three are still Open): confirms the SAME shared wizard component now rejects
 * special-characters-only text for Sub Admin too, same as Super Admin — see
 * tests/super-admin/events.spec.ts for the full explanation of what changed on dev.
 */
test.describe('Sub Admin create event wizard — character-class validation (fixed on dev) @sub-admin @regression', () => {
  test('DEF-004: Event Name/Venue/City now reject special-characters-only text', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: '!@#$%^&*()',
      nameTamil: '!@#$%^&*() TA',
      venueEnglish: '!@#$%^&*()',
      venueTamil: '!@#$%^&*() TA',
      cityEnglish: '!@#$%^&*()',
      cityTamil: '!@#$%^&*() TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await subAdminCreateEventPage.nextButton.click();

    await subAdminCreateEventPage.expectRequiresLettersErrors();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);

    await subAdminCreateEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sub\/events$/);
  });

  test('DEF-005: Employee First/Last Name now reject special-characters-only text', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Neg CharClass Employee ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Neg CharClass Employee TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await subAdminCreateEventPage.goToNextStep();

    await subAdminCreateEventPage.submitCounterEmployee({
      firstName: '!@#$%',
      lastName: '&*()_+',
      username: `sauser${uniqueLetters()}`,
      password: 'QaAuto@12345',
      mobileNumber: `7${String(Date.now()).slice(-9)}`,
    });
    await subAdminCreateEventPage.expectFieldRequiredError('First name is required');
    await subAdminCreateEventPage.expectFieldRequiredError('Last name is required');

    await subAdminCreateEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sub\/events$/);
  });

  test('DEF-006: Ticket Category Name now rejects special-characters-only text', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Neg CharClass Category ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Neg CharClass Category TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: futureDate(10),
      endDate: futureDate(15),
    });
    await subAdminCreateEventPage.goToNextStep();
    await subAdminCreateEventPage.goToNextStep();

    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: '!@#$%',
      nameTamil: '!@#$% TA',
      weekdayPrice: '100',
      weekendPrice: '120',
    });
    await subAdminCreateEventPage.publish();

    // Confirmed live 2026-12-15: a symbols-only category name is now stripped to empty by the
    // same character filter as Name fields elsewhere (Employees, Sub Admins), which then trips
    // the ordinary "required" check — a blunter mechanism than the dedicated message this test
    // originally asserted, but it still blocks publishing either way. Step 3 has no Cancel button
    // (only Back/Publish Event), and since nothing was ever created there's nothing to clean up.
    await subAdminCreateEventPage.expectTicketCategoryNameRequiredError();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });
});

test.describe('Sub Admin create event wizard — positive @sub-admin @regression @write', () => {
  test('creates an event with only the required fields (no ticket categories)', async ({
    page,
    browser,
    subAdminCreateEventPage,
    eventDetailPage,
  }) => {
    const eventName = `${env.TEST_DATA_PREFIX} SubAdmin Event Minimal ${Date.now()}`;

    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: eventName,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Nigalvu Minimal ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: futureDate(10),
      endDate: futureDate(15),
    });

    // Employees are mandatory to leave this step — goToNextStep() auto-fills a throwaway
    // Counter + Gate employee behind the scenes when needed.
    await subAdminCreateEventPage.goToNextStep();
    await subAdminCreateEventPage.goToNextStep();
    await subAdminCreateEventPage.publish();

    await expect(page).toHaveURL(/\/sub\/events\/[0-9a-f-]+$/);
    await expect(eventDetailPage.headingFor(eventName)).toBeVisible();
    await eventDetailPage.expectCreatedToast(eventName);

    await deleteEventAsSuperAdmin(page, browser);
  });

  test('creates an event with a ticket category end-to-end', async ({
    page,
    browser,
    subAdminCreateEventPage,
    eventDetailPage,
  }) => {
    const suffix = Date.now();
    const eventName = `${env.TEST_DATA_PREFIX} SubAdmin Event Create ${suffix}`;

    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: eventName,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Nigalvu ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: futureDate(10),
      endDate: futureDate(15),
    });

    await subAdminCreateEventPage.goToNextStep();
    await subAdminCreateEventPage.goToNextStep();

    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '100',
      weekendPrice: '150',
    });

    await subAdminCreateEventPage.publish();

    await expect(page).toHaveURL(/\/sub\/events\/[0-9a-f-]+$/);
    await expect(eventDetailPage.headingFor(eventName)).toBeVisible();
    await eventDetailPage.expectCreatedToast(eventName);

    await deleteEventAsSuperAdmin(page, browser);
  });
});

test.describe('Sub Admin create event wizard — complete flow @sub-admin @demo @write', () => {
  test('positive: basic info, employees and multiple ticket categories', async ({
    page,
    browser,
    subAdminCreateEventPage,
    eventDetailPage,
    subAdminEmployeesPage,
  }) => {
    const suffix = Date.now();
    const eventName = `${env.TEST_DATA_PREFIX} SubAdmin Event Complete ${suffix}`;
    // Confirmed live on dev: Username and Last Name both strip every digit as typed, so a
    // digit-only suffix collapses to the same stripped value across runs and collides with a
    // previous run's (deactivated but still-registered) employee — letters distinguish instead.
    const counterLetters = uniqueLetters();
    const gateLetters = uniqueLetters();
    const counterUsername = `saautocounter${counterLetters}`;
    const gateUsername = `saautogate${gateLetters}`;
    const counterMobile = `9${String(suffix).slice(-9)}`;
    const gateMobile = `8${String(suffix).slice(-9)}`;
    const counterLastName = `SACounter${counterLetters}`;
    const gateLastName = `SAGate${gateLetters}`;

    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: eventName,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Nigalvu Complete ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: futureDate(10),
      endDate: futureDate(15),
    });
    await subAdminCreateEventPage.goToNextStep();

    await subAdminCreateEventPage.addCounterEmployee({
      firstName: 'QA',
      lastName: counterLastName,
      username: counterUsername,
      password: 'QaAuto@12345',
      mobileNumber: counterMobile,
    });
    await subAdminCreateEventPage.addGateEmployee({
      firstName: 'QA',
      lastName: gateLastName,
      username: gateUsername,
      password: 'QaAuto@12345',
      mobileNumber: gateMobile,
    });
    await subAdminCreateEventPage.goToNextStep();

    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '100',
      weekendPrice: '120',
    });
    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: 'Child',
      nameTamil: 'Kulandhai',
      weekdayPrice: '40',
      weekendPrice: '50',
    });
    await subAdminCreateEventPage.addTicketCategory({
      nameEnglish: 'Student',
      nameTamil: 'Maanavar',
      weekdayPrice: '35',
      weekendPrice: '45',
    });

    await subAdminCreateEventPage.publish();

    await expect(page).toHaveURL(/\/sub\/events\/[0-9a-f-]+$/);
    await expect(eventDetailPage.headingFor(eventName)).toBeVisible();
    await eventDetailPage.expectCreatedToast(eventName, { ticketCategories: 3, staff: 2 });

    await deleteEventAsSuperAdmin(page, browser);

    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.deactivateEmployee(counterUsername).catch((err: Error) => {
      test.info().annotations.push({ type: 'cleanup-warning', description: err.message });
    });
    await subAdminEmployeesPage.gateEmployeesTab.click();
    await subAdminEmployeesPage.deactivateEmployee(gateUsername).catch((err: Error) => {
      test.info().annotations.push({ type: 'cleanup-warning', description: err.message });
    });
  });

  test('negative: invalid data is rejected at every step', async ({
    page,
    subAdminCreateEventPage,
  }) => {
    const suffix = Date.now();

    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.nextButton.click();
    await subAdminCreateEventPage.expectRequiredFieldErrors();

    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Event Complete Negative ${suffix}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Nigalvu Complete Negative TA ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '20122026',
      endDate: '15122026',
    });
    await subAdminCreateEventPage.nextButton.click();
    await subAdminCreateEventPage.expectInvalidDateRangeError();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);

    await subAdminCreateEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} SubAdmin Event Complete Negative ${suffix}`,
      nameTamil: `${env.TEST_DATA_PREFIX} SubAdmin Nigalvu Complete Negative TA ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await subAdminCreateEventPage.goToNextStep();

    await subAdminCreateEventPage.submitEmptyCounterEmployee();
    await subAdminCreateEventPage.expectCounterEmployeeRequiredErrors();
    await subAdminCreateEventPage.goToNextStep();

    await subAdminCreateEventPage.addEmptyTicketCategory();
    await subAdminCreateEventPage.publish();
    await subAdminCreateEventPage.expectTicketCategoryNameRequiredError();

    await expect(page).toHaveURL(/\/sub\/events\/new$/);
  });
});
