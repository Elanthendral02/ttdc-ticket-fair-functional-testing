import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';
import { roleConfigs } from '../../src/config/roles';

/**
 * UI-level RBAC — cross-role direct navigation @rbac
 *
 * Super Admin and Sub Admin share the same app and baseURL (`/sa/*` vs `/sub/*` — see
 * src/config/roles.ts), differentiated only by login credentials, not a separate host. This
 * confirms the route guard itself, not just the sidebar: a logged-in Sub Admin typing a
 * Super-Admin-only URL (or vice versa) never reaches the real page or its data — confirmed live,
 * both directions redirect to the visitor's OWN dashboard rather than showing an error page or,
 * worse, the requested content.
 */
test.use({ baseURL: env.ADMIN_URL });

test.describe('Sub Admin cannot reach Super-Admin-only URLs @rbac @regression', () => {
  test.use({ storageState: roleConfigs['sub-admin'].storageStatePath ?? undefined });

  const SUPER_ADMIN_ONLY_PATHS = [
    '/sa/dashboard',
    '/sa/sub-admins',
    '/sa/employees',
    '/sa/tax-settings',
    '/sa/devices',
    // Not a configurable Access-grid screen at all (confirmed live) — always Super-Admin-exclusive,
    // same as managing Sub Admins. See src/pages/admin/audit-log.page.ts.
    '/sa/audit-log',
  ];

  for (const path of SUPER_ADMIN_ONLY_PATHS) {
    test(`redirects ${path} to /sub/dashboard, not the real page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/sub\/dashboard$/);
    });
  }
});

test.describe('Super Admin cannot reach Sub-Admin-only URLs @rbac @regression', () => {
  test.use({ storageState: roleConfigs['super-admin'].storageStatePath ?? undefined });

  // Payment Lookup has no Super Admin equivalent page at all (src/pages/sub-admin only). Settlements
  // now does (src/pages/admin/settlements.page.ts, confirmed live) — this still confirms a Super
  // Admin session can't reach the Sub Admin's own read-only /sub/settlements, just via its own
  // /sa/settlements equivalent instead of being blocked outright.
  const SUB_ADMIN_ONLY_PATHS = ['/sub/dashboard', '/sub/payment-lookup', '/sub/settlements'];

  for (const path of SUB_ADMIN_ONLY_PATHS) {
    test(`redirects ${path} to /sa/dashboard, not the real page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/sa\/dashboard$/);
    });
  }
});
