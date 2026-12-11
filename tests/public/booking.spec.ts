import { test, expect } from '../../src/fixtures';
import type { Browser, Page } from '@playwright/test';
import { env } from '../../src/config/env';
import { roleConfigs } from '../../src/config/roles';
import { CreateEventPage } from '../../src/pages/admin/events.page';
import { SubAdminCreateEventPage } from '../../src/pages/sub-admin/events.page';

/**
 * End-to-end coverage of the public customer booking flow (`/shop`), cross-checked against
 * events created from BOTH the Super Admin and Sub Admin portals — confirmed live that an event
 * created by either role shows up identically on the public site (same shared Events entity,
 * just created via a different portal).
 *
 * IMPORTANT — payment boundary: the booking wizard's 3rd step ends at a REAL payment gateway
 * (Paytm, "Secured by Indian Overseas Bank payment gateway" / SBI — confirmed live, no sandbox
 * indicator anywhere). Every test here stops at `bookingWizardPage.expectReadyToPay()` —
 * confirming the Pay button is visible, enabled and correctly priced — and never clicks it.
 * Completing a real payment transaction is permanently out of scope for this suite.
 *
 * IMPORTANT — only a not-yet-started event can be deleted (confirmed live the hard way): once an
 * event's Start Date has passed (Ongoing), its detail page drops the Delete button entirely and
 * only offers Edit (DEF-014); once its End Date has passed too (Completed), "Nothing can be
 * changed" at all (DEF-013). This means an "ongoing" or "ended" test event is PERMANENT the
 * moment it's published — there is no cleanup path. Consequently:
 *   - "Upcoming" scenarios below create-and-delete a fresh event per run (safe, repeatable —
 *     confirmed these DO delete cleanly while still not-yet-started).
 *   - "Ongoing" and "ended" scenarios instead reuse FIXED permanent fixtures created once (IDs
 *     below), never created fresh per run. Do not add a test that creates a new ongoing or ended
 *     event — reuse these, or ask before minting another permanent fixture.
 *
 * IMPORTANT — DEF-015: an Upcoming (not-yet-started) event NEVER appears in the public shop's
 * "Current & Upcoming Events" listing, confirmed live with 3 separately created Upcoming events —
 * only Ongoing ones show up there, despite the page's own name/copy implying upcoming events are
 * included too. It IS fully reachable and bookable via its direct `/shop/events/{id}` URL the
 * whole time (confirmed), so the "upcoming" tests below navigate straight there by ID rather than
 * going through the shop listing, and separately lock in that it's absent from the listing.
 */
const FIXTURES = {
  /** "QA-AUTO Ended Check 1796935682767" — Super Admin, Dec 1-5 2026 (fully past). */
  endedSuperAdmin: 'a530164b-1f99-41a3-bc36-5edceff555de',
  /** "QA-AUTO Public Ongoing SuperAdmin 1796936261257" — Super Admin, Dec 8-20 2026, 10am-6pm. */
  ongoingSuperAdmin: '21799dfd-b1a7-47b1-9bb4-d78ce59ab74a',
  /** "QA-AUTO PERMANENT Ongoing Fixture (Sub Admin)" — Sub Admin, Dec 8-20 2026, 12pm-8pm. */
  ongoingSubAdmin: '029b4441-3f4f-43e9-9c51-ba14675641d7',
} as const;

/** The Adult category's weekday vs weekend price depends on which calendar day actually got
 * selected (`selectFirstOpenDate()` picks whichever is first available, not a fixed weekday) —
 * computed from the day label itself (e.g. "Saturday, 20 Dec 2026") rather than assumed, since
 * guessing wrong here would make the Pay-button price assertion flaky. */
function expectedAdultTotal(dateLabel: string, ticketCount: number): string {
  const isWeekend = /^(Saturday|Sunday)/.test(dateLabel);
  const unitPrice = isWeekend ? 60 : 40;
  return `₹${unitPrice * ticketCount}`;
}

/** `readCalendarDays()` returns the WHOLE rendered month, including days outside the event's own
 * date range (which are correctly "not open for booking" for an unrelated reason — they're simply
 * not this event's dates at all). Filters down to just the day-of-month range actually being
 * tested, so "every day is open" assertions aren't skewed by days that were never bookable to
 * begin with. */
function daysInRange(
  days: Array<{ label: string; open: boolean }>,
  fromDayOfMonth: number,
  toDayOfMonth: number,
): Array<{ label: string; open: boolean }> {
  return days.filter((d) => {
    const match = d.label.match(/^\w+, (\d+) \w+ \d{4}/);
    const dayOfMonth = match ? Number(match[1]) : -1;
    return dayOfMonth >= fromDayOfMonth && dayOfMonth <= toDayOfMonth;
  });
}

