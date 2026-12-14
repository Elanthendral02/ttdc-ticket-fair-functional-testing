import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** The filter chips above the table — a shortcut for the "Action" dropdown, confirmed live to
 * drive the same filter (not a separate facet). */
export type AuditActionChip =
  'All' | 'Login' | 'Ticket Sold' | 'Shift Closed' | 'Reprint' | 'Price Change' | 'Settings Change';

/**
 * Audit Log at `/sa/audit-log` — Super Admin exclusive (confirmed live: no sidebar link for Sub
 * Admin, and direct navigation to either `/sub/audit-log` or `/sa/audit-log` while logged in as a
 * Sub Admin redirects to `/sub/dashboard`; it is not a configurable Access-grid screen at all,
 * same as managing Sub Admins — see SubAdminsPage's AccessScreen union).
 *
 * Read-only by design (its own subtitle: "Full, tamper-proof history of every state-changing
 * action. Entries cannot be edited or deleted.") — every write action elsewhere in the app
 * (logins, Sub Admin/Employee create & deactivate, Tax Settings changes, ticket sales, etc.)
 * appears here as a row. Confirmed live this correctly output-escapes planted HTML in a user's
 * name rather than rendering it raw — a 4th independent checkpoint for the stored-XSS finding in
 * tests/rbac/stored-xss.spec.ts (Entity/Details columns render the raw stored name as literal
 * text, same as the Sub Admins list and the login welcome screen).
 */
export class AuditLogPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly subtitle: Locator;
  readonly searchInput: Locator;
  readonly userFilter: Locator;
  readonly actionFilter: Locator;
  readonly eventFilter: Locator;
  readonly dateFilter: Locator;
  readonly exportCsvButton: Locator;
  readonly exportExcelButton: Locator;
  readonly table: Locator;
  readonly paginationNav: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Audit Log', level: 2 });
    this.subtitle = page.getByText('Full, tamper-proof history of every state-changing action');
    this.searchInput = page.getByPlaceholder('Search ticket no, user, entity…');
    this.userFilter = page.getByRole('combobox', { name: 'User' });
    this.actionFilter = page.getByRole('combobox', { name: 'Action' });
    this.eventFilter = page.getByRole('combobox', { name: 'Event' });
    this.dateFilter = page.getByPlaceholder('All dates');
    this.exportCsvButton = page.getByRole('button', { name: 'Export CSV' });
    this.exportExcelButton = page.getByRole('button', { name: 'Export Excel' });
    this.table = page.getByRole('table');
    this.paginationNav = page.getByRole('navigation', { name: 'pagination navigation' });
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/audit-log');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sa\/audit-log$/);
  }

  actionChip(name: AuditActionChip): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  /** Rows aren't a real accessible `row` role (each is a clickable `button`, see
   * `openEntryRows()`), so this reads the plain-text summary line instead of counting DOM rows. */
  async expectEntryCount(min: number): Promise<void> {
    const summary = this.page.getByText(/Showing \d+–\d+ of \d+ entries/);
    await expect(summary).toBeVisible();
    const text = await summary.innerText();
    const total = Number(text.match(/of (\d+) entries/)?.[1] ?? '0');
    expect(total).toBeGreaterThanOrEqual(min);
  }

  /** Every row is rendered as a clickable button named "Open audit entry <uuid>". */
  openEntryRows(): Locator {
    return this.table.getByRole('button', { name: /^Open audit entry/ });
  }

  /**
   * Clicking a row opens a dialog with the entry's full detail — Action, entry UUID + timestamp,
   * User, Entity, Details, and a fixed retention notice ("This entry is immutable and retained for
   * 8 years."), plus Close / Copy Entry ID. Confirmed live.
   */
  get entryDetailDialog(): Locator {
    return this.page.getByRole('dialog');
  }

  get immutabilityNotice(): Locator {
    return this.entryDetailDialog.getByText(
      /This entry is immutable and retained for \d+ years?\./,
    );
  }

  get copyEntryIdButton(): Locator {
    return this.entryDetailDialog.getByRole('button', { name: 'Copy Entry ID' });
  }

  async closeEntryDetail(): Promise<void> {
    // The dialog has 2 "Close" buttons: an icon-only one (accessible name "Close", no visible
    // text) and the footer button with visible "Close" text — `getByText` distinguishes them.
    await this.entryDetailDialog.getByText('Close', { exact: true }).click();
    await expect(this.entryDetailDialog).toBeHidden();
  }
}
