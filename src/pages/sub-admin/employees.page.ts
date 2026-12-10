import { EmployeesPage } from '../admin/employees.page';

/** Sub Admin's Employees list + create dialogs at `/sub/employees` — identical component to
 * Super Admin's own `/sa/employees`, just a different base path. Confirmed live; this account's
 * Access grid grants Counter Employees and Gate staff View+Add+Edit, same as Super Admin, so
 * the full positive/negative Create coverage applies equally. */
export class SubAdminEmployeesPage extends EmployeesPage {
  protected override readonly basePath = '/sub';
}
