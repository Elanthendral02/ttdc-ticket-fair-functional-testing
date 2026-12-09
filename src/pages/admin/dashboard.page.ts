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
  readonly cashUpiTile: Locator;
  readonly ticketsIssuedTile: Locator;
  readonly totalVisitorsTile: Locator;
  readonly gstCollectedTile: Locator;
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
    this.cashUpiTile = page.getByText('Cash / UPI').locator('..');
    this.ticketsIssuedTile = page.getByText('Tickets Issued').locator('..');
    this.totalVisitorsTile = page.getByText('Total Visitors').locator('..');
    this.gstCollectedTile = page.getByText('GST Collected').locator('..');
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
