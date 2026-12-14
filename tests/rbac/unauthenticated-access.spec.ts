import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';

/**
 * UI-level RBAC — unauthenticated access @rbac
 *
 * API-level RBAC (direct endpoint authorization) is covered by a separate project; this suite is
 * deliberately scoped to what a browser user can do: can someone with no session at all reach a
 * protected admin page just by typing its URL?
 *
 * The `rbac` Playwright project (see playwright.config.ts) sets no baseURL/storageState at the
 * project level — every test here starts logged out and must set its own baseURL.
 */
test.use({ baseURL: env.ADMIN_URL });

const PROTECTED_PATHS = [
  '/sa/dashboard',
  '/sa/events',
  '/sa/sub-admins',
  '/sa/employees',
  '/sa/tax-settings',
  '/sub/dashboard',
  '/sub/events',
];

test.describe('Unauthenticated access @rbac @regression', () => {
  for (const path of PROTECTED_PATHS) {
    test(`redirects ${path} to /login when there is no session`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
    });
  }
});
