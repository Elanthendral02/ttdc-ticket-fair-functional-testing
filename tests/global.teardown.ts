import { test as teardown } from '@playwright/test';

/**
 * Deletes leftover `TEST_DATA_PREFIX`-tagged data (events, bookings, etc.) created by
 * API-seeded tests. No UI specs seed data yet, so this is currently a no-op placeholder.
 */
teardown('clean up QA-AUTO test data', async () => {
  // Wired up once src/api seeding helpers exist.
});
