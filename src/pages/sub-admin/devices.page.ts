import { DevicesPage } from '../admin/devices.page';

/** Sub Admin's Devices list at `/sub/devices` — identical component to Super Admin's own
 * `/sa/devices`, just a different base path. Confirmed live. */
export class SubAdminDevicesPage extends DevicesPage {
  protected override readonly basePath = '/sub';
}
