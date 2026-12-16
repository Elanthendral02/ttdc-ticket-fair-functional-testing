import type { Browser, Page } from '@playwright/test';
import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';
import { LoginPage } from '../../src/pages/auth/login.page';
import { CounterIssuePage } from '../../src/pages/counter/issue.page';
import { CreateEventPage, EventDetailPage } from '../../src/pages/admin/events.page';

function uniqueLetters(): string {
  return Math.random()
    .toString(36)
    .replace(/[^a-z]/g, '')
    .padEnd(8, 'x')
    .slice(0, 8);
}

/** DDMMYYYY, N days from today. */
function futureDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}${mm}${d.getFullYear()}`;
}

test.describe('Reports @super-admin @smoke', () => {
  test.beforeEach(async ({ reportsPage }) => {
    await reportsPage.goto();
  });

  test('loads on the Transactions tab by default', async ({ reportsPage }) => {
    await reportsPage.expectLoaded();
    await reportsPage.sidebar.expectActiveSection('Reports');
    await expect(reportsPage.transactionsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('Transactions');
    await expect(reportsPage.searchInput).toBeVisible();
  });

  test('switches to Counter Reports @regression', async ({ reportsPage }) => {
    await reportsPage.counterReportsTab.click();
    await expect(reportsPage.counterReportsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('Counter Reports');
  });

  test('switches to Employee Reports @regression', async ({ reportsPage }) => {
    await reportsPage.employeeReportsTab.click();
    await expect(reportsPage.employeeReportsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('Employee Reports');
  });

  test('switches to GST Reports @regression', async ({ reportsPage }) => {
    await reportsPage.gstReportsTab.click();
    await expect(reportsPage.gstReportsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('GST Reports');
  });

  test('switches to Shift Reports @regression', async ({ reportsPage }) => {
    await reportsPage.shiftReportsTab.click();
    await expect(reportsPage.shiftReportsTab).toHaveAttribute('aria-selected', 'true');
    await reportsPage.expectTabHeading('Shift Reports');
  });

  test('exposes the shared date range and event filters on every tab @regression', async ({
    reportsPage,
  }) => {
    for (const tab of [
      reportsPage.counterReportsTab,
      reportsPage.employeeReportsTab,
      reportsPage.gstReportsTab,
      reportsPage.shiftReportsTab,
    ]) {
      await tab.click();
      await expect(reportsPage.dateRangeButton).toBeVisible();
      await expect(reportsPage.eventFilter).toBeVisible();
      await expect(reportsPage.resetButton).toBeVisible();
      await expect(reportsPage.applyFiltersButton).toBeVisible();
    }
  });

  test('Transactions-only filters (Sales, Gateway, Status) are visible @regression', async ({
    reportsPage,
  }) => {
    // Confirmed live: these three are specific to the Transactions tab, not shared with the
    // other four like Date range/Event are (see the test above).
    await expect(reportsPage.salesFilter).toBeVisible();
    await expect(reportsPage.gatewayFilter).toBeVisible();
    await expect(reportsPage.statusFilter).toBeVisible();
  });
});

/**
 * Functional coverage for the Transactions tab's search box and Event filter — the smoke tests
 * above only confirm these controls are visible, not that they actually narrow anything. Each
 * test creates its OWN minimal event + sale (today, so it falls inside the Date range filter's
 * own default of "today" with no calendar interaction needed) and cleans up its counter employee
 * in a try/finally, so one test's failure can't orphan a live employee or block the other from
 * running.
 */
test.describe('Reports — functional search and filters @super-admin @regression @write', () => {
  async function publishOneTicketEvent(
    tag: string,
    label: string,
    fixtures: { createEventPage: CreateEventPage; eventDetailPage: EventDetailPage; page: Page },
  ): Promise<{ eventName: string; counterUsername: string; password: string }> {
    const { createEventPage, eventDetailPage, page } = fixtures;
    const eventName = `${env.TEST_DATA_PREFIX} Reports Filter Check ${label} ${tag}`;
    const counterUsername = `qaautorptflt${label.toLowerCase()}${tag}`;
    const gateUsername = `qaautorptgt${label.toLowerCase()}${tag}`;
    const password = 'QaAuto@12345';

    await createEventPage.goto();
    await createEventPage.fillEventDetails({
      nameEnglish: eventName,
      nameTamil: `${eventName} TA`,
      venueEnglish: 'QA Demo Hall',
      venueTamil: 'QA Demo Hall TA',
      cityEnglish: 'Chennai',
      cityTamil: 'Chennai TA',
      startDate: futureDate(0),
      endDate: futureDate(9),
      timingsStart: '1000AM',
      timingsEnd: '1159PM',
    });
    await createEventPage.goToNextStep();
    await createEventPage.addCounterEmployee({
      firstName: 'QA',
      lastName: `RptFlt${label}${tag}`,
      username: counterUsername,
      password,
      mobileNumber: `9${Date.now().toString().slice(-9)}`,
    });
    await createEventPage.addGateEmployee({
      firstName: 'QA',
      lastName: `RptGate${label}${tag}`,
      username: gateUsername,
      password,
      mobileNumber: `8${Date.now().toString().slice(-9)}`,
    });
    await createEventPage.goToNextStep();
    await createEventPage.addTicketCategory({
      nameEnglish: 'Adult',
      nameTamil: 'Periyavar',
      weekdayPrice: '100',
      weekendPrice: '100',
    });
    await createEventPage.publish();
    await expect(page).toHaveURL(/\/sa\/events\/[0-9a-f-]+$/);
    await eventDetailPage.expectCreatedToast(eventName, { ticketCategories: 1, staff: 2 });

    return { eventName, counterUsername, password };
  }

  async function sellOneAdultTicket(
    browser: Browser,
    counterUsername: string,
    password: string,
  ): Promise<string> {
    const counterContext = await browser.newContext({ baseURL: env.ADMIN_URL });
    const counterPage = await counterContext.newPage();
    const counterLogin = new LoginPage(counterPage);
    const counterIssue = new CounterIssuePage(counterPage);
    await counterLogin.goto();
    await counterLogin.login(counterUsername, password);
    await counterIssue.expectLoaded();
    await counterIssue.startShiftIfPrompted('0');
    await counterIssue.addTickets('Adult', 1);
    await counterIssue.selectPaymentMode('Cash');
    await counterIssue.confirmAndPrint();
    await expect(counterIssue.issuedToast).toBeVisible();
    const ticketNumber = await counterIssue.lastTicketNumber();
    expect(ticketNumber).toMatch(/^TTF-/);
    await counterContext.close();
    return ticketNumber;
  }

  test('search narrows Transactions to the one matching ticket', async ({
    page,
    browser,
    createEventPage,
    eventDetailPage,
    reportsPage,
    employeesPage,
  }) => {
    test.setTimeout(90_000);
    const tag = uniqueLetters();
    const { counterUsername, password } = await publishOneTicketEvent('Search', tag, {
      createEventPage,
      eventDetailPage,
      page,
    });

    try {
      const ticketNumber = await sellOneAdultTicket(browser, counterUsername, password);

      // Originally misread as a defect (DEF-019, retracted 2026-12-16): the Transactions table's
      // own "Page total" footer is rendered as a `tbody tr` too, so a search that correctly
      // narrows to 1 real match still left what looked like "2 unfiltered rows" to a locator that
      // didn't know to exclude it — see ReportsPage.tableRows(). With that excluded, search works
      // correctly: typing a real ticket number narrows the table to exactly that one sale.
      await reportsPage.goto();
      await reportsPage.searchInput.fill(ticketNumber);
      await expect(page.getByText(ticketNumber)).toBeVisible();
      await expect(reportsPage.tableRows()).toHaveCount(1);
    } finally {
      await employeesPage.goto();
      await employeesPage.searchInput.fill(counterUsername);
      await employeesPage.deactivateEmployee(counterUsername);
    }
  });

  test('Event filter narrows Transactions to exactly one freshly-created sale, and Reset clears it', async ({
    page,
    browser,
    createEventPage,
    eventDetailPage,
    reportsPage,
    employeesPage,
  }) => {
    test.setTimeout(90_000);
    const tag = uniqueLetters();
    const { eventName, counterUsername, password } = await publishOneTicketEvent('Event', tag, {
      createEventPage,
      eventDetailPage,
      page,
    });

    try {
      const ticketNumber = await sellOneAdultTicket(browser, counterUsername, password);

      // The Event filter is a separate combobox (its own typeahead) + Apply Filters, confirmed
      // live to re-query the server — so unlike the free-text search box (DEF-019 above), this
      // one does correctly narrow both the table and the summary tiles.
      await reportsPage.goto();
      await reportsPage.selectEvent(eventName);
      await reportsPage.applyFiltersButton.click();
      await expect(page.getByText(ticketNumber)).toBeVisible();
      await expect(page.getByText('₹100.00').first()).toBeVisible();
      // The tile's label and value run together with no separator (e.g. "Total Tickets Sold1
      // Offline: 0"), confirmed live — so a plain \b1\b never matches (both neighbors of the
      // digit are word characters). Assert "1 not followed by another digit" instead.
      await expect(reportsPage.totalTicketsSoldTile()).toContainText(/Sold1(?!\d)/);

      await reportsPage.resetButton.click();
      await expect(reportsPage.eventFilter).toHaveText('All Events');
      await expect(reportsPage.searchInput).toHaveValue('');
    } finally {
      await employeesPage.goto();
      await employeesPage.searchInput.fill(counterUsername);
      await employeesPage.deactivateEmployee(counterUsername);
    }
  });
});
