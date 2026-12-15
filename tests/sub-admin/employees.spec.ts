import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';

// Name and Username both silently strip every digit/hyphen as typed (docs/Manual-Test-Data.md) —
// a Date.now()-based suffix here collapses to nothing, so the toast/list assertions below end up
// waiting for text the app never actually shows. Letters-only keeps what's typed identical to
// what's saved.
function uniqueLetters(): string {
  return Math.random()
    .toString(36)
    .replace(/[^a-z]/g, '')
    .padEnd(8, 'x')
    .slice(0, 8);
}

/**
 * Sub Admin's own `/sub/employees` — identical component to Super Admin's own `/sa/employees`.
 * This account's Access grid grants Counter Employees and Gate staff View+Add+Edit, so this
 * mirrors Super Admin's FULL 21-test depth 1:1 (same scenarios, same structure) rather than a
 * trimmed subset, confirmed live scenario by scenario rather than assumed identical just because
 * the component is shared.
 */
test.describe('Sub Admin employees @sub-admin @smoke', () => {
  test.beforeEach(async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.goto();
  });

  test('loads on the Counter Employees tab by default', async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.expectLoaded();
    await subAdminEmployeesPage.sidebar.expectActiveSection('Employees');
    await expect(subAdminEmployeesPage.counterEmployeesTab).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(subAdminEmployeesPage.table).toBeVisible();
  });

  test('switches to the Gate Employees tab @regression', async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.gateEmployeesTab.click();
    await expect(subAdminEmployeesPage.gateEmployeesTab).toHaveAttribute('aria-selected', 'true');
    await expect(subAdminEmployeesPage.createGateEmployeeButton).toBeVisible();
  });

  test('requires name, username and a strong password for a new Counter Employee @regression', async ({
    subAdminEmployeesPage,
  }) => {
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectRequiredFieldErrors();
  });

  test('cancel closes the Counter Employee dialog without creating @regression', async ({
    subAdminEmployeesPage,
  }) => {
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.cancelButton.click();
    await expect(subAdminEmployeesPage.saveButton).toBeHidden();
  });
});

