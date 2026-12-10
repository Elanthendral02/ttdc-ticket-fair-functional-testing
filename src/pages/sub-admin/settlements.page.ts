import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/**
 * Sub Admin's Settlements at `/sub/settlements` — explicitly read-only for this role (the page's
 * own subtitle reads "View only: settlement results for your events. The Super Admin uploads
 * bank files and resolves mismatches."), two tabs: Settlement files / Unsettled payments. No
 * Super Admin equivalent page object exists yet, so this is built fresh rather than subclassed.
 */
export class SettlementsPage extends BasePage {
  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly viewOnlyNotice: Locator;
  readonly settlementFilesTab: Locator;
  readonly unsettledPaymentsTab: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Settlements', exact: true });
    this.viewOnlyNotice = page.getByText(/View only: settlement results for your events/);
    this.settlementFilesTab = page.getByRole('tab', { name: 'Settlement files' });
    this.unsettledPaymentsTab = page.getByRole('tab', { name: 'Unsettled payments' });
    this.table = page.getByRole('table');
  }

  override async goto(): Promise<void> {
    await super.goto('/sub/settlements');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(/\/sub\/settlements$/);
  }
}
