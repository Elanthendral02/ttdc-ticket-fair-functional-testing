import { test, expect } from '../../src/fixtures';

/** Sub Admin's `/sub/payment-lookup` — read-only search/filter tool, no Super Admin counterpart
 * built yet. Confirmed live: no create/edit action anywhere on this page. */
test.describe('Sub Admin payment lookup @sub-admin @smoke', () => {
  test.beforeEach(async ({ paymentLookupPage }) => {
    await paymentLookupPage.goto();
  });

  test('loads with search, filters and quick status shortcuts', async ({ paymentLookupPage }) => {
    await paymentLookupPage.expectLoaded();
    await paymentLookupPage.sidebar.expectActiveSection('Payment Lookup');
    await expect(paymentLookupPage.searchInput).toBeVisible();
    await expect(paymentLookupPage.allStatusButton).toBeVisible();
    await expect(paymentLookupPage.needsAttentionButton).toBeVisible();
    await expect(paymentLookupPage.paidButton).toBeVisible();
    await expect(paymentLookupPage.pendingButton).toBeVisible();
    await expect(paymentLookupPage.refundDueButton).toBeVisible();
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
    await expect(page.getByText(/no payments/i)).toBeVisible();
  });
});
