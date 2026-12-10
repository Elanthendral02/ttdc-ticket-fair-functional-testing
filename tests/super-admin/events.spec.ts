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
    await expect(eventsPage.overTab).toBeVisible();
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
    await createEventPage.addTicketCategoryButton.click();
    await createEventPage.publish();

    await createEventPage.expectTicketCategoryNameRequiredError();
    await expect(page).toHaveURL(/\/sa\/events\/new$/);
  });

  test('cancel returns to the events list without saving', async ({ page, createEventPage }) => {
    await createEventPage.cancelButton.click();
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
