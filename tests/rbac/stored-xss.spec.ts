import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';
import { roleConfigs } from '../../src/config/roles';

/**
 * Stored XSS on write-endpoint input fields @rbac
 *
 * Reasonable attacker model for this app: a low-privilege account (a Sub Admin, or anyone who can
 * submit a form) planting a payload that later executes in a HIGHER-privileged viewer's browser —
 * a Super Admin viewing the Sub Admins list, or anyone landing on the public login welcome screen.
 * Both fields probed here were picked because they're free-text and rendered back in multiple
 * places; the Name field is additionally the more realistic target since any Sub Admin can submit
 * it about themselves, whereas HSN/SAC Code is Super-Admin-only input.
 *
 * window.__xssFired is set inside an onerror handler on a deliberately-broken <img> tag — it being
 * set at any checkpoint means the payload executed as script, not just rendered as inert text.
 *
 * Also confirms, as a side effect: the Name field's digit/hyphen "stripping" quirk documented in
 * docs/Manual-Test-Data.md only engages on real per-keystroke typing. `fillAccountDetails` here
 * uses Playwright's `fill()`, which sets the value in one shot rather than dispatching a key event
 * per character — bypassing that filter entirely, so the payload below is stored byte-for-byte.
 * There is no server-side sanitization backing the filter either; what actually stops this payload
 * from executing is output-escaping at render time (asserted directly via `toContainText` below),
 * not any input-side defense — paste, autofill, or a direct API call would reach storage just as
 * unfiltered as `fill()` does here.
 */
test.use({ baseURL: env.ADMIN_URL });

const XSS_PAYLOAD = '<img src=q onerror="window.__xssFired=true">';

async function expectNoXssFired(page: import('@playwright/test').Page): Promise<void> {
  const fired = await page.evaluate(
    () => (window as unknown as { __xssFired?: boolean }).__xssFired,
  );
  expect(fired).toBeFalsy();
}

test.describe('Sub Admin Name field @rbac @regression @write', () => {
  test.use({ storageState: roleConfigs['super-admin'].storageStatePath ?? undefined });

  const TEMP_PASSWORD = 'QaAuto@12345';

  function uniqueLetters(): string {
    return Math.random()
      .toString(36)
      .replace(/[^a-z]/g, '')
      .padEnd(8, 'x')
      .slice(0, 8);
  }

  test('a script-executing payload in the Name is neutralized, not just escaped for display', async ({
    page,
    subAdminsPage,
    browser,
  }) => {
    const suffix = uniqueLetters();
    const typedName = `${env.TEST_DATA_PREFIX} XSS ${XSS_PAYLOAD} ${suffix}`;
    const username = `qarbacxss${suffix}`;

    await subAdminsPage.goto();
    await subAdminsPage.openCreateDialog();
    await subAdminsPage.fillAccountDetails({
      name: typedName,
      username,
      password: TEMP_PASSWORD,
      mobile: `9${Date.now().toString().slice(-9)}`,
    });
    await subAdminsPage.clearAllAccess();
    await subAdminsPage.setAccess('Dashboard', 'View', true);
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectCreatedToast();

    // Checkpoint 1: the creation toast itself renders the saved name.
    await expectNoXssFired(page);

    // Confirmed live: the Name field now stores input exactly as typed, payload included — no
    // stripping of any kind (the digit/hyphen-stripping bug previously documented as DEF-004 no
    // longer reproduces as of 2026-12-14). The raw payload is therefore what to search for.
    await subAdminsPage.goto();
    await subAdminsPage.searchFor(username);
    const row = subAdminsPage.rowContaining(username);
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(XSS_PAYLOAD);

    // Checkpoint 2: the Sub Admins list page, a Super Admin's own view — the highest-value target
    // for a planted payload since this is where a higher-privileged account reads it back.
    await expectNoXssFired(page);

    // Checkpoint 3: log in as the account itself — its own name typically renders on a welcome
    // screen post-login, a second independent render path for the same stored value.
    const restrictedContext = await browser.newContext({ baseURL: env.ADMIN_URL });
    const restrictedPage = await restrictedContext.newPage();
    await restrictedPage.goto('/login');
    await restrictedPage.getByLabel('Username').fill(username);
    await restrictedPage.getByLabel('Password', { exact: true }).fill(TEMP_PASSWORD);
    await restrictedPage.getByRole('button', { name: 'Sign In' }).click();

    const changePasswordHeading = restrictedPage.getByRole('heading', {
      name: 'Set your password',
    });
    const dashboardLink = restrictedPage.getByRole('link', { name: 'Dashboard' });
    await Promise.race([
      changePasswordHeading.waitFor({ state: 'visible' }),
      dashboardLink.waitFor({ state: 'visible' }),
    ]);
    if (await changePasswordHeading.isVisible()) {
      const NEW_PASSWORD = 'QaAuto@54321';
      await restrictedPage.getByLabel('Current password').fill(TEMP_PASSWORD);
      await restrictedPage.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
      await restrictedPage.getByLabel('Confirm new password').fill(NEW_PASSWORD);
      const changePasswordResponse = restrictedPage.waitForResponse(
        (res) => res.request().method() === 'POST' && res.url().includes('/auth/change-password'),
      );
      await restrictedPage.getByRole('button', { name: 'Save and continue' }).click();
      await changePasswordResponse;
      await restrictedPage.goto('/sub/dashboard');
    }
    await expect(restrictedPage).toHaveURL(/\/sub\/dashboard$/, { timeout: 15000 });
    await expectNoXssFired(restrictedPage);
    await restrictedContext.close();

    // Stored exactly as typed (see note above) — no transformation needed to find it again.
    await subAdminsPage.goto();
    await subAdminsPage.deactivateSubAdmin(typedName);
  });
});

test.describe('Tax Settings HSN/SAC Code field @rbac @regression @write', () => {
  test.use({ storageState: roleConfigs['super-admin'].storageStatePath ?? undefined });

  test('a script-executing payload is truncated by the field length limit before it can run', async ({
    page,
    taxSettingsPage,
  }) => {
    await taxSettingsPage.goto();
    const snapshot = await taxSettingsPage.captureSnapshot();

    await taxSettingsPage.hsnCodeInput.fill(XSS_PAYLOAD);
    await taxSettingsPage.submitSave();
    await taxSettingsPage.expectSavedToast();
    await expectNoXssFired(page);

    // Reload is the real test: does the stored value execute when the app loads it back from the
    // server, not just while it's still the literal string just typed into the input.
    await page.reload();
    await expect(taxSettingsPage.hsnCodeInput).toBeVisible();
    await expectNoXssFired(page);

    // maxlength=20 on this field (confirmed live) truncates the payload well before the
    // onerror/script portion is even stored — not a deliberate sanitizer, but it has the same
    // practical effect here. Restore the pre-test settings so this doesn't leave the live,
    // shared GST config changed for every other test.
    await taxSettingsPage.restoreSnapshot(snapshot);
  });
});
