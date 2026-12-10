import { TaxSettingsPage } from '../admin/tax-settings.page';

/** Sub Admin's GST / Tax Settings at `/sub/tax-settings` — identical component to Super Admin's
 * own `/sa/tax-settings`, just a different base path. Confirmed live; this account's Access
 * grid grants GST/Tax Settings View+Edit, same as Super Admin, so write tests apply equally. */
export class SubAdminTaxSettingsPage extends TaxSettingsPage {
  protected override readonly basePath = '/sub';
}
