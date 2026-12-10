import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Employees list (Counter / Gate tabs) + create dialogs at `/sa/employees`. */
export class EmployeesPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly counterEmployeesTab: Locator;
  readonly gateEmployeesTab: Locator;
  readonly createCounterEmployeeButton: Locator;
  readonly createGateEmployeeButton: Locator;
  readonly table: Locator;

  // Create employee dialog (shared shape for Counter and Gate)
  readonly nameInput: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly mobileInput: Locator;
  readonly emailInput: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Employees' });
    this.counterEmployeesTab = page.getByRole('tab', { name: 'Counter Employees' });
    this.gateEmployeesTab = page.getByRole('tab', { name: 'Gate Employees' });
    this.createCounterEmployeeButton = page.getByRole('button', {
      name: 'Create Counter Employee',
    });
    this.createGateEmployeeButton = page.getByRole('button', { name: 'Create Gate Employee' });
    this.table = page.getByRole('table');

    this.nameInput = page.getByLabel('Name', { exact: true });
    this.usernameInput = page.getByLabel('Username');
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.mobileInput = page.getByLabel('Mobile');
    this.emailInput = page.getByLabel('Email');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/employees');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sa\/employees$/);
  }

  /**
   * Known bug: the empty-name validation message on this dialog reads "Sub admin's name is
   * required" — copy-pasted from the Sub Admin create form instead of an employee-specific
   * message. Asserting the literal (wrong) text here so the test still tracks real behaviour.
   */
  async expectRequiredFieldErrors(): Promise<void> {
    await expect(this.page.getByText("Sub admin's name is required")).toBeVisible();
    await expect(this.page.getByText('Username is required')).toBeVisible();
  }

  /**
   * Employees have no delete action (Actions column only has Edit / Reset Password) — turning
   * off the "Active" switch is the only cleanup available for an employee created by a test
   * (e.g. via the Create Event wizard's Employees step). Call on whichever tab the employee is
   * actually on.
   *
   * The list is paginated (10/page) and sorted in a way that does NOT put a just-created
   * employee reliably on page 1 (confirmed live — a brand-new employee can land several pages
   * in), so this walks pages forward until the row is found or there's no next page.
   */
  async deactivateEmployee(username: string): Promise<void> {
    const nextPageButton = this.page.getByRole('button', { name: 'Go to next page' });
    const firstRow = this.table.locator('tbody tr').first();
    for (;;) {
      const row = this.page.locator('tr').filter({ hasText: username });
      if (await row.count()) {
        await row.getByRole('switch').click();
        return;
      }
      if (await nextPageButton.isDisabled()) {
        throw new Error(`deactivateEmployee: "${username}" not found on any page of the list.`);
      }
      const previousFirstRowText = await firstRow.innerText();
      await nextPageButton.click();
      // Pagination re-fetches client-side with no loading indicator to wait on; waiting for the
      // first row's own text to change is a concrete signal instead of `networkidle` or a fixed
      // timeout, both disallowed project-wide.
      await expect(firstRow).not.toHaveText(previousFirstRowText);
    }
  }
}
