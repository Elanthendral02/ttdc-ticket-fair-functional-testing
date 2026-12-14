import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';

/** Covers the Events list and the first step of the Create Event wizard. */
test.describe('Events @super-admin @smoke', () => {
  test.beforeEach(async ({ eventsPage }) => {
    await eventsPage.goto();
  });

  test('loads with status tabs and summary tiles', async ({ eventsPage }) => {
    await eventsPage.expectLoaded();
    await eventsPage.sidebar.expectActiveSection('Events');
    await expect(eventsPage.allTab).toBeVisible();
    await expect(eventsPage.ongoingTab).toBeVisible();
    await expect(eventsPage.upcomingTab).toBeVisible();
    await expect(eventsPage.completedTab).toBeVisible();
  });

  test('filters the list by search term @regression', async ({ eventsPage }) => {
    await eventsPage.searchFor('zzz-no-such-event-zzz');
    await expect(eventsPage.table).toContainText('No events match your filters.');
  });

  test('switches between status tabs @regression', async ({ eventsPage }) => {
    await eventsPage.upcomingTab.click();
    await expect(eventsPage.upcomingTab).toHaveAttribute('aria-selected', 'true');
  });

  test('opens the Create Event wizard @regression', async ({ page, eventsPage }) => {
    await eventsPage.goToCreateEvent();
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
    await expect(page.getByRole('heading', { name: 'Create Event' })).toBeVisible();
  });
});

/**
 * Negative paths through the Create Event wizard: every assertion here is that the wizard
 * stays put and shows the right error — none of these ever reach the detail page, so there's
 * nothing to clean up afterward.
 */
test.describe('Create Event wizard — negative @super-admin @regression', () => {
  test.beforeEach(async ({ createEventPage }) => {
    await createEventPage.goto();
  });

  test('requires the core event-details fields before continuing', async ({ createEventPage }) => {
    await createEventPage.nextButton.click();
    await createEventPage.expectRequiredFieldErrors();
  });

  /**
   * Each mandatory field tested ONE AT A TIME, with every other mandatory field filled validly —
   * the opposite of the all-empty test above. This matters because a bundled "submit everything
   * empty" test can't prove any single field's own required check actually works in isolation
   * (it could, in principle, only fire as a side effect of other fields also being empty).
   * Confirmed live for all 8: leaving just one field blank shows ONLY that field's message, with
   * no other error appearing and no advance past step 1.
   */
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
      createEventPage,
    }) => {
      const suffix = Date.now();
      await createEventPage.fillEventDetails({
        nameEnglish: `${env.TEST_DATA_PREFIX} Isolated ${suffix}`,
        nameTamil: `${env.TEST_DATA_PREFIX} Isolated TA ${suffix}`,
        venueEnglish: 'QA Test Hall',
        venueTamil: 'QA Test Hall TA',
        cityEnglish: 'Chennai',
        cityTamil: 'Chennai TA',
        startDate: '15122026',
        endDate: '20122026',
        [field]: '', // only this one mandatory field is left blank
      });
      await createEventPage.nextButton.click();
      await createEventPage.expectFieldRequiredError(expectedError);
      await expect(page).toHaveURL(/\/sa\/events\/new$/);
    });
  }

  test('rejects an End Date before the Start Date', async ({ page, createEventPage }) => {
    await createEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} Neg Date Order ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} Neg Date Order TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '20122026', // 20 Dec
      endDate: '15122026', // 15 Dec — before the start date
    });

    await createEventPage.nextButton.click();
    await createEventPage.expectInvalidDateRangeError();
    // Validation blocks the step from advancing — still on the wizard, nothing was created.
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });

  test('requires a ticket category to have an English name before publishing', async ({
    page,
    createEventPage,
  }) => {
    await createEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} Neg Ticket Category ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} Neg Ticket Category TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.goToNextStep(); // Event Details -> Employees
    await createEventPage.goToNextStep(); // Employees -> Ticket Pricing

    // Add a ticket category row but leave every field empty, then try to publish.
    await createEventPage.addEmptyTicketCategory();
    await createEventPage.publish();

    await createEventPage.expectTicketCategoryNameRequiredError();
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });

  test('cancel returns to the events list without saving', async ({ page, createEventPage }) => {
    await createEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });

  test('treats whitespace-only text fields as empty', async ({ page, createEventPage }) => {
    await createEventPage.fillEventDetails({
      nameEnglish: '   ',
      nameTamil: '   ',
      venueEnglish: '   ',
      venueTamil: '   ',
      cityEnglish: '   ',
      cityTamil: '   ',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.nextButton.click();
    await createEventPage.expectTextFieldRequiredErrors();
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });

  test('rejects Timings End before Timings Start and a negative Max tickets per device', async ({
    page,
    createEventPage,
  }) => {
    await createEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} Neg Timings ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} Neg Timings TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
      timingsStart: '0800PM', // 8:00 PM
      timingsEnd: '1000AM', // 10:00 AM — before the start time
    });
    await createEventPage.fillMaxTicketsPerDevice('-5');

    await createEventPage.nextButton.click();
    await createEventPage.expectInvalidTimingsRangeError();
    await createEventPage.expectMaxTicketsPerDeviceError();
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });
});

