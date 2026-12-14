import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';

/**
 * Audit Log at `/sa/audit-log` — Super Admin exclusive (no Access-grid screen exists for it; see
 * AuditLogPage and tests/rbac/cross-role-navigation.spec.ts for the Sub Admin boundary check).
 * Read-only: no write action exists on this page itself, so every check here is safe to run
 * against the live, shared dataset.
 */
test.describe('Audit Log @super-admin @smoke', () => {
  test.beforeEach(async ({ auditLogPage }) => {
    await auditLogPage.goto();
  });

  test('loads with its filters, export actions, and a populated table', async ({
    auditLogPage,
  }) => {
    await auditLogPage.expectLoaded();
    await auditLogPage.sidebar.expectActiveSection('Audit Log');
    await expect(auditLogPage.subtitle).toBeVisible();
    await expect(auditLogPage.searchInput).toBeVisible();
    await expect(auditLogPage.userFilter).toBeVisible();
    await expect(auditLogPage.actionFilter).toBeVisible();
    await expect(auditLogPage.eventFilter).toBeVisible();
    await expect(auditLogPage.dateFilter).toBeVisible();
    await expect(auditLogPage.exportCsvButton).toBeVisible();
    await expect(auditLogPage.exportExcelButton).toBeVisible();
    await expect(auditLogPage.actionChip('All')).toHaveAttribute('aria-pressed', 'true');
    // This dev environment already has thousands of real entries (confirmed live) — a loose lower
    // bound here just confirms the table is actually populated, not empty/broken.
    await auditLogPage.expectEntryCount(1);
  });

  test('the "Login" filter chip narrows both the table and the Action dropdown @regression', async ({
    auditLogPage,
  }) => {
    await auditLogPage.actionChip('Login').click();
    await expect(auditLogPage.actionChip('Login')).toHaveAttribute('aria-pressed', 'true');
    await expect(auditLogPage.actionFilter).toHaveText('Login');

    const rows = auditLogPage.openEntryRows();
    await expect(rows.first()).toBeVisible();
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await expect(rows.nth(i)).toContainText('Login');
    }
  });

  test('searching narrows the table to matching entries @regression', async ({
    auditLogPage,
    page,
  }) => {
    // Every account's login entry includes "username: <value>" in Details (confirmed live) — a
    // reliable, always-present substring to search for without depending on fixture-specific data.
    // The Sub Admin test account's own username (set per-environment) is always in the log, since
    // global.setup.ts logs it in before every run.
    await auditLogPage.searchInput.fill(env.SUB_ADMIN_USERNAME);
    await page.waitForResponse(
      (res) => res.url().includes('/audit') && res.request().method() === 'GET',
    );
    const rows = auditLogPage.openEntryRows();
    await expect(rows.first()).toBeVisible();
    await expect(rows.first()).toContainText(env.SUB_ADMIN_USERNAME);
  });

  test('opening an entry shows its full detail and the immutability notice @regression', async ({
    auditLogPage,
  }) => {
    await auditLogPage.openEntryRows().first().click();
    await expect(auditLogPage.entryDetailDialog).toBeVisible();
    await expect(auditLogPage.immutabilityNotice).toBeVisible();
    await expect(auditLogPage.copyEntryIdButton).toBeVisible();
    await auditLogPage.closeEntryDetail();
  });
});
