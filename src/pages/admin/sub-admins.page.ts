import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';
import { requiredLabel } from '../../utils/locators';

export interface SubAdminInput {
  name: string;
  username: string;
  password: string;
  /** 10 digits, optional — validated for format only when provided. */
  mobile?: string;
  /** Optional — validated for format only when provided. */
  email?: string;
}

/** One row of the Access grid, e.g. "Events", "GST / Tax Settings". */
export type AccessScreen =
  | 'Dashboard'
  | 'Events'
  | 'Counter Employees'
  | 'Gate staff'
  | 'Ticket Categories'
  | 'Transactions Report'
  | 'Counter / Employee Report'
  | 'GST Report'
  | 'Shift Reports'
  | 'GST / Tax Settings';

/** The Access grid only ever exposes a real checkbox for these 3 columns — Delete is always a
 * disabled "–" placeholder for every screen, confirmed live, not a configurable permission. */
export type AccessPermission = 'View' | 'Add' | 'Edit';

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
    // requiredLabel() everywhere — the underlying list's row switches have aria-labels like
    // "<sub admin name> Login OTP" / "<sub admin name> Active/Inactive", and a QA-AUTO test name
    // that happens to contain a field's own label text (e.g. "...Username..." or "...Email...")
    // would otherwise strict-mode-collide with a non-exact getByLabel for that field. A plain
    // `exact: true` isn't enough on its own — dev's build renders required fields as "Name *"
    // where QA's renders plain "Name" — so requiredLabel() keeps the exact-match strictness while
    // tolerating that optional asterisk.
    this.nameInput = page.getByLabel(requiredLabel('Name'));
    this.usernameInput = page.getByLabel(requiredLabel('Username'));
    this.passwordInput = page.getByLabel(requiredLabel('Password'));
    this.mobileInput = page.getByLabel(requiredLabel('Mobile'));
    this.emailInput = page.getByLabel(requiredLabel('Email'));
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
    await expect(this.page.getByText(/Password needs at least 8 characters/)).toBeVisible();
  }

  /** Fills Name/Username/Password and, if provided, Mobile/Email — does not submit. */
  async fillAccountDetails(input: SubAdminInput): Promise<void> {
    await this.nameInput.fill(input.name);
    await this.usernameInput.fill(input.username);
    await this.passwordInput.fill(input.password);
    if (input.mobile) await this.mobileInput.fill(input.mobile);
    if (input.email) await this.emailInput.fill(input.email);
  }

  async submitCreate(): Promise<void> {
    await this.createSubmitButton.click();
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

  /**
   * Creating a sub admin shows 2 stacked toasts at once — a success one naming the account and a
   * separate info one about credentials not being emailed — so this scopes to the specific one
   * containing "Sub Admin created" rather than asserting on `alert()` as a whole (2 matches).
   */
  async expectCreatedToast(): Promise<void> {
    await expect(
      this.page.getByRole('alert').filter({ hasText: 'Sub Admin created' }),
    ).toBeVisible();
  }

  /**
   * The Access grid (Screen x View/Add/Edit/Delete) has no accessible column header linking it
   * to each checkbox, but MUI renders real `<table>` markup, so each `<tr>` exposes an ARIA
   * `row` with the screen name as its accessible name — scoping by row + checkbox index (0 =
   * View, 1 = Add, 2 = Edit) is reliable. Delete has no checkbox on any row (always a disabled
   * "–" placeholder), so it's deliberately not supported here.
   */
  private accessRow(screen: AccessScreen): Locator {
    return this.page.getByRole('dialog').getByRole('row', { name: new RegExp(`^${screen}`) });
  }

  private accessCheckbox(screen: AccessScreen, permission: AccessPermission): Locator {
    const index = { View: 0, Add: 1, Edit: 2 }[permission];
    return this.accessRow(screen).getByRole('checkbox').nth(index);
  }

  async isAccessChecked(screen: AccessScreen, permission: AccessPermission): Promise<boolean> {
    return this.accessCheckbox(screen, permission).isChecked();
  }

  /** Clicks the checkbox only if it isn't already in the requested state. */
  async setAccess(
    screen: AccessScreen,
    permission: AccessPermission,
    checked: boolean,
  ): Promise<void> {
    const checkbox = this.accessCheckbox(screen, permission);
    if ((await checkbox.isChecked()) !== checked) {
      await checkbox.click();
    }
  }

  /**
   * Unchecks every permission across every screen in the Access grid — confirmed live that the
   * dialog opens with a broad default template already ticked (not a blank slate), so a genuine
   * "zero access" test has to explicitly clear it first. A bulk "Select all" control now exists
   * (DEF-008, confirmed fixed on dev 2026-12-15 — see `selectAllCheckbox`), but this keeps walking
   * each checkbox individually rather than relying on it, since that's unaffected either way.
   */
  async clearAllAccess(): Promise<void> {
    const checkboxes = this.page.getByRole('dialog').getByRole('checkbox');
    const count = await checkboxes.count();
    for (let i = 0; i < count; i++) {
      if (await checkboxes.nth(i).isChecked()) {
        await checkboxes.nth(i).click();
      }
    }
  }

  /** Bulk toggle for the whole Access grid (DEF-008, confirmed fixed on dev 2026-12-15) — checks
   * or unchecks every one of the up to 19 individual permission checkboxes in one click. */
  get selectAllAccessCheckbox(): Locator {
    return this.page.getByRole('dialog').getByRole('checkbox', { name: 'Select all' });
  }

  /** The one table row whose text contains `text` — exposed so specs can assert on a row's
   * rendered content (e.g. confirming a stored value renders as inert text) without a raw
   * `page.locator()` call. Combine with `searchFor()` first to narrow a 50+ row seeded list. */
  rowContaining(text: string): Locator {
    return this.table.locator('tbody tr').filter({ hasText: text });
  }

  /** The row has 2 switches (Login OTP, then Active/Inactive) — `.last()` is always the active
   * one. Filtering via the search box first avoids needing to walk a paginated list (the seed
   * data has 50+ pre-existing sub admins). */
  private activeSwitchFor(name: string) {
    const row = this.rowContaining(name);
    return { row, activeSwitch: row.getByRole('switch').last() };
  }

  async isActive(name: string): Promise<boolean> {
    await this.searchFor(name);
    const { row, activeSwitch } = this.activeSwitchFor(name);
    await expect(row).toHaveCount(1);
    return activeSwitch.isChecked();
  }

  /**
   * Sub Admins have no delete action (Actions menu is View details / Edit / Access / Reset
   * Password only) — toggling the "Active/Inactive" switch is the only cleanup available.
   * Verified and retried rather than a single trusting click: confirmed live that the click can
   * silently fail to persist (the same class of toast-interception flakiness already documented
   * for Employee deactivation elsewhere in this project), which would otherwise leave an active
   * stray account behind. Also idempotent — safe to call on an already-inactive account.
   */
  async deactivateSubAdmin(name: string): Promise<void> {
    await expect(async () => {
      await this.searchFor(name);
      const { row, activeSwitch } = this.activeSwitchFor(name);
      await expect(row).toHaveCount(1);
      if (await activeSwitch.isChecked()) {
        await activeSwitch.click();
      }
      await expect(activeSwitch).not.toBeChecked();
    }).toPass({ timeout: 15_000 });
  }
}
