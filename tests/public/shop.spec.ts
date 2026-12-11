import { test, expect } from '../../src/fixtures';

/**
 * Public shop at `/shop` — no login required. Covers the listing itself using whatever events
 * are already live (seed data), independent of any event this project's own tests create.
 */
test.describe('Public shop @public @smoke', () => {
  test.beforeEach(async ({ shopPage }) => {
    await shopPage.goto();
  });

  test('loads with the events listing and search box', async ({ shopPage }) => {
    await shopPage.expectLoaded();
    await expect(shopPage.searchInput).toBeVisible();
  });
});
