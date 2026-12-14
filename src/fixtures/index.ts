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
import { AuditLogPage } from '../pages/admin/audit-log.page';
import { SettlementsPage as SuperAdminSettlementsPage } from '../pages/admin/settlements.page';
import { SubAdminDashboardPage } from '../pages/sub-admin/dashboard.page';
import { SubAdminEventsPage, SubAdminCreateEventPage } from '../pages/sub-admin/events.page';
import { SubAdminEmployeesPage } from '../pages/sub-admin/employees.page';
import { SubAdminDevicesPage } from '../pages/sub-admin/devices.page';
import { SubAdminTaxSettingsPage } from '../pages/sub-admin/tax-settings.page';
import { SubAdminReportsPage } from '../pages/sub-admin/reports.page';
import { SubAdminGateEntriesPage } from '../pages/sub-admin/gate-entries.page';
import { PaymentLookupPage } from '../pages/sub-admin/payment-lookup.page';
import { SettlementsPage } from '../pages/sub-admin/settlements.page';
import { ShopPage } from '../pages/public/shop.page';
import { PublicEventDetailPage } from '../pages/public/event-detail.page';
import { BookingWizardPage } from '../pages/public/booking-wizard.page';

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
  auditLogPage: AuditLogPage;
  superAdminSettlementsPage: SuperAdminSettlementsPage;
  subAdminEventsPage: SubAdminEventsPage;
  subAdminCreateEventPage: SubAdminCreateEventPage;
  subAdminEmployeesPage: SubAdminEmployeesPage;
  subAdminDevicesPage: SubAdminDevicesPage;
  subAdminTaxSettingsPage: SubAdminTaxSettingsPage;
  subAdminReportsPage: SubAdminReportsPage;
  subAdminGateEntriesPage: SubAdminGateEntriesPage;
  paymentLookupPage: PaymentLookupPage;
  settlementsPage: SettlementsPage;
  shopPage: ShopPage;
  publicEventDetailPage: PublicEventDetailPage;
  bookingWizardPage: BookingWizardPage;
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
  auditLogPage: async ({ page }, use) => {
    await use(new AuditLogPage(page));
  },
  superAdminSettlementsPage: async ({ page }, use) => {
    await use(new SuperAdminSettlementsPage(page));
  },
  subAdminEventsPage: async ({ page }, use) => {
    await use(new SubAdminEventsPage(page));
  },
  subAdminCreateEventPage: async ({ page }, use) => {
    await use(new SubAdminCreateEventPage(page));
  },
  subAdminEmployeesPage: async ({ page }, use) => {
    await use(new SubAdminEmployeesPage(page));
  },
  subAdminDevicesPage: async ({ page }, use) => {
    await use(new SubAdminDevicesPage(page));
  },
  subAdminTaxSettingsPage: async ({ page }, use) => {
    await use(new SubAdminTaxSettingsPage(page));
  },
  subAdminReportsPage: async ({ page }, use) => {
    await use(new SubAdminReportsPage(page));
  },
  subAdminGateEntriesPage: async ({ page }, use) => {
    await use(new SubAdminGateEntriesPage(page));
  },
  paymentLookupPage: async ({ page }, use) => {
    await use(new PaymentLookupPage(page));
  },
  settlementsPage: async ({ page }, use) => {
    await use(new SettlementsPage(page));
  },
  shopPage: async ({ page }, use) => {
    await use(new ShopPage(page));
  },
  publicEventDetailPage: async ({ page }, use) => {
    await use(new PublicEventDetailPage(page));
  },
  bookingWizardPage: async ({ page }, use) => {
    await use(new BookingWizardPage(page));
  },
});

export { expect } from '@playwright/test';
