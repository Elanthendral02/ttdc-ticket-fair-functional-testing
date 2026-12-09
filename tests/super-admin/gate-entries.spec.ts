import { test, expect } from '../../src/fixtures';

test.describe('Gate Entries @super-admin @smoke', () => {
  test.beforeEach(async ({ gateEntriesPage }) => {
    await gateEntriesPage.goto();
  });

  test('loads with quick date-range shortcuts and summary tiles', async ({ gateEntriesPage }) => {
    await gateEntriesPage.expectLoaded();
    await gateEntriesPage.sidebar.expectActiveSection('Gate Entries');
    await expect(gateEntriesPage.todayButton).toBeVisible();
    await expect(gateEntriesPage.yesterdayButton).toBeVisible();
    await expect(gateEntriesPage.thisWeekButton).toBeVisible();
    await expect(gateEntriesPage.fromDateGroup).toBeVisible();
    await expect(gateEntriesPage.toDateGroup).toBeVisible();
  });

  test('exposes the By day, By gate employee and Scans sections @regression', async ({
    gateEntriesPage,
  }) => {
    await expect(gateEntriesPage.byDayHeading).toBeVisible();
    await expect(gateEntriesPage.byGateEmployeeHeading).toBeVisible();
    await expect(gateEntriesPage.scansHeading).toBeVisible();
  });

  test('switches to the Yesterday quick range @regression', async ({ gateEntriesPage }) => {
    const todayDate = await gateEntriesPage.fromDateGroup.innerText();
    await gateEntriesPage.yesterdayButton.click();
    await expect(gateEntriesPage.fromDateGroup).not.toHaveText(todayDate);
  });

  test('switches to the This Week quick range @regression', async ({ gateEntriesPage }) => {
    const todayDate = await gateEntriesPage.fromDateGroup.innerText();
    await gateEntriesPage.thisWeekButton.click();
    await expect(gateEntriesPage.fromDateGroup).not.toHaveText(todayDate);
  });

  test('exposes the event filter @regression', async ({ gateEntriesPage }) => {
    await expect(gateEntriesPage.eventFilter).toBeVisible();
  });
});
