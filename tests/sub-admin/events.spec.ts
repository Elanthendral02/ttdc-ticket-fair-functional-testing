import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';
import { roleConfigs } from '../../src/config/roles';

/**
 * Sub Admin's own `/sub/events` + `/sub/events/new` wizard — identical components to Super
 * Admin's own `/sa/events` + `/sa/events/new`. This account's Access grid grants Events/Counter
 * Employees/Gate staff/Ticket Categories View+Add+Edit, so the full wizard (including publish)
 * applies equally; scoped to smoke + one negative + one known-defect lock-in + one full positive
 * publish, rather than Super Admin's full 31-test depth already established there.
 */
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

  test('opens the Create Event wizard @regression', async ({ page, subAdminEventsPage }) => {
    await subAdminEventsPage.goToCreateEvent();
    await expect(page).toHaveURL(/\/sub\/events\/new$/);
    await expect(page.getByRole('heading', { name: 'Create Event' })).toBeVisible();
  });
});

test.describe('Sub Admin create event wizard — negative @sub-admin @regression', () => {
  test('requires the core event-details fields before continuing', async ({
    subAdminCreateEventPage,
  }) => {
    await subAdminCreateEventPage.goto();
    await subAdminCreateEventPage.nextButton.click();
    await subAdminCreateEventPage.expectRequiredFieldErrors();
  });

  /**
   * Known defect (DEF-004, see docs/qa-reports/dev/defects.json): Event Name/Venue/City accept
   * special-characters-only text with no character-class validation — confirmed on Super Admin's
   * own wizard, and this locks in that the SAME shared wizard component behaves identically for
   * Sub Admin.
   */
  test('DEF-004: Event Name/Venue/City accept special-characters-only text', async ({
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

    await expect(page.getByRole('heading', { name: 'Add Counter Employees' })).toBeVisible();

    await subAdminCreateEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sub\/events$/);
  });
});

test.describe('Sub Admin create event wizard — positive @sub-admin @regression @write', () => {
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
      startDate: '15122026',
      endDate: '20122026',
    });

    await subAdminCreateEventPage.goToNextStep(); // Event Details -> Employees (left empty)
    await subAdminCreateEventPage.goToNextStep(); // Employees -> Ticket Pricing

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

    // Clean up: this is QA-AUTO test data, but Sub Admin has no "Delete event" button on its own
    // detail page (confirmed live — only Super Admin can delete an event, regardless of who
    // created it). Super Admin CAN see and delete it at the same ID under /sa/, so clean up
    // there via a disposable Super-Admin-authenticated context instead.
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
  });
});