/**
 * Creates a full event (banner, description, one Counter employee, one Adult ticket category)
 * via the given role and returns a `cleanup()` that deletes it. ONLY use this for events whose
 * Start Date is in the future (Upcoming) — see the file header for why an ongoing/ended one must
 * never be minted this way.
 */
async function createUpcomingEventAs(
  browser: Browser,
  role: 'super-admin' | 'sub-admin',
  details: {
    eventName: string;
    startDate: string;
    endDate: string;
    timingsStart: string;
    timingsEnd: string;
  },
): Promise<{ id: string; page: Page; cleanup: () => Promise<void> }> {
  const context = await browser.newContext({
    storageState: roleConfigs[role].storageStatePath ?? undefined,
  });
  const page = await context.newPage();
  const createPage =
    role === 'super-admin' ? new CreateEventPage(page) : new SubAdminCreateEventPage(page);

  await createPage.goto();
  await createPage.fillEventDetails({
    nameEnglish: details.eventName,
    nameTamil: `${details.eventName} TA`,
    venueEnglish: 'QA Test Hall',
    venueTamil: 'QA Test Hall TA',
    cityEnglish: 'Chennai',
    cityTamil: 'Chennai TA',
    startDate: details.startDate,
    endDate: details.endDate,
    timingsStart: details.timingsStart,
    timingsEnd: details.timingsEnd,
  });
  await createPage.goToNextStep();
  await createPage.addCounterEmployee({
    firstName: 'QA',
    lastName: `Public${Date.now().toString().slice(-6)}`,
    username: `qapublicbooking${Date.now()}`.slice(-20),
    password: 'QaAuto@12345',
    mobileNumber: `9${String(Date.now()).slice(-9)}`,
  });
  await createPage.goToNextStep();
  await createPage.addTicketCategory({
    nameEnglish: 'Adult',
    nameTamil: 'Periyavar',
    weekdayPrice: '40',
    weekendPrice: '60',
  });
  await createPage.publish();
  await page.waitForURL(/\/(sa|sub)\/events\/[0-9a-f-]+$/);
  const id = page.url().split('/').pop() as string;

  const cleanup = async () => {
    // Sub Admin cannot delete its own event (confirmed live, see tests/sub-admin/events.spec.ts) —
    // always clean up through a Super Admin context regardless of who created it.
    const superAdminContext =
      role === 'super-admin'
        ? context
        : await browser.newContext({
            storageState: roleConfigs['super-admin'].storageStatePath ?? undefined,
          });
    const superAdminPage = role === 'super-admin' ? page : await superAdminContext.newPage();
    await superAdminPage.goto(`${roleConfigs['super-admin'].baseURL}/sa/events/${id}`);
    await superAdminPage.getByRole('button', { name: 'Delete event' }).click();
    await superAdminPage.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(superAdminPage).toHaveURL(/\/sa\/events$/);
    if (role !== 'super-admin') await superAdminContext.close();
    await context.close();
  };

  return { id, page, cleanup };
}

