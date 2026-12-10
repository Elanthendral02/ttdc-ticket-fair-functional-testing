import { GateEntriesPage } from '../admin/gate-entries.page';

/** Sub Admin's Gate Entries report at `/sub/reports/gate-entries` — identical component to
 * Super Admin's own `/sa/reports/gate-entries`, just a different base path. Confirmed live. */
export class SubAdminGateEntriesPage extends GateEntriesPage {
  protected override readonly basePath = '/sub';
}
