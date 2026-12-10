import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/**
 * Devices list at `/sa/devices`. Read-only from the admin side — devices register
 * themselves from their own login page ("Register device"), so there's no create dialog here.
 */
export class DevicesPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminDevicesPage. */
  protected readonly basePath: string = '/sa';

  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly searchInput: Locator;
  readonly typeFilter: Locator;
  readonly statusFilter: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Devices' });
    this.searchInput = page.getByPlaceholder('Name or hardware ID');
    this.typeFilter = page.getByRole('combobox', { name: 'Type', exact: true });
    this.statusFilter = page.getByRole('combobox', { name: 'Status', exact: true });
    this.table = page.getByRole('table');
  }

  override async goto(): Promise<void> {
    await super.goto(`${this.basePath}/devices`);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(new RegExp(`${this.basePath}/devices$`));
  }

  async searchFor(query: string): Promise<void> {
    await this.searchInput.fill(query);
  }

  rowByName(deviceName: string): Locator {
    return this.table.locator('tbody tr').filter({ hasText: deviceName });
  }
}
