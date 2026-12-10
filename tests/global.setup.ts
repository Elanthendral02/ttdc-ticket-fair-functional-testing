import { test as setup } from '@playwright/test';
import { env } from '../src/config/env';
import { roleConfigs } from '../src/config/roles';
import { LoginPage } from '../src/pages/auth/login.page';

/** Credentials still holding the scaffold's `env/.env.example` placeholder. */
const isPlaceholder = (value: string): boolean => value.includes('REPLACE_ME');

setup('authenticate as super-admin', async ({ page }) => {
  const config = roleConfigs['super-admin'];
  await page.goto(config.baseURL + '/login');

  const loginPage = new LoginPage(page);
  await loginPage.login(env.SUPER_ADMIN_USERNAME, env.SUPER_ADMIN_PASSWORD);
  await loginPage.expectLoginSuccess(/\/sa\/dashboard/);

  await page.context().storageState({ path: config.storageStatePath! });
});

setup('authenticate as sub-admin', async ({ page }) => {
  setup.skip(isPlaceholder(env.SUB_ADMIN_USERNAME), 'Sub Admin credentials not provided yet');

  const config = roleConfigs['sub-admin'];
  await page.goto(config.baseURL + '/login');

  const loginPage = new LoginPage(page);
  await loginPage.login(env.SUB_ADMIN_USERNAME, env.SUB_ADMIN_PASSWORD);
  // Sub Admin lands on /sub/dashboard, NOT /sa/dashboard like Super Admin — confirmed live, a
  // distinct route for the role, not just a shared dashboard with a different sidebar. A brand
  // new Sub Admin's FIRST login instead redirects to /change-password (a one-time forced
  // password reset) — that step has already been completed once for this account by hand, so
  // ongoing automated logins go straight to the dashboard like this.
  await loginPage.expectLoginSuccess(/\/sub\/dashboard/);

  await page.context().storageState({ path: config.storageStatePath! });
});

setup('authenticate as counter', async ({ page }) => {
  setup.skip(isPlaceholder(env.COUNTER_USERNAME), 'Counter app URL/credentials not provided yet');

  const config = roleConfigs.counter;
  await page.goto(config.baseURL + '/login');
  // Counter app login page object is added once the real URL/flow is confirmed.
  await page.context().storageState({ path: config.storageStatePath! });
});

setup('authenticate as gate', async ({ page }) => {
  setup.skip(isPlaceholder(env.GATE_USERNAME), 'Gate app URL/credentials not provided yet');

  const config = roleConfigs.gate;
  await page.goto(config.baseURL + '/login');
  // Gate app login page object is added once the real URL/flow is confirmed.
  await page.context().storageState({ path: config.storageStatePath! });
});
