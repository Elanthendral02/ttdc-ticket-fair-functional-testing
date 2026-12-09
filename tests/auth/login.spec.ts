import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';

/**
 * Covers the shared `/login` screen used by the Super Admin / Sub Admin portal.
 * Runs unauthenticated (no `storageState`), so it doesn't depend on the `setup` project.
 */
test.describe('Admin portal login @auth @smoke', () => {
  test.use({ storageState: undefined });

  test('logs in with valid Super Admin credentials', async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.login(env.SUPER_ADMIN_USERNAME, env.SUPER_ADMIN_PASSWORD);
    await loginPage.expectLoginSuccess(/\/sa\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Super Admin Dashboard' })).toBeVisible();
  });

  test('rejects an invalid password @regression', async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.login(env.SUPER_ADMIN_USERNAME, 'wrong-password');
    await loginPage.expectInvalidCredentialsError();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('rejects an unknown username @regression', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login('no-such-user', 'whatever123');
    await loginPage.expectInvalidCredentialsError();
  });

  test('requires both username and password @regression', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.signInButton.click();
    await loginPage.expectUsernameRequiredError();
    await loginPage.expectPasswordRequiredError();
  });

  test('toggles password visibility @regression', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.passwordInput.fill('sample-password-123');
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');

    await loginPage.togglePasswordVisibilityButton.click();
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'text');
  });

  test('"Keep me signed in" is checked by default @regression', async ({ loginPage }) => {
    await loginPage.goto();
    await expect(loginPage.keepSignedInCheckbox).toBeChecked();
  });

  test('forgot password link navigates to the reset screen @regression', async ({
    page,
    loginPage,
  }) => {
    test.fixme(
      true,
      'Bug: the "Forgot password?" link (href=/forgot-password) does not navigate — clicking it ' +
        'stays on /login and triggers the empty-field validation instead. Re-enable once fixed.',
    );
    await loginPage.goto();
    await loginPage.forgotPasswordLink.click();
    await expect(page).toHaveURL(/\/forgot-password$/);
  });

  test('switches the UI language to Tamil @regression', async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.switchLanguage('தமிழ்');
    await expect(page.getByRole('button', { name: 'தமிழ்', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
