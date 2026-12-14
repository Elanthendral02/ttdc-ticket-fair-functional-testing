import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';
import { roleConfigs } from '../../src/config/roles';

/**
 * UI-level RBAC — Sub Admin Access grid enforcement @rbac
 *
 * A Sub Admin's Access grid (per screen: View/Add/Edit — Delete has no checkbox anywhere, see
 * SubAdminsPage) is supposed to gate both what the sidebar shows AND what the page itself allows
 * — this confirms the grid holds at both layers, not just the sidebar, by creating a Sub Admin
 * with Events access deliberately left unchecked and probing as that account.
 *
 * Known app quirk this test works around: the Sub Admin creation dialog's Name/Username fields
 * silently strip every digit, hyphen and the characters `< > = " _` — confirmed live this holds
 * even for `fillAccountDetails`'s one-shot `fill()` calls below, not just real keystrokes (see
 * docs/Manual-Test-Data.md) — so unique suffixes here are letters-only, and "QA-AUTO" becomes
 * "QAAUTO" once saved; every assertion below accounts for that rather than asserting the
 * as-typed value.
 *
 * Freshly-created accounts are also forced through a one-time `/change-password` step before
 * reaching their dashboard — handled below as part of the login flow, not treated as a failure.
 */
test.use({ baseURL: env.ADMIN_URL });

const TEMP_PASSWORD = 'QaAuto@12345';
const NEW_PASSWORD = 'QaAuto@54321';

function uniqueLetters(): string {
  return Math.random()
    .toString(36)
    .replace(/[^a-z]/g, '')
    .padEnd(8, 'x')
    .slice(0, 8);
}

test.describe('Sub Admin without Events access @rbac @regression @write', () => {
  test.use({ storageState: roleConfigs['super-admin'].storageStatePath ?? undefined });

  test('cannot see Events in the sidebar or reach /sub/events directly', async ({
    subAdminsPage,
    browser,
  }) => {
    const suffix = uniqueLetters();
    // As typed; the app strips the hyphen before this is ever saved or shown.
    const typedName = `${env.TEST_DATA_PREFIX} RBAC NoEvents ${suffix}`;
    const savedName = typedName.replace('QA-AUTO', 'QAAUTO');
    const username = `qarbacnoevents${suffix}`;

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
    // Deliberately leave every Events permission off — this is the one thing under test.
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectCreatedToast();

    // Log in as the restricted account itself, in its own context — a separate session from the
    // Super Admin one used to create it, same disposable-login pattern as the dashboard logout
    // test (never reuse a shared storageState for a one-off account like this).
    const restrictedContext = await browser.newContext({ baseURL: env.ADMIN_URL });
    const restrictedPage = await restrictedContext.newPage();
    await restrictedPage.goto('/login');
    await restrictedPage.getByLabel('Username').fill(username);
    await restrictedPage.getByLabel('Password', { exact: true }).fill(TEMP_PASSWORD);
    await restrictedPage.getByRole('button', { name: 'Sign In' }).click();

    // Every freshly-created account is forced through a one-time password change first. Two
    // things confirmed live make this step flaky to drive mechanically: the client-side route to
    // /change-password can land a moment after the login response settles (not exactly on it),
    // and the SPA's own post-submit redirect can bounce back to the same step right after a
    // genuinely successful change (the change-password response itself already confirms
    // must_change_password:false server-side, yet the heading reappears). This waits for
    // whichever of the two states actually shows up (never a fixed sleep), submits the form only
    // once (a second submission would send the now-stale old password as "current" and fail),
    // and then navigates to /sub/dashboard explicitly rather than trusting the app's own
    // redirect, which sidesteps whatever stale state that redirect was reading from.
    const changePasswordHeading = restrictedPage.getByRole('heading', {
      name: 'Set your password',
    });
    const dashboardLink = restrictedPage.getByRole('link', { name: 'Dashboard' });

    async function awaitEitherState(): Promise<void> {
      await Promise.race([
        changePasswordHeading.waitFor({ state: 'visible' }),
        dashboardLink.waitFor({ state: 'visible' }),
      ]);
    }

    await awaitEitherState();
    if (await changePasswordHeading.isVisible()) {
      await restrictedPage.getByLabel('Current password').fill(TEMP_PASSWORD);
      await restrictedPage.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
      await restrictedPage.getByLabel('Confirm new password').fill(NEW_PASSWORD);
      const changePasswordResponse = restrictedPage.waitForResponse(
        (res) => res.request().method() === 'POST' && res.url().includes('/auth/change-password'),
      );
      await restrictedPage.getByRole('button', { name: 'Save and continue' }).click();
      await changePasswordResponse;

      // Confirmed live: the SPA's own post-submit redirect can bounce back to this same step even
      // though the response just confirmed must_change_password is now false server-side — a
      // fresh, explicit navigation (not the client-side route the app takes on its own) sidesteps
      // whatever stale state that redirect is reading from.
      await restrictedPage.goto('/sub/dashboard');
    }
    await expect(restrictedPage).toHaveURL(/\/sub\/dashboard$/, { timeout: 15000 });

    // 1. Sidebar: Events must not appear for an account with no Events access at all.
    await expect(restrictedPage.getByRole('link', { name: 'Events' })).toBeHidden();
    // Dashboard access WAS granted — confirms the restriction is specific to Events, not a
    // broken login/account rather than a real permission gate.
    await expect(restrictedPage.getByRole('link', { name: 'Dashboard' })).toBeVisible();

    // 2. Direct navigation: typing the URL must not reach the real page either — confirmed live,
    // the app redirects back to /sub/dashboard rather than rendering Events data or an error page.
    await restrictedPage.goto('/sub/events');
    await expect(restrictedPage).toHaveURL(/\/sub\/dashboard$/);

    await restrictedContext.close();

    // Sub Admins have no delete action (see SubAdminsPage) — deactivate is the only cleanup.
    // SubAdminsPage.deactivateSubAdmin() verifies and retries internally, since the toggle click
    // can otherwise silently fail to persist and leave an active stray account behind.
    await subAdminsPage.goto();
    await subAdminsPage.deactivateSubAdmin(savedName);
  });
});
