import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

/** Left navigation rail shared by the Super Admin and Sub Admin portals (`/sa/*`). */
export class SidebarComponent {
  readonly dashboardLink: Locator;
  readonly eventsLink: Locator;
  readonly subAdminsLink: Locator;
  readonly employeesLink: Locator;
  readonly devicesLink: Locator;
  readonly taxSettingsLink: Locator;
  readonly reportsLink: Locator;
  readonly gateEntriesLink: Locator;
  readonly paymentLookupLink: Locator;
  readonly settlementsLink: Locator;
  readonly auditLogLink: Locator;
  readonly supportLogLink: Locator;
  readonly generalSettingsLink: Locator;
  readonly logoutButton: Locator;
  readonly confirmSignOutButton: Locator;

  constructor(private readonly page: Page) {
    this.dashboardLink = page.getByRole('link', { name: 'Dashboard' });
    this.eventsLink = page.getByRole('link', { name: 'Events' });
    this.subAdminsLink = page.getByRole('link', { name: 'Sub Admins' });
    this.employeesLink = page.getByRole('link', { name: 'Employees' });
    this.devicesLink = page.getByRole('link', { name: 'Devices' });
    this.taxSettingsLink = page.getByRole('link', { name: 'GST / Tax Settings' });
    this.reportsLink = page.getByRole('link', { name: 'Reports', exact: true });
    this.gateEntriesLink = page.getByRole('link', { name: 'Gate Entries' });
    this.paymentLookupLink = page.getByRole('link', { name: 'Payment Lookup' });
    this.settlementsLink = page.getByRole('link', { name: 'Settlements' });
    this.auditLogLink = page.getByRole('link', { name: 'Audit Log' });
    this.supportLogLink = page.getByRole('link', { name: 'Support Log' });
    this.generalSettingsLink = page.getByRole('link', { name: 'General Settings' });
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
    this.confirmSignOutButton = page.getByRole('button', { name: 'Sign Out' });
  }

  /**
   * Some pages (e.g. Reports) also render their breadcrumb's last segment as a same-named,
   * visible link, so matching by name alone is ambiguous — `.and()` it with the
   * `aria-current="page"` attribute (only ever set on the active sidebar item) to disambiguate.
   * (A raw `[aria-current="page"]` locator alone isn't enough either: the mobile drawer renders
   * a second, hidden copy of every nav item, including the active one — `getByRole` is what
   * excludes that hidden copy from the match.)
   */
  async expectActiveSection(name: string): Promise<void> {
    await expect(
      this.page
        .getByRole('link', { name, exact: true })
        .and(this.page.locator('[aria-current="page"]')),
    ).toBeVisible();
  }

  async logout(): Promise<void> {
    await this.logoutButton.click();
    await this.confirmSignOutButton.click();
  }
}