/**
 * Employee uniqueness constraints on step 2 — confirmed live, not guessed: mobile number and
 * full (first + last) name must each be unique across every employee in the system. The first
 * "Add Counter Employee" in each test succeeds and shows up in the wizard's own "Assigned
 * Counter Employees" panel, but it's only a draft at that point — confirmed live that clicking
 * Cancel discards it along with the rest of the wizard (it never appears anywhere in the real
 * Employees list afterward), so there's nothing left to clean up once Cancel is clicked.
 */
test.describe('Create Event wizard — negative: employee uniqueness @super-admin @regression', () => {
  test.beforeEach(async ({ createEventPage }) => {
    const suffix = Date.now();
    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} Neg Employee Dup ${suffix}`,
      nameTamil: `${env.TEST_DATA_PREFIX} Neg Employee Dup TA ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.goToNextStep();
  });

  test('rejects a second counter employee with an already-used mobile number', async ({
    page,
    createEventPage,
  }) => {
    const suffix = Date.now();
    const sharedMobile = `9${String(suffix).slice(-9)}`;

    await createEventPage.addCounterEmployee({
      firstName: 'QA',
      lastName: `DupMobileA${String(suffix).slice(-6)}`,
      username: `qadupmob1${suffix}`.slice(-20),
      password: 'QaAuto@12345',
      mobileNumber: sharedMobile,
    });

    await createEventPage.submitCounterEmployee({
      firstName: 'QA',
      lastName: `DupMobileB${String(suffix).slice(-6)}`,
      username: `qadupmob2${suffix}`.slice(-20),
      password: 'QaAuto@12345',
      mobileNumber: sharedMobile, // same mobile as the employee just added above
    });
    await createEventPage.expectDuplicateMobileError(sharedMobile);

    // Cancel discards the whole draft, including the first (draft-only) employee above.
    await createEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });

  test('rejects a second counter employee with an already-used full name', async ({
    page,
    createEventPage,
  }) => {
    const suffix = Date.now();
    const sharedLastName = `DupName${String(suffix).slice(-6)}`;

    await createEventPage.addCounterEmployee({
      firstName: 'QA',
      lastName: sharedLastName,
      username: `qadupname1${suffix}`.slice(-20),
      password: 'QaAuto@12345',
      mobileNumber: `9${String(suffix).slice(-9)}`,
    });

    await createEventPage.submitCounterEmployee({
      firstName: 'QA', // same first + last name as the employee just added above
      lastName: sharedLastName,
      username: `qadupname2${suffix}`.slice(-20),
      password: 'QaAuto@12345',
      mobileNumber: `8${String(suffix).slice(-9)}`, // different mobile — only the name collides
    });
    await createEventPage.expectDuplicateEmployeeNameError(`QA ${sharedLastName}`);

    await createEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });

  test('rejects a non-empty but badly-formatted password and mobile number', async ({
    page,
    createEventPage,
  }) => {
    await createEventPage.submitCounterEmployee({
      firstName: 'QA',
      lastName: 'BadFormat',
      username: `qabadformat${Date.now()}`.slice(-20),
      password: 'password', // non-empty, but fails the complexity rule
      mobileNumber: '12345', // non-empty, but not 10 digits
    });
    await createEventPage.expectCounterEmployeeFormatErrors();

    await createEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });
});

