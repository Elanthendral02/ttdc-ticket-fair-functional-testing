import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';
import { requiredLabel } from '../../utils/locators';

export interface EmployeeInput {
  name: string;
  username: string;
  password: string;
  /** 10 digits, optional — validated for format only when provided. */
  mobile?: string;
  /** Optional — validated for format only when provided. */
  email?: string;
}

/** Employees list (Counter / Gate tabs) + create dialogs at `/sa/employees`. */
export class EmployeesPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminEmployeesPage. */
  protected readonly basePath: string = '/sa';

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

    // requiredLabel() everywhere — confirmed on the Sub Admins page that a QA-AUTO test name
    // containing a field's own label text (e.g. "...Username...") otherwise strict-mode-collides
    // with a non-exact getByLabel, since the list's row switches expose aria-labels built from
    // the employee's name. A plain `exact: true` isn't enough on its own — dev's build renders
    // required fields as "Name *" where QA's renders plain "Name" — so requiredLabel() keeps the
    // exact-match strictness while tolerating that optional asterisk.
    this.nameInput = page.getByLabel(requiredLabel('Name'));
    this.usernameInput = page.getByLabel(requiredLabel('Username'));
    this.passwordInput = page.getByLabel(requiredLabel('Password'));
    this.mobileInput = page.getByLabel(requiredLabel('Mobile'));
    this.emailInput = page.getByLabel(requiredLabel('Email'));
    // QA's build labels the submit button plain "Save"; dev's labels it "Create Counter
    // Employee" / "Create Gate Employee" depending which dialog is open — the SAME text as the
    // list page's own trigger buttons, so this must be scoped to the open dialog: confirmed live
    // that once the dialog closes, the trigger button is visible again and collides with an
    // unscoped match (both "Create Counter Employee" and "Create Gate Employee" live permanently
    // on the list page).
    this.saveButton = page
      .getByRole('dialog')
      .getByRole('button', { name: /^(Save|Create (Counter|Gate) Employee)$/ });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
  }

  override async goto(): Promise<void> {
    await super.goto(`${this.basePath}/employees`);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(new RegExp(`${this.basePath}/employees$`));
  }

  /**
   * DEF-002 (QA only): QA's build shows "Sub admin's name is required" here — copy-pasted from
   * the Sub Admin create form. Confirmed live that dev's build shows the correct employee-specific
   * "Name is required" instead, so this asserts the dev (fixed) text.
   */
  async expectRequiredFieldErrors(): Promise<void> {
    await expect(this.page.getByText('Name is required', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Username is required')).toBeVisible();
    await expect(this.page.getByText(/Password needs at least 8 characters/)).toBeVisible();
  }

  /** Fills Name/Username/Password and, if provided, Mobile/Email — does not submit. */
  async fillCreateForm(input: EmployeeInput): Promise<void> {
    await this.nameInput.fill(input.name);
    await this.usernameInput.fill(input.username);
    await this.passwordInput.fill(input.password);
    if (input.mobile) await this.mobileInput.fill(input.mobile);
    if (input.email) await this.emailInput.fill(input.email);
  }

  async submitCreate(): Promise<void> {
    await this.saveButton.click();
  }

  async expectInvalidMobileError(): Promise<void> {
    await expect(this.page.getByText('Enter a valid 10-digit Indian mobile number')).toBeVisible();
  }

  async expectInvalidEmailError(): Promise<void> {
    await expect(this.page.getByText('Enter a valid email')).toBeVisible();
  }

  async expectDuplicateUsernameError(): Promise<void> {
    await expect(this.page.getByText('Username already exists').first()).toBeVisible();
  }

  async expectDuplicateNameError(name: string): Promise<void> {
    await expect(
      this.page.getByText(`A user named '${name}' already exists. Use a different name.`).first(),
    ).toBeVisible();
  }

  async expectDuplicateMobileError(mobile: string): Promise<void> {
    await expect(
      this.page.getByText(`Mobile number ${mobile} is already used by another user.`).first(),
    ).toBeVisible();
  }

  /** e.g. expectCreatedToast('Counter', 'QA-AUTO Counter Positive 123') */
  async expectCreatedToast(kind: 'Counter' | 'Gate', name: string): Promise<void> {
    await expect(
      this.page.getByRole('alert').filter({ hasText: `${kind} employee ${name} created.` }),
    ).toBeVisible();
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
