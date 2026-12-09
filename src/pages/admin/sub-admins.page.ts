import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Sub Admins list + Create Sub Admin dialog at `/sa/sub-admins`. */
export class SubAdminsPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly addSubAdminButton: Locator;
  readonly searchInput: Locator;
  readonly statusFilter: Locator;
  readonly table: Locator;

  // Create Sub Admin dialog
  readonly dialogHeading: Locator;
  readonly nameInput: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly mobileInput: Locator;
  readonly emailInput: Locator;
  readonly createSubmitButton: Locator;
  readonly cancelButton: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Sub Admins' });
    this.addSubAdminButton = page.getByRole('button', { name: 'Add Sub Admin' });
    this.searchInput = page.getByPlaceholder('Search by sub admin name...');
    this.statusFilter = page.getByRole('combobox', { name: 'All status' });
    this.table = page.getByRole('table');

    this.dialogHeading = page.getByRole('heading', { name: 'Create Sub Admin' });
    this.nameInput = page.getByLabel('Name', { exact: true });
    this.usernameInput = page.getByLabel('Username');
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.mobileInput = page.getByLabel('Mobile');
    this.emailInput = page.getByLabel('Email');
    this.createSubmitButton = page.getByRole('button', { name: 'Create Sub Admin' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
    this.closeButton = page.getByRole('button', { name: 'Close' });
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/sub-admins');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sa\/sub-admins$/);
  }

  async searchFor(query: string): Promise<void> {
    await this.searchInput.fill(query);
  }

  async openCreateDialog(): Promise<void> {
    await this.addSubAdminButton.click();
    await expect(this.dialogHeading).toBeVisible();
  }

  async expectRequiredFieldErrors(): Promise<void> {
    await expect(this.page.getByText('Name is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Username is required')).toBeVisible();
  }
}