/**
 * Ticket category validation on step 3 — confirmed live: a negative price is rejected by the
 * browser itself (the `type="number" min="0"` field ends up empty) and reported as a missing
 * price, zero is a valid price, a price over the field's own max (10000) is reported separately,
 * and two categories sharing the same English name are rejected on Publish. None of these ever
 * reach the detail page, so there's nothing to clean up afterward.
 */
test.describe('Create Event wizard — negative: ticket category validation @super-admin @regression', () => {
  test.beforeEach(async ({ createEventPage }) => {
    const suffix = Date.now();
    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} Neg Category ${suffix}`,
      nameTamil: `${env.TEST_DATA_PREFIX} Neg Category TA ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.goToNextStep(); // Event Details -> Employees
    await createEventPage.goToNextStep(); // Employees -> Ticket Pricing
  });

  test('rejects a negative weekday price (zero itself is valid)', async ({
    page,
    createEventPage,
  }) => {
    await createEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '-50',
      weekendPrice: '0',
    });
    await createEventPage.publish();
    await createEventPage.expectCategoryPriceRequiredError('Adult');
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });

  test('rejects a weekday price over the 10000 maximum', async ({ page, createEventPage }) => {
    await createEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '99999',
      weekendPrice: '100',
    });
    await createEventPage.publish();
    await createEventPage.expectCategoryPriceMaxExceededError();
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });

  test('rejects two ticket categories sharing the same English name', async ({
    page,
    createEventPage,
  }) => {
    await createEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '100',
      weekendPrice: '120',
    });
    await createEventPage.addTicketCategory({
      nameEnglish: 'Adult', // same English name as the category just added above
      nameTamil: 'Periyavar Dup',
      weekdayPrice: '50',
      weekendPrice: '60',
    });
    await createEventPage.publish();
    await createEventPage.expectDuplicateTicketCategoryNameError('Adult');
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });
});

/**
 * Known defects (DEF-004/005/006, see docs/qa-reports/super-admin/defects.json): none of these
 * text fields require at least one letter — special-characters-only or digits-only text is
 * silently accepted everywhere it was tried (confirmed live, not guessed). These tests lock in
 * the CURRENT (buggy) behaviour on purpose: if the app ever adds the missing character-class
 * validation, the matching test below will start failing — that's the signal to update/close the
 * linked defect, not a regression to "fix" by changing the assertion.
 */
