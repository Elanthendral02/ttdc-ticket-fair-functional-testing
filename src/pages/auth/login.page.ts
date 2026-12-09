import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';

/**
 * Shared login screen (`/login`) for every admin-portal role (Super Admin, Sub Admin).
 * Counter/Gate apps have their own login flows added once those URLs are confirmed.
 */
export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly togglePasswordVisibilityButton: Locator;
  readonly keepSignedInCheckbox: Locator;
  readonly forgotPasswordLink: Locator;
  readonly signInButton: Locator;
  readonly darkModeToggle: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByLabel('Username');
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.togglePasswordVisibilityButton = page.getByRole('button', {
      name: 'toggle password visibility',
    });
    this.keepSignedInCheckbox = page.getByRole('checkbox', { name: 'Keep me signed in' });
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot password?' });
    this.signInButton = page.getByRole('button', { name: 'Sign In' });
    this.darkModeToggle = page.getByRole('button', { name: /switch to (dark|light) mode/i });
  }

  override async goto(): Promise<void> {
    await super.goto('/login');
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }

  async expectLoginSuccess(dashboardUrlPattern: RegExp): Promise<void> {
    await this.waitForUrl(dashboardUrlPattern);
  }

  async expectInvalidCredentialsError(): Promise<void> {
    await expect(this.page.getByText('Invalid username or password')).toBeVisible();
  }

  async expectUsernameRequiredError(): Promise<void> {
    await expect(this.page.getByText('Username is required')).toBeVisible();
  }

  async expectPasswordRequiredError(): Promise<void> {
    await expect(this.page.getByText('Password is required')).toBeVisible();
  }

  async switchLanguage(language: 'English' | 'தமிழ்'): Promise<void> {
    await this.page.getByRole('button', { name: language, exact: true }).click();
  }
}
