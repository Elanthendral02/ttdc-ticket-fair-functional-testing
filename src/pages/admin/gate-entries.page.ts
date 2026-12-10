import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from '../base.page';
import { SidebarComponent } from '../components/sidebar.component';

/** Gate Entries report at `/sa/reports/gate-entries`. */
export class GateEntriesPage extends BasePage {
  /** `/sa` for Super Admin, `/sub` for Sub Admin — see SubAdminGateEntriesPage. */
  protected readonly basePath: string = '/sa';

  readonly sidebar: SidebarComponent;
  readonly heading: Locator;
  readonly todayButton: Locator;
  readonly yesterdayButton: Locator;
  readonly thisWeekButton: Locator;
  readonly fromDateGroup: Locator;
  readonly toDateGroup: Locator;
  readonly eventFilter: Locator;
  readonly personsAdmittedTile: Locator;
  readonly scansTile: Locator;
  readonly rejectedTile: Locator;
  readonly byDayHeading: Locator;
  readonly byGateEmployeeHeading: Locator;
  readonly scansHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = new SidebarComponent(page);
    this.heading = page.getByRole('heading', { name: 'Gate Entries' });
    this.todayButton = page.getByRole('button', { name: 'Today' });
    this.yesterdayButton = page.getByRole('button', { name: 'Yesterday' });
    this.thisWeekButton = page.getByRole('button', { name: 'This Week' });
    this.fromDateGroup = page.getByRole('group', { name: 'From' });
    this.toDateGroup = page.getByRole('group', { name: 'To' });
    this.eventFilter = page.getByRole('combobox', { name: 'Event' });
    this.personsAdmittedTile = page.getByText('Persons admitted').locator('..');
    this.scansTile = page.getByText('Scans', { exact: true }).locator('..');
    this.rejectedTile = page.getByText('Rejected', { exact: true }).locator('..');
    this.byDayHeading = page.getByRole('heading', { name: 'By day' });
    this.byGateEmployeeHeading = page.getByRole('heading', { name: 'By gate employee' });
    this.scansHeading = page.getByRole('heading', { name: 'Scans (latest 500)' });
  }

  override async goto(): Promise<void> {
    await super.goto(`${this.basePath}/reports/gate-entries`);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.page).toHaveURL(new RegExp(`${this.basePath}/reports/gate-entries$`));
  }
}
