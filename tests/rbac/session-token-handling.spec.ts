import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';
import { roleConfigs } from '../../src/config/roles';

/**
 * Session & token handling @rbac
 *
 * Distinct from the role-boundary tests elsewhere in this folder: this probes the
 * authentication mechanism itself (the JWT) rather than which role can reach which page/endpoint
 * — API-level authorization matrices are covered by a separate project, but confirming the token
 * genuinely dies on logout and can't be tampered with is squarely UI/session-integrity territory,
 * and some of it (logout invalidation) can only be observed via a direct API call, not a click.
 *
 * All API calls below go through `page.evaluate(fetch(...))` from an already-authenticated
 * browser context, deliberately bypassing the admin UI — the point is to probe the token itself,
 * not re-test any page.
 */
test.use({ baseURL: env.ADMIN_URL });

// Any endpoint that requires a valid session; which one doesn't matter for these checks.
const PROBE_URL = `${env.API_BASE_URL}/users/employees?role=COUNTER_EMPLOYEE&page=1&page_size=1`;
// Confirmed live: managing Sub Admins is not a configurable Access-grid permission at all — it is
// always Super-Admin-exclusive, making it a clean target for the escalation attempt below.
const SUPER_ADMIN_ONLY_URL = `${env.API_BASE_URL}/users/sub-admins?page=1&page_size=1`;

function splitJwt(token: string): [header: string, payload: string, signature: string] {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error(`Not a JWT (expected 3 dot-separated parts): ${token}`);
  return [parts[0] as string, parts[1] as string, parts[2] as string];
}

async function callWithToken(
  page: import('@playwright/test').Page,
  url: string,
  token: string,
): Promise<{ status: number; body: unknown }> {
  return page.evaluate(
    async ({ u, t }) => {
      const res = await fetch(u, { headers: { Authorization: `Bearer ${t}` } });
      const body = await res.json().catch(() => null);
      return { status: res.status, body };
    },
    { u: url, t: token },
  );
}

test.describe('Logout invalidates the token server-side, not just client-side @regression', () => {
  // Logging out revokes the whole token family server-side (see dashboard.spec.ts's own logout
  // test) — running this against the shared storageState would log every sibling test out too,
  // so this authenticates its own disposable session instead of reusing setup's.
  test.use({ storageState: undefined });

  test('a token captured before logout is rejected afterward, even from an unrelated session', async ({
    page,
    loginPage,
    superAdminDashboardPage,
    browser,
  }) => {
    await loginPage.goto();
    await loginPage.login(env.SUPER_ADMIN_USERNAME, env.SUPER_ADMIN_PASSWORD);
    await loginPage.expectLoginSuccess(/\/sa\/dashboard/);

    const token = await page.evaluate(() => localStorage.getItem('ttdc_token'));
    expect(token).toBeTruthy();

    const beforeLogout = await callWithToken(page, PROBE_URL, token as string);
    expect(beforeLogout.status).toBe(200);

    await superAdminDashboardPage.sidebar.logout();
    await expect(page).toHaveURL(/\/login$/);

    // Simulates an attacker who captured the token before logout: a brand-new context, no shared
    // state with the page that just logged out, using only the raw token string. Navigated to
    // the app's own origin first — fetch() from an unnavigated blank page has no valid origin to
    // call cross-origin from.
    const attackerContext = await browser.newContext({ baseURL: env.ADMIN_URL });
    const attackerPage = await attackerContext.newPage();
    await attackerPage.goto('/login');
    const afterLogout = await callWithToken(attackerPage, PROBE_URL, token as string);
    expect(afterLogout.status).toBe(401);
    await attackerContext.close();
  });
});

test.describe('Token tampering is rejected @regression', () => {
  test.use({ storageState: roleConfigs['super-admin'].storageStatePath ?? undefined });

  test('a modified signature is rejected', async ({ page }) => {
    await page.goto('/sa/dashboard');
    const token = (await page.evaluate(() => localStorage.getItem('ttdc_token'))) as string;
    const [header, payload, signature] = splitJwt(token);
    const tamperedSignature = signature.slice(0, -4) + 'XXXX';

    const result = await callWithToken(
      page,
      PROBE_URL,
      `${header}.${payload}.${tamperedSignature}`,
    );
    expect(result.status).toBe(401);
  });

  test('a garbage value is rejected', async ({ page }) => {
    await page.goto('/sa/dashboard');
    const result = await callWithToken(page, PROBE_URL, 'not.a.real.token');
    expect(result.status).toBe(401);
  });

  test('no Authorization header is rejected', async ({ page }) => {
    await page.goto('/sa/dashboard');
    const result = await page.evaluate(async (u) => {
      const res = await fetch(u);
      return { status: res.status };
    }, PROBE_URL);
    expect(result.status).toBe(401);
  });
});

test.describe('Role-escalation via a tampered JWT payload @regression', () => {
  test.use({ storageState: undefined });

  test('editing a Sub Admin token to claim SUPER_ADMIN is rejected (signature no longer matches)', async ({
    page,
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(env.SUB_ADMIN_USERNAME, env.SUB_ADMIN_PASSWORD);
    await loginPage.expectLoginSuccess(/\/sub\/dashboard/);

    const token = (await page.evaluate(() => localStorage.getItem('ttdc_token'))) as string;
    const [header, payload, signature] = splitJwt(token);

    // Confirms the genuine Sub Admin token is correctly refused by this endpoint before trying
    // to tamper with it — otherwise a false "escalation blocked" reading could just mean the
    // endpoint rejects everyone, including a legitimate Super Admin token.
    const genuine = await callWithToken(page, SUPER_ADMIN_ONLY_URL, token);
    expect(genuine.status).toBe(403);

    const decodedPayload = JSON.parse(Buffer.from(payload, 'base64').toString());
    const escalatedPayload = { ...decodedPayload, role: 'SUPER_ADMIN' };
    const reencodedPayload = Buffer.from(JSON.stringify(escalatedPayload))
      .toString('base64')
      .replace(/=+$/, '');

    const tampered = await callWithToken(
      page,
      SUPER_ADMIN_ONLY_URL,
      `${header}.${reencodedPayload}.${signature}`,
    );
    // Rejected as an invalid token outright (401) rather than merely insufficient permission
    // (403) — confirms the signature check catches the edited payload; the server never gets as
    // far as evaluating the (forged) role claim at all.
    expect(tampered.status).toBe(401);
  });
});

test.describe('Token lifetime and storage — informational, not pass/fail @regression', () => {
  test.use({ storageState: roleConfigs['super-admin'].storageStatePath ?? undefined });

  test('the access token is a JWT with a bounded expiry, stored in localStorage', async ({
    page,
  }) => {
    await page.goto('/sa/dashboard');
    const token = (await page.evaluate(() => localStorage.getItem('ttdc_token'))) as string;

    // Locks in the current architecture so a change is noticed, not a pass/fail security
    // boundary: confirmed the token lives in localStorage rather than an httpOnly cookie, which
    // means any future XSS on this app would let an attacker read it directly via JS — logged as
    // a defect (see docs/qa-reports/dev/defects.json) rather than asserted as a failure here,
    // since fixing it is an architecture change, not a bug fix.
    const [, payload] = splitJwt(token);
    const decoded = JSON.parse(Buffer.from(payload, 'base64').toString());
    expect(decoded.exp).toBeGreaterThan(decoded.iat);

    const ttlHours = (decoded.exp - decoded.iat) / 3600;
    expect(ttlHours).toBeGreaterThan(0);
    expect(ttlHours).toBeLessThanOrEqual(24); // sanity bound — catches an accidental multi-day/no-expiry token
  });
});