test.describe('Public booking — known permanent fixtures @public @regression', () => {
  test('DEF-013: a Completed event has no delete action anywhere in the admin UI', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: roleConfigs['super-admin'].storageStatePath ?? undefined,
    });
    const page = await context.newPage();
    await page.goto(`${roleConfigs['super-admin'].baseURL}/sa/events/${FIXTURES.endedSuperAdmin}`);
    await expect(page.getByText('This event has ended. Nothing can be changed.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete event' })).toHaveCount(0);
    await context.close();
  });

  test('DEF-014: an Ongoing (started) event has no delete action either, only Edit', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: roleConfigs['super-admin'].storageStatePath ?? undefined,
    });
    const page = await context.newPage();
    await page.goto(
      `${roleConfigs['super-admin'].baseURL}/sa/events/${FIXTURES.ongoingSuperAdmin}`,
    );
    await expect(page.getByText(/This event has started\./)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete event' })).toHaveCount(0);
    await context.close();
  });

  test('an ended event is not listed on the public shop and its detail page redirects away', async ({
    page,
    shopPage,
  }) => {
    await shopPage.goto();
    await shopPage.expectEventNotListed('QA-AUTO Ended Check');

    await page.goto(`/shop/events/${FIXTURES.endedSuperAdmin}`);
    await expect(page).toHaveURL(/\/shop$/);
  });

  test('ongoing event (Super Admin fixture): past visit days closed, today onward open, bookable to Review & Pay', async ({
    page,
    shopPage,
    publicEventDetailPage,
    bookingWizardPage,
  }) => {
    // Full name, not just the shared "QA-AUTO Public Ongoing SuperAdmin" prefix — a duplicate
    // fixture from the same discovery (see file header) shares that prefix and would otherwise
    // strict-mode-collide here.
    const eventName = 'QA-AUTO Public Ongoing SuperAdmin 1796936261257';
    await shopPage.goto();
    await shopPage.expectEventListed(eventName);
    await expect(shopPage.bannerImageFor(eventName)).toBeVisible();

    await publicEventDetailPage.gotoId(FIXTURES.ongoingSuperAdmin);
    expect(await publicEventDetailPage.sectionValue('Dates')).toBe('8 Dec 2026 – 20 Dec 2026');
    expect(await publicEventDetailPage.sectionValue('Timings')).toBe('10:00 am – 6:00 pm, daily');
    expect(await publicEventDetailPage.sectionValue('Venue')).toBe('QA Test Hall, Chennai');

    await publicEventDetailPage.startBooking();
    await page.waitForURL(/\/date$/);
    const allDays = await bookingWizardPage.readCalendarDays();
    const eventDays = daysInRange(allDays, 8, 20);
    expect(eventDays).toHaveLength(13);
    const pastDays = daysInRange(eventDays, 8, 10);
    expect(pastDays).toHaveLength(3);
    expect(pastDays.every((d) => !d.open)).toBe(true); // before today (11 Dec) -> closed
    expect(eventDays.some((d) => d.open)).toBe(true); // today-or-later -> open

    const selectedDate = await bookingWizardPage.selectFirstOpenDate();
    await bookingWizardPage.continueButton.click();
    await page.waitForURL(/\/tickets$/);
    await bookingWizardPage.addTicket('Adult', 2);
    await bookingWizardPage.continueButton.click();
    await page.waitForURL(/\/review$/);

    await bookingWizardPage.fillContactDetails({
      mobile: '9876543211',
      fullName: 'QA Automation Guest Two',
    });
    await bookingWizardPage.selectGateway('sbi');
    await bookingWizardPage.acceptConsent();
    await bookingWizardPage.expectReadyToPay(expectedAdultTotal(selectedDate, 2));
  });

  test('ongoing event (Sub Admin fixture): shows up identically on the public shop, bookable to Review & Pay', async ({
    page,
    shopPage,
    publicEventDetailPage,
    bookingWizardPage,
  }) => {
    await shopPage.goto();
    await shopPage.expectEventListed('QA-AUTO PERMANENT Ongoing Fixture (Sub Admin)');
    await expect(
      shopPage.bannerImageFor('QA-AUTO PERMANENT Ongoing Fixture (Sub Admin)'),
    ).toBeVisible();
    await expect(shopPage.cardFor('QA-AUTO PERMANENT Ongoing Fixture (Sub Admin)')).toContainText(
      'QA Test Hall, Chennai',
    );

    await publicEventDetailPage.gotoId(FIXTURES.ongoingSubAdmin);
    expect(await publicEventDetailPage.sectionValue('Dates')).toBe('8 Dec 2026 – 20 Dec 2026');
    expect(await publicEventDetailPage.sectionValue('Timings')).toBe('12:00 pm – 8:00 pm, daily');
    expect(await publicEventDetailPage.sectionValue('Venue')).toBe('QA Test Hall, Chennai');

    await publicEventDetailPage.startBooking();
    await page.waitForURL(/\/date$/);
    const selectedDate = await bookingWizardPage.selectFirstOpenDate();
    await bookingWizardPage.continueButton.click();
    await page.waitForURL(/\/tickets$/);

    await bookingWizardPage.addTicket('Adult', 1);
    await bookingWizardPage.continueButton.click();
    await page.waitForURL(/\/review$/);

    await bookingWizardPage.fillContactDetails({
      mobile: '9876543212',
      fullName: 'QA Automation Guest Three',
    });
    await bookingWizardPage.selectGateway('iob');
    await bookingWizardPage.acceptConsent();
    await bookingWizardPage.expectReadyToPay(expectedAdultTotal(selectedDate, 1));
  });
});

