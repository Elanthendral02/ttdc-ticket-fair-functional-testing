import { EventsPage, CreateEventPage } from '../admin/events.page';

/** Sub Admin's Events list at `/sub/events` — identical component to Super Admin's own
 * `/sa/events`, just a different base path. Confirmed live. Note: the `subAdminFilter`
 * ("All Sub Admins" combobox) inherited from EventsPage is Super-Admin-only and won't resolve
 * here — don't use it in Sub Admin tests. */
export class SubAdminEventsPage extends EventsPage {
  protected override readonly basePath = '/sub';
}

/** Sub Admin's Create Event wizard at `/sub/events/new` — identical component to Super Admin's
 * own `/sa/events/new`, just a different base path. Confirmed live; this account's Access grid
 * grants Events/Counter Employees/Gate staff/Ticket Categories View+Add+Edit, same as Super
 * Admin, so the full wizard (including publish) applies equally. */
export class SubAdminCreateEventPage extends CreateEventPage {
  protected override readonly basePath = '/sub';
}
