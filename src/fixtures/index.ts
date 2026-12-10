import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/auth/login.page';
import { SuperAdminDashboardPage } from '../pages/admin/dashboard.page';
import { EventsPage, CreateEventPage, EventDetailPage } from '../pages/admin/events.page';
import { SubAdminsPage } from '../pages/admin/sub-admins.page';
import { EmployeesPage } from '../pages/admin/employees.page';
import { DevicesPage } from '../pages/admin/devices.page';
import { TaxSettingsPage } from '../pages/admin/tax-settings.page';
import { ReportsPage } from '../pages/admin/reports.page';
import { GateEntriesPage } from '../pages/admin/gate-entries.page';
import { SubAdminDashboardPage } from '../pages/sub-admin/dashboard.page';

interface PageObjectFixtures {
  loginPage: LoginPage;
  superAdminDashboardPage: SuperAdminDashboardPage;
  subAdminDashboardPage: SubAdminDashboardPage;
  eventsPage: EventsPage;
  createEventPage: CreateEventPage;
  eventDetailPage: EventDetailPage;
  subAdminsPage: SubAdminsPage;
  employeesPage: EmployeesPage;
  devicesPage: DevicesPage;
  taxSettingsPage: TaxSettingsPage;
  reportsPage: ReportsPage;
  gateEntriesPage: GateEntriesPage;
}

export const test = base.extend<PageObjectFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  superAdminDashboardPage: async ({ page }, use) => {
    await use(new SuperAdminDashboardPage(page));
  },
  subAdminDashboardPage: async ({ page }, use) => {
    await use(new SubAdminDashboardPage(page));
  },
  eventsPage: async ({ page }, use) => {
    await use(new EventsPage(page));
  },
  createEventPage: async ({ page }, use) => {
    await use(new CreateEventPage(page));
  },
  eventDetailPage: async ({ page }, use) => {
    await use(new EventDetailPage(page));
  },
  subAdminsPage: async ({ page }, use) => {
    await use(new SubAdminsPage(page));
  },
  employeesPage: async ({ page }, use) => {
    await use(new EmployeesPage(page));
  },
  devicesPage: async ({ page }, use) => {
    await use(new DevicesPage(page));
  },
  taxSettingsPage: async ({ page }, use) => {
    await use(new TaxSettingsPage(page));
  },
  reportsPage: async ({ page }, use) => {
    await use(new ReportsPage(page));
  },
  gateEntriesPage: async ({ page }, use) => {
    await use(new GateEntriesPage(page));
  },
});

export { expect } from '@playwright/test';