test.describe('Create Event wizard — known defects: missing character-class validation @super-admin @regression', () => {
  test('DEF-004: Event Name/Venue/City accept special-characters-only text', async ({
    page,
    createEventPage,
  }) => {
    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: '!@#$%^&*()',
      nameTamil: '!@#$%^&*() TA',
      venueEnglish: '!@#$%^&*()',
      venueTamil: '!@#$%^&*() TA',
      cityEnglish: '!@#$%^&*()',
      cityTamil: '!@#$%^&*() TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.nextButton.click();

    // No validation error — the wizard accepts it and advances straight to step 2.
    await expect(page.getByRole('heading', { name: 'Add Counter Employees' })).toBeVisible();

    await createEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });

  test('DEF-005: Employee First/Last Name and Username accept special-characters-only text', async ({
    page,
    createEventPage,
  }) => {
    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} Neg CharClass Employee ${Date.now()}`,
      nameTamil: `${env.TEST_DATA_PREFIX} Neg CharClass Employee TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.goToNextStep();

    // addCounterEmployee() waits for "Assigned Counter Employees (1)" — if this resolves, the
    // employee was accepted with no rejection despite every name field being symbols only.
    await createEventPage.addCounterEmployee({
      firstName: '!@#$%',
      lastName: '&*()_+',
      username: `user!@#${Date.now()}`.slice(-20),
      password: 'QaAuto@12345',
      mobileNumber: `7${String(Date.now()).slice(-9)}`,
    });

    await createEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });

  test('DEF-006: Ticket Category Name accepts special-characters-only text', async ({
    page,
    createEventPage,
    eventDetailPage,
  }) => {
    const eventName = `${env.TEST_DATA_PREFIX} Neg CharClass Category ${Date.now()}`;

    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: eventName,
      nameTamil: `${env.TEST_DATA_PREFIX} Neg CharClass Category TA ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.goToNextStep();
    await createEventPage.goToNextStep();

    await createEventPage.addTicketCategory({
      nameEnglish: '!@#$%',
      nameTamil: '!@#$% TA',
      weekdayPrice: '100',
      weekendPrice: '120',
    });
    await createEventPage.publish();

    // No validation error — the event publishes with a symbols-only ticket category name.
    await expect(page).toHaveURL(/\/sa\/events\/[0-9a-f-]+$/);
    await eventDetailPage.expectCreatedToast(eventName);

    await eventDetailPage.deleteEvent();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });
});

/**
 * Positive paths: both actually publish a real (QA-AUTO-prefixed) event and both delete it
 * immediately after asserting success, so the QA environment doesn't accumulate test data.
 */
test.describe('Create Event wizard — positive @super-admin @regression @write', () => {
  test('creates an event with only the required fields (no employees, no ticket categories)', async ({
    page,
    createEventPage,
    eventDetailPage,
  }) => {
    const eventName = `${env.TEST_DATA_PREFIX} Event Minimal ${Date.now()}`;

    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: eventName,
      nameTamil: `${env.TEST_DATA_PREFIX} Nigalvu Minimal ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });

    await createEventPage.goToNextStep(); // Event Details -> Employees (left empty, optional)
    await createEventPage.goToNextStep(); // Employees -> Ticket Pricing (left empty, optional)
    await createEventPage.publish();

    await expect(page).toHaveURL(/\/sa\/events\/[0-9a-f-]+$/);
    await expect(eventDetailPage.headingFor(eventName)).toBeVisible();
    await eventDetailPage.expectCreatedToast(eventName);

    await eventDetailPage.deleteEvent();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });

  test('creates an event with a ticket category end-to-end', async ({
    page,
    createEventPage,
    eventDetailPage,
  }) => {
    const eventName = `${env.TEST_DATA_PREFIX} Event Create ${Date.now()}`;

    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: eventName,
      nameTamil: `${env.TEST_DATA_PREFIX} Nigalvu ${Date.now()}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });

    await createEventPage.goToNextStep(); // Event Details -> Employees (left empty, optional)
    await createEventPage.goToNextStep(); // Employees -> Ticket Pricing

    await createEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '100',
      weekendPrice: '150',
    });

    await createEventPage.publish();

    // The wizard redirects to the new event's detail page on success.
    await expect(page).toHaveURL(/\/sa\/events\/[0-9a-f-]+$/);
    await expect(eventDetailPage.headingFor(eventName)).toBeVisible();
    await eventDetailPage.expectCreatedToast(eventName);

    // Clean up: this is QA-AUTO test data, safe to delete immediately after asserting creation.
    await eventDetailPage.deleteEvent();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });
});

/**
 * One complete positive run and one complete negative run through every step of the wizard
 * (Event Details -> Employees -> Ticket Pricing), each tagged @demo for a quick, isolated run:
 *   npx playwright test --project=super-admin --grep @demo
 */
test.describe('Create Event wizard — complete flow @super-admin @demo @write', () => {
  test('positive: basic info, employees and multiple ticket categories', async ({
    page,
    createEventPage,
    eventDetailPage,
    employeesPage,
  }) => {
    const suffix = Date.now();
    const eventName = `${env.TEST_DATA_PREFIX} Event Complete ${suffix}`;
    // Usernames are capped at 20 chars; slice from the end (not the start) so the full
    // timestamp survives — Date.now()'s leading digits barely change run to run, so trimming
    // off the tail instead would make usernames collide with earlier runs within the same ~15
    // minutes (a real bug this test tripped over, not a hypothetical).
    const counterUsername = `qaautocounter${suffix}`.slice(-20);
    const gateUsername = `qaautogate${suffix}`.slice(-20);
    // Mobile numbers must be unique across every employee in the system (confirmed live:
    // a fixed number here collided with an already-existing employee and silently failed to
    // add) — derive two distinct 10-digit numbers from the timestamp instead of hardcoding one.
    const counterMobile = `9${String(suffix).slice(-9)}`;
    const gateMobile = `8${String(suffix).slice(-9)}`;
    // The full (first + last) name must ALSO be unique across employees — and since employees
    // can only be deactivated, never deleted, a fixed "QA Counter"/"QA Gate" collides with the
    // previous run's (deactivated but still-registered) employee of the same name.
    const counterLastName = `Counter${String(suffix).slice(-6)}`;
    const gateLastName = `Gate${String(suffix).slice(-6)}`;

    // Step 1 — Event Details
    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: eventName,
      nameTamil: `${env.TEST_DATA_PREFIX} Nigalvu Complete ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.goToNextStep();

    // Step 2 — Employees
    await createEventPage.addCounterEmployee({
      firstName: 'QA',
      lastName: counterLastName,
      username: counterUsername,
      password: 'QaAuto@12345',
      mobileNumber: counterMobile,
    });
    await createEventPage.addGateEmployee({
      firstName: 'QA',
      lastName: gateLastName,
      username: gateUsername,
      password: 'QaAuto@12345',
      mobileNumber: gateMobile,
    });
    await createEventPage.goToNextStep();

    // Step 3 — Ticket Pricing (three categories, same shape as the manual walkthrough)
    await createEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '100',
      weekendPrice: '120',
    });
    await createEventPage.addTicketCategory({
      nameEnglish: 'Child',
      nameTamil: 'Kulandhai',
      weekdayPrice: '40',
      weekendPrice: '50',
    });
    await createEventPage.addTicketCategory({
      nameEnglish: 'Student',
      nameTamil: 'Maanavar',
      weekdayPrice: '35',
      weekendPrice: '45',
    });

    await createEventPage.publish();

    await expect(page).toHaveURL(/\/sa\/events\/[0-9a-f-]+$/);
    await expect(eventDetailPage.headingFor(eventName)).toBeVisible();
    await eventDetailPage.expectCreatedToast(eventName, { ticketCategories: 3, staff: 2 });

    // Clean up: delete the event (its own confirmation dialog says staff accounts are kept),
    // then deactivate the two employees it created — Employees has no delete action, only
    // Active/Inactive. Best-effort: the list can take a moment to index a just-published
    // employee, and the core assertions above have already passed by this point, so a slow
    // index shouldn't fail the whole test — just leave a clear note for manual follow-up.
    await eventDetailPage.deleteEvent();
    await expect(page).toHaveURL(/\/sa\/events$/);

    await employeesPage.goto();
    await employeesPage.deactivateEmployee(counterUsername).catch((err: Error) => {
      test.info().annotations.push({ type: 'cleanup-warning', description: err.message });
    });
    await employeesPage.gateEmployeesTab.click();
    await employeesPage.deactivateEmployee(gateUsername).catch((err: Error) => {
      test.info().annotations.push({ type: 'cleanup-warning', description: err.message });
    });
  });

  test('negative: invalid data is rejected at every step', async ({ page, createEventPage }) => {
    const suffix = Date.now();

    // Step 1 — empty required fields
    await createEventPage.goto();
    await createEventPage.nextButton.click();
    await createEventPage.expectRequiredFieldErrors();

    // Step 1 — fixed name/venue/city, but an invalid date range (End before Start)
    await createEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} Event Complete Negative ${suffix}`,
      nameTamil: `${env.TEST_DATA_PREFIX} Nigalvu Complete Negative TA ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '20122026',
      endDate: '15122026',
    });
    await createEventPage.nextButton.click();
    await createEventPage.expectInvalidDateRangeError();
    await expect(page).toHaveURL(/\/sa\/events\/new$/);

    // Correct the date range so step 1 is valid and step 2's validation can be reached.
    await createEventPage.fillEventDetails({
      nameEnglish: `${env.TEST_DATA_PREFIX} Event Complete Negative ${suffix}`,
      nameTamil: `${env.TEST_DATA_PREFIX} Nigalvu Complete Negative TA ${suffix}`,
      venueEnglish: 'QA Test Hall',
      venueTamil: 'QA Test Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: '15122026',
      endDate: '20122026',
    });
    await createEventPage.goToNextStep();

    // Step 2 — empty employee fields
    await createEventPage.submitEmptyCounterEmployee();
    await createEventPage.expectCounterEmployeeRequiredErrors();
    await createEventPage.goToNextStep(); // Employees stays optional even with a rejected attempt sitting there

    // Step 3 — ticket category with no English name blocks publish
    await createEventPage.addEmptyTicketCategory();
    await createEventPage.publish();
    await createEventPage.expectTicketCategoryNameRequiredError();

    // Never left the wizard — nothing was created at any step, so there's nothing to clean up.
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });
});
