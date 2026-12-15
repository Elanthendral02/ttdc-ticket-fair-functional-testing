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
  readonly heading: Locator;
  readonly welcomeBanner: Locator;
  readonly totalRevenueTile: Locator;
  readonly ticketsIssuedTile: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    // DEF-011 confirmed fixed on dev 2026-12-15 — this used to read "Super Admin Dashboard"
    // (copy-pasted from the Super Admin portal); now correctly reads its own name.
    this.heading = page.getByRole('heading', { name: 'Sub Admin Dashboard' });
    this.welcomeBanner = page.getByRole('alert').filter({ hasText: 'Welcome back' });
    this.totalRevenueTile = page.getByText('Total Revenue').locator('..');
    this.ticketsIssuedTile = page.getByText('Tickets Issued').locator('..');
  }

  override async goto(): Promise<void> {
    await super.goto('/sub/dashboard');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/sub\/dashboard$/);
    await expect(this.heading).toBeVisible();
    await expect(this.totalRevenueTile).toBeVisible();
  }
}
