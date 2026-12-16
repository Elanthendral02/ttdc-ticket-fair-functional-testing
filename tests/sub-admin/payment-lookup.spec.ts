import { test, expect } from '../../src/fixtures';

/** Sub Admin's `/sub/payment-lookup` — read-only search/filter tool, no Super Admin counterpart
 * built yet. Confirmed live: no create/edit action anywhere on this page. As of 14 Dec 2026 its
 * sidebar link is hidden (see SubAdminDashboardPage's sidebar test) and its old quick
 * status-shortcut buttons are gone — the page itself is still directly reachable, just unlinked. */
test.describe('Sub Admin payment lookup @sub-admin @smoke', () => {
  test.beforeEach(async ({ paymentLookupPage }) => {
    await paymentLookupPage.goto();
  });

  test('loads with the search box visible', async ({ paymentLookupPage }) => {
    await paymentLookupPage.expectLoaded();
    await expect(paymentLookupPage.searchInput).toBeVisible();
  });

  test('exposes channel, status and event filters @regression', async ({ paymentLookupPage }) => {
    await expect(paymentLookupPage.channelFilter).toBeVisible();
    await expect(paymentLookupPage.statusFilter).toBeVisible();
    await expect(paymentLookupPage.eventFilter).toBeVisible();
    await expect(paymentLookupPage.sortSelect).toBeVisible();
  });

  test('searching for a non-existent reference shows no results @regression', async ({
    page,
    paymentLookupPage,
  }) => {
    await paymentLookupPage.searchFor('zzz-no-such-payment-zzz');
    // Confirmed live 2026-12-16: copy changed from a generic "No payments yet." to this more
    // specific message once a search/filter is actually active.
    await expect(page.getByText('No payment matches this search and these filters.')).toBeVisible();
  });
});
