import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Super Admin landing page at `/sa/dashboard`. */
export class SuperAdminDashboardPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly welcomeBanner: Locator;
  readonly fromDateInput: Locator;
  readonly toDateInput: Locator;
  readonly eventFilter: Locator;
  readonly employeeFilter: Locator;
  readonly paymentModeFilter: Locator;
  readonly totalRevenueTile: Locator;
  /** Was a single combined "Cash / UPI" tile — confirmed live this is now split into separate
   * Cash and Online tiles (2026-12-14 deploy, alongside the Audit Log/Settlements rollout). The
   * "Total Visitors" and "GST Collected" tiles from the old 5-tile layout are gone entirely. */
  readonly cashTile: Locator;
  readonly onlineTile: Locator;
  readonly ticketsIssuedTile: Locator;
  readonly revenueByHourHeading: Locator;
  /** Was "Revenue by Counter" — confirmed live 2026-12-15 this chart is now "Revenue by Day"
   * (a Cash vs Online per-day comparison), not a per-counter breakdown. */
  readonly revenueByDayHeading: Locator;
  readonly transactionsTable: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Super Admin Dashboard' });
    this.welcomeBanner = page.getByRole('alert').filter({ hasText: 'Welcome back' });
    this.fromDateInput = page.getByRole('group', { name: 'From' });
    this.toDateInput = page.getByRole('group', { name: 'To' });
    this.eventFilter = page.getByRole('button', { name: /events/i });
    this.employeeFilter = page.getByRole('button', { name: /employee/i });
    this.paymentModeFilter = page.getByRole('button', { name: /payment modes/i });
    this.totalRevenueTile = page.getByText('Total Revenue').locator('..');
    // The "Revenue by Counter" chart below also has a "Cash"/"Online" legend, but as plain text,
    // not a heading — scoping to `heading` avoids a strict-mode clash with it (confirmed live).
    this.cashTile = page.getByRole('heading', { name: 'Cash', exact: true }).locator('..');
    this.onlineTile = page.getByRole('heading', { name: 'Online', exact: true }).locator('..');
    this.ticketsIssuedTile = page.getByText('Tickets Issued').locator('..');
    this.revenueByHourHeading = page.getByRole('heading', { name: 'Revenue by Hour' });
    this.revenueByDayHeading = page.getByRole('heading', { name: 'Revenue by Day' });
    this.transactionsTable = page.getByRole('table');
  }

  override async goto(): Promise<void> {
    await super.goto('/sa/dashboard');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sa\/dashboard$/);
  }
}
