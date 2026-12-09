import type { Locator, Page } from '@playwright/test';

/** Common behaviour shared by every page object, regardless of role/app. */
export class BasePage {
  constructor(protected readonly page: Page) {}

  async goto(path = '/'): Promise<void> {
    await this.page.goto(path);
  }

  async title(): Promise<string> {
    return this.page.title();
  }

  /** Any MUI alert/snackbar currently visible (success or error toast). */
  alert(): Locator {
    return this.page.getByRole('alert');
  }

  async waitForUrl(pattern: string | RegExp): Promise<void> {
    await this.page.waitForURL(pattern);
  }
}
