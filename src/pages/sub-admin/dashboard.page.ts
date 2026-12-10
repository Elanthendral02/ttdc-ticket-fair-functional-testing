import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/**
 * Sub Admin landing page at `/sub/dashboard` — a distinct route from Super Admin's
 * `/sa/dashboard` (confirmed live, not just a shared dashboard with a different sidebar), but the
 * same dashboard component otherwise (same tiles/filters/transactions table).
 */
export class SubAdminDashboardPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly welcomeBanner: Locator;
  readonly totalRevenueTile: Locator;
  readonly ticketsIssuedTile: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.welcomeBanner = page.getByRole('alert').filter({ hasText: 'Welcome back' });
    this.totalRevenueTile = page.getByText('Total Revenue').locator('..');
    this.ticketsIssuedTile = page.getByText('Tickets Issued').locator('..');
  }

  override async goto(): Promise<void> {
    await super.goto('/sub/dashboard');
  }

  /** Asserted via URL, not heading text — see `expectKnownWrongHeading()` for why. */
  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/sub\/dashboard$/);
    await expect(this.totalRevenueTile).toBeVisible();
  }

  /**
   * Known defect (DEF-011, see docs/qa-reports/super-admin/defects.json): this page's own
   * heading reads "Super Admin Dashboard" — copy-pasted from the Super Admin portal instead of a
   * Sub-Admin-specific title. Locks in the CURRENT (wrong) text on purpose: if the app ever fixes
   * this, the test using this method will start failing — that's the signal to update/close
   * DEF-011, not a regression to "fix" by changing the assertion.
   */
  async expectKnownWrongHeading(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Super Admin Dashboard' })).toBeVisible();
  }
}
