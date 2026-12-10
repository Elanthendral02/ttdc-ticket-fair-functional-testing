import { ReportsPage } from '../admin/reports.page';

/** Sub Admin's Reports at `/sub/reports` — identical component to Super Admin's own
 * `/sa/reports`, just a different base path. Confirmed live. */
export class SubAdminReportsPage extends ReportsPage {
  protected override readonly basePath = '/sub';
}