test.describe('Public booking — upcoming event created and cleaned up per run @public @regression @write', () => {
  test('Super Admin: fully future dates are all open for booking', async ({
    browser,
    page,
    shopPage,
    publicEventDetailPage,
    bookingWizardPage,
  }) => {
    const eventName = `${env.TEST_DATA_PREFIX} Public Upcoming SuperAdmin ${Date.now()}`;
    const { id, cleanup } = await createUpcomingEventAs(browser, 'super-admin', {
      eventName,
      startDate: '20122026',
      endDate: '25122026',
      timingsStart: '0900AM',
      timingsEnd: '0500PM',
    });

    try {
      // DEF-015: an Upcoming event never appears in the shop listing — confirmed not a timing
      // delay (checked immediately and after several reloads). It's still fully reachable and
      // bookable via its own direct URL, which is how this test proceeds.
      await shopPage.goto();
      await shopPage.expectEventNotListed(eventName);

      await publicEventDetailPage.gotoId(id);
      await publicEventDetailPage.expectLoaded(eventName);
      expect(await publicEventDetailPage.sectionValue('Dates')).toBe('20 Dec 2026 – 25 Dec 2026');
      expect(await publicEventDetailPage.sectionValue('Timings')).toBe('9:00 am – 5:00 pm, daily');
      expect(await publicEventDetailPage.sectionValue('Venue')).toBe('QA Test Hall, Chennai');

      await publicEventDetailPage.startBooking();
      await page.waitForURL(/\/date$/);
      const allDays = await bookingWizardPage.readCalendarDays();
      const eventDays = daysInRange(allDays, 20, 25);
      expect(eventDays).toHaveLength(6);
      expect(eventDays.every((d) => d.open)).toBe(true); // every day is in the future -> all open

      const selectedDate = await bookingWizardPage.selectFirstOpenDate();
      await bookingWizardPage.continueButton.click();
      await page.waitForURL(/\/tickets$/);

      await bookingWizardPage.addTicket('Adult', 1);
      await bookingWizardPage.continueButton.click();
      await page.waitForURL(/\/review$/);

      await bookingWizardPage.fillContactDetails({
        mobile: '9876543210',
        fullName: 'QA Automation Guest',
        email: 'qa-automation-guest@example.com',
      });
      await bookingWizardPage.selectGateway('iob');
      await bookingWizardPage.acceptConsent();
      await bookingWizardPage.expectReadyToPay(expectedAdultTotal(selectedDate, 1));
    } finally {
      await cleanup();
    }
  });

  test('Sub Admin: fully future dates are all open for booking', async ({
    browser,
    page,
    shopPage,
    publicEventDetailPage,
    bookingWizardPage,
  }) => {
    const eventName = `${env.TEST_DATA_PREFIX} Public Upcoming SubAdmin ${Date.now()}`;
    const { id, cleanup } = await createUpcomingEventAs(browser, 'sub-admin', {
      eventName,
      startDate: '20122026',
      endDate: '25122026',
      timingsStart: '1100AM',
      timingsEnd: '0700PM',
    });

    try {
      // DEF-015 (see file header): Upcoming events are never listed on the shop — go straight to
      // its direct URL, which works regardless.
      await shopPage.goto();
      await shopPage.expectEventNotListed(eventName);

      await publicEventDetailPage.gotoId(id);
      await publicEventDetailPage.expectLoaded(eventName);
      expect(await publicEventDetailPage.sectionValue('Dates')).toBe('20 Dec 2026 – 25 Dec 2026');
      expect(await publicEventDetailPage.sectionValue('Timings')).toBe('11:00 am – 7:00 pm, daily');
      expect(await publicEventDetailPage.sectionValue('Venue')).toBe('QA Test Hall, Chennai');

      await publicEventDetailPage.startBooking();
      await page.waitForURL(/\/date$/);
      const allDays = await bookingWizardPage.readCalendarDays();
      const eventDays = daysInRange(allDays, 20, 25);
      expect(eventDays).toHaveLength(6);
      expect(eventDays.every((d) => d.open)).toBe(true);

      const selectedDate = await bookingWizardPage.selectFirstOpenDate();
      await bookingWizardPage.continueButton.click();
      await page.waitForURL(/\/tickets$/);

      await bookingWizardPage.addTicket('Adult', 1);
      await bookingWizardPage.continueButton.click();
      await page.waitForURL(/\/review$/);

      await bookingWizardPage.fillContactDetails({
        mobile: '9876543213',
        fullName: 'QA Automation Guest Four',
      });
      await bookingWizardPage.selectGateway('sbi');
      await bookingWizardPage.acceptConsent();
      await bookingWizardPage.expectReadyToPay(expectedAdultTotal(selectedDate, 1));
    } finally {
      await cleanup();
    }
  });
});