test.describe('Sub Admin employees — negative: format and uniqueness @sub-admin @regression', () => {
  test.beforeEach(async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
  });

  test('rejects an invalid Mobile Number format', async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Neg Mobile ${Date.now()}`,
      username: `saneqmobile${Date.now()}`,
      password: 'QaAuto@12345',
      mobile: '12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectInvalidMobileError();
    await expect(subAdminEmployeesPage.saveButton).toBeVisible();
  });

  test('rejects an invalid Email format', async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Neg Email ${Date.now()}`,
      username: `saneqemail${Date.now()}`,
      password: 'QaAuto@12345',
      email: 'not-an-email',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectInvalidEmailError();
    await expect(subAdminEmployeesPage.saveButton).toBeVisible();
  });

  test('rejects a duplicate username', async ({ subAdminEmployeesPage }) => {
    const tag = uniqueLetters();
    const username = `sadupusername${tag}`;
    const nameA = `${env.TEST_DATA_PREFIX} SubAdmin Dup Username A ${tag}`;

    await subAdminEmployeesPage.fillCreateForm({
      name: nameA,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Counter', nameA);

    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Dup Username B ${tag}`,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateUsernameError();
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.deactivateEmployee(username);
  });

  test('rejects a duplicate full name', async ({ subAdminEmployeesPage }) => {
    const tag = uniqueLetters();
    const name = `${env.TEST_DATA_PREFIX} SubAdmin Dup Name ${tag}`;

    await subAdminEmployeesPage.fillCreateForm({
      name,
      username: `sadupnamea${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Counter', name);

    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name,
      username: `sadupnameb${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateNameError(name);
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.deactivateEmployee(`sadupnamea${tag}`);
  });

  test('rejects a duplicate mobile number', async ({ subAdminEmployeesPage }) => {
    const tag = uniqueLetters();
    const mobile = `9${String(Date.now()).slice(-9)}`;
    const nameA = `${env.TEST_DATA_PREFIX} SubAdmin Dup Mobile A ${tag}`;

    await subAdminEmployeesPage.fillCreateForm({
      name: nameA,
      username: `sadupmobilea${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Counter', nameA);

    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Dup Mobile B ${tag}`,
      username: `sadupmobileb${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateMobileError(mobile);
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.deactivateEmployee(`sadupmobilea${tag}`);
  });
});

test.describe('Sub Admin employees — negative: Gate format and uniqueness @sub-admin @regression', () => {
  test.beforeEach(async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.gateEmployeesTab.click();
    await subAdminEmployeesPage.createGateEmployeeButton.click();
  });

  test('rejects an invalid Mobile Number format (Gate)', async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Neg Gate Mobile ${Date.now()}`,
      username: `saneggatemobile${Date.now()}`,
      password: 'QaAuto@12345',
      mobile: '12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectInvalidMobileError();
    await expect(subAdminEmployeesPage.saveButton).toBeVisible();
  });

  test('rejects an invalid Email format (Gate)', async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Neg Gate Email ${Date.now()}`,
      username: `saneggateemail${Date.now()}`,
      password: 'QaAuto@12345',
      email: 'not-an-email',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectInvalidEmailError();
    await expect(subAdminEmployeesPage.saveButton).toBeVisible();
  });

  test('rejects a duplicate username (Gate)', async ({ subAdminEmployeesPage }) => {
    const tag = uniqueLetters();
    const username = `sagatedupusername${tag}`;
    const nameA = `${env.TEST_DATA_PREFIX} SubAdmin Gate Dup Username A ${tag}`;

    await subAdminEmployeesPage.fillCreateForm({
      name: nameA,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Gate', nameA);

    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Gate Dup Username B ${tag}`,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateUsernameError();
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.deactivateEmployee(username);
  });

  test('rejects a duplicate full name (Gate)', async ({ subAdminEmployeesPage }) => {
    const tag = uniqueLetters();
    const name = `${env.TEST_DATA_PREFIX} SubAdmin Gate Dup Name ${tag}`;

    await subAdminEmployeesPage.fillCreateForm({
      name,
      username: `sagatedupnamea${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Gate', name);

    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name,
      username: `sagatedupnameb${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateNameError(name);
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.deactivateEmployee(`sagatedupnamea${tag}`);
  });

  test('rejects a duplicate mobile number (Gate)', async ({ subAdminEmployeesPage }) => {
    const tag = uniqueLetters();
    const mobile = `8${String(Date.now()).slice(-9)}`;
    const nameA = `${env.TEST_DATA_PREFIX} SubAdmin Gate Dup Mobile A ${tag}`;

    await subAdminEmployeesPage.fillCreateForm({
      name: nameA,
      username: `sagatedupmobilea${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Gate', nameA);

    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Gate Dup Mobile B ${tag}`,
      username: `sagatedupmobileb${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateMobileError(mobile);
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.deactivateEmployee(`sagatedupmobilea${tag}`);
  });
});

test.describe('Sub Admin employees — negative: cross-tab uniqueness @sub-admin @regression', () => {
  test('rejects a Gate Employee username already used by a Counter Employee', async ({
    subAdminEmployeesPage,
  }) => {
    const tag = uniqueLetters();
    const username = `sacrosstabuser${tag}`;
    const name = `${env.TEST_DATA_PREFIX} SubAdmin CrossTab Username ${tag}`;

    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Counter', name);

    await subAdminEmployeesPage.gateEmployeesTab.click();
    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin CrossTab Username Gate ${tag}`,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateUsernameError();
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.counterEmployeesTab.click();
    await subAdminEmployeesPage.deactivateEmployee(username);
  });

  test('rejects a Gate Employee full name already used by a Counter Employee', async ({
    subAdminEmployeesPage,
  }) => {
    const tag = uniqueLetters();
    const name = `${env.TEST_DATA_PREFIX} SubAdmin CrossTab Name ${tag}`;

    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name,
      username: `sacrosstabnamea${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Counter', name);

    await subAdminEmployeesPage.gateEmployeesTab.click();
    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name,
      username: `sacrosstabnameb${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateNameError(name);
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.counterEmployeesTab.click();
    await subAdminEmployeesPage.deactivateEmployee(`sacrosstabnamea${tag}`);
  });

  test('rejects a Gate Employee mobile number already used by a Counter Employee', async ({
    subAdminEmployeesPage,
  }) => {
    const tag = uniqueLetters();
    const mobile = `9${String(Date.now()).slice(-9)}`;
    const name = `${env.TEST_DATA_PREFIX} SubAdmin CrossTab Mobile ${tag}`;

    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name,
      username: `sacrosstabmobilea${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Counter', name);

    await subAdminEmployeesPage.gateEmployeesTab.click();
    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin CrossTab Mobile Gate ${tag}`,
      username: `sacrosstabmobileb${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateMobileError(mobile);
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.counterEmployeesTab.click();
    await subAdminEmployeesPage.deactivateEmployee(`sacrosstabmobilea${tag}`);
  });
});

/**
 * DEF-009: confirmed FIXED on dev 2026-12-15, the SAME shared dialog as Super Admin (see
 * tests/super-admin/employees.spec.ts) — Name is stripped to empty and the required check blocks
 * submission, on both Counter and Gate.
 */
test.describe('Sub Admin employees — character-class validation (fixed on dev) @sub-admin @regression', () => {
  test('DEF-009: Name now rejects special-characters-only text', async ({
    page,
    subAdminEmployeesPage,
  }) => {
    const name = '!@#$%^&*()_';
    const username = `sacharclass${Date.now()}`;

    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({ name, username, password: 'QaAuto@12345' });
    await subAdminEmployeesPage.submitCreate();

    await expect(page.getByText('Name is required', { exact: true })).toBeVisible();
  });

  test('DEF-009: Name now rejects special-characters-only text (Gate dialog)', async ({
    page,
    subAdminEmployeesPage,
  }) => {
    const name = '!@#$%^&*()_';
    const username = `sagatecharclass${Date.now()}`;

    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.gateEmployeesTab.click();
    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({ name, username, password: 'QaAuto@12345' });
    await subAdminEmployeesPage.submitCreate();

    await expect(page.getByText('Name is required', { exact: true })).toBeVisible();
  });
});

test.describe('Sub Admin employees — positive @sub-admin @regression @write', () => {
  test('creates a Counter Employee end-to-end', async ({ subAdminEmployeesPage }) => {
    const tag = uniqueLetters();
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} SubAdmin Counter Positive ${tag}`;
    const username = `saautocounterpos${tag}`;

    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name,
      username,
      password: 'QaAuto@12345',
      mobile: `9${String(suffix).slice(-9)}`,
      email: `sa-auto-${suffix}@example.com`,
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Counter', name);
    await expect(subAdminEmployeesPage.table).toContainText(name);

    await subAdminEmployeesPage.deactivateEmployee(username);
  });

  test('creates a Gate Employee end-to-end', async ({ subAdminEmployeesPage }) => {
    const tag = uniqueLetters();
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} SubAdmin Gate Positive ${tag}`;
    const username = `saautogatepos${tag}`;

    await subAdminEmployeesPage.goto();
    await subAdminEmployeesPage.gateEmployeesTab.click();
    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name,
      username,
      password: 'QaAuto@12345',
      mobile: `8${String(suffix).slice(-9)}`,
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Gate', name);
    await expect(subAdminEmployeesPage.table).toContainText(name);

    await subAdminEmployeesPage.deactivateEmployee(username);
  });
});
