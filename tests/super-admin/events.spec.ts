import { test, expect } from '../../src/fixtures';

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

test.describe('Create Event wizard — step 1 validation @super-admin @regression', () => {
  test.beforeEach(async ({ createEventPage }) => {
    await createEventPage.goto();
  });

  test('requires the core event-details fields before continuing', async ({ createEventPage }) => {
    await createEventPage.nextButton.click();
    await createEventPage.expectRequiredFieldErrors();
  });

  test('cancel returns to the events list without saving', async ({ page, createEventPage }) => {
    await createEventPage.cancelButton.click();
    await expect(page).toHaveURL(/\/sa\/events$/);
  });
});
