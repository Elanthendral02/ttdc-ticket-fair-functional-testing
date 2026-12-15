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

test.describe('Employees @super-admin @smoke', () => {
  test.beforeEach(async ({ employeesPage }) => {
    await employeesPage.goto();
  });

  test('loads on the Counter Employees tab by default', async ({ employeesPage }) => {
    await employeesPage.expectLoaded();
    await employeesPage.sidebar.expectActiveSection('Employees');
    await expect(employeesPage.counterEmployeesTab).toHaveAttribute('aria-selected', 'true');
    await expect(employeesPage.table).toBeVisible();
  });

  test('switches to the Gate Employees tab @regression', async ({ employeesPage }) => {
    await employeesPage.gateEmployeesTab.click();
    await expect(employeesPage.gateEmployeesTab).toHaveAttribute('aria-selected', 'true');
    await expect(employeesPage.createGateEmployeeButton).toBeVisible();
  });

  test('requires name, username and a strong password for a new Counter Employee @regression', async ({
    employeesPage,
  }) => {
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.submitCreate();
    await employeesPage.expectRequiredFieldErrors();
  });

  test('cancel closes the Counter Employee dialog without creating @regression', async ({
    employeesPage,
  }) => {
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.cancelButton.click();
    await expect(employeesPage.saveButton).toBeHidden();
  });
});

/**
 * Format/uniqueness validation on the Create Counter Employee dialog — confirmed live, not
 * guessed. Mobile and Email are optional (no error when left empty, matching the smoke test
 * above), but ARE format-checked when a value is provided. Username, full Name and Mobile Number
 * must each be unique across every employee in the system (both Counter and Gate share the same
 * pool — confirmed via Create Event's own employee uniqueness tests). None of these reach the
 * list, so there's nothing to clean up.
 */
test.describe('Employees — negative: format and uniqueness @super-admin @regression', () => {
  test.beforeEach(async ({ employeesPage }) => {
    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
  });

  test('rejects an invalid Mobile Number format', async ({ employeesPage }) => {
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Neg Mobile ${Date.now()}`,
      username: `qanegmobile${Date.now()}`,
      password: 'QaAuto@12345',
      mobile: '12345', // 5 digits, not 10
    });
    await employeesPage.submitCreate();
    await employeesPage.expectInvalidMobileError();
    await expect(employeesPage.saveButton).toBeVisible();
  });

  test('rejects an invalid Email format', async ({ employeesPage }) => {
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Neg Email ${Date.now()}`,
      username: `qanegemail${Date.now()}`,
      password: 'QaAuto@12345',
      email: 'not-an-email',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectInvalidEmailError();
    await expect(employeesPage.saveButton).toBeVisible();
  });

  test('rejects a duplicate username', async ({ employeesPage }) => {
    const tag = uniqueLetters();
    const username = `qadupusername${tag}`;
    const nameA = `${env.TEST_DATA_PREFIX} Dup Username A ${tag}`;

    await employeesPage.fillCreateForm({
      name: nameA,
      username,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', nameA);

    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Dup Username B ${tag}`,
      username, // same username as the one just created above
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateUsernameError();
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(username);
  });

  test('rejects a duplicate full name', async ({ employeesPage }) => {
    const tag = uniqueLetters();
    const name = `${env.TEST_DATA_PREFIX} Dup Name ${tag}`;

    await employeesPage.fillCreateForm({
      name,
      username: `qadupnamea${tag}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', name);

    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name, // same full name as the one just created above
      username: `qadupnameb${tag}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateNameError(name);
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(`qadupnamea${tag}`);
  });

  test('rejects a duplicate mobile number', async ({ employeesPage }) => {
    const tag = uniqueLetters();
    const mobile = `9${String(Date.now()).slice(-9)}`;
    const nameA = `${env.TEST_DATA_PREFIX} Dup Mobile A ${tag}`;

    await employeesPage.fillCreateForm({
      name: nameA,
      username: `qadupmobilea${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', nameA);

    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Dup Mobile B ${tag}`,
      username: `qadupmobileb${tag}`,
      password: 'QaAuto@12345',
      mobile, // same mobile as the one just created above
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateMobileError(mobile);
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(`qadupmobilea${tag}`);
  });
});

/**
 * Same format/uniqueness checks as above, but driven through the Create GATE Employee dialog
 * instead of Counter — confirmed live this is the identical shared dialog component, but each
 * check is verified independently here rather than assumed, since it's a genuinely separate
 * button/dialog instance in the UI.
 */
test.describe('Employees — negative: Gate format and uniqueness @super-admin @regression', () => {
  test.beforeEach(async ({ employeesPage }) => {
    await employeesPage.goto();
    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
  });

  test('rejects an invalid Mobile Number format (Gate)', async ({ employeesPage }) => {
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Neg Gate Mobile ${Date.now()}`,
      username: `qaneggatemobile${Date.now()}`,
      password: 'QaAuto@12345',
      mobile: '12345', // 5 digits, not 10
    });
    await employeesPage.submitCreate();
    await employeesPage.expectInvalidMobileError();
    await expect(employeesPage.saveButton).toBeVisible();
  });

  test('rejects an invalid Email format (Gate)', async ({ employeesPage }) => {
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Neg Gate Email ${Date.now()}`,
      username: `qaneggateemail${Date.now()}`,
      password: 'QaAuto@12345',
      email: 'not-an-email',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectInvalidEmailError();
    await expect(employeesPage.saveButton).toBeVisible();
  });

  test('rejects a duplicate username (Gate)', async ({ employeesPage }) => {
    const tag = uniqueLetters();
    const username = `qagatedupusername${tag}`;
    const nameA = `${env.TEST_DATA_PREFIX} Gate Dup Username A ${tag}`;

    await employeesPage.fillCreateForm({
      name: nameA,
      username,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Gate', nameA);

    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Gate Dup Username B ${tag}`,
      username, // same username as the one just created above
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateUsernameError();
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(username);
  });

  test('rejects a duplicate full name (Gate)', async ({ employeesPage }) => {
    const tag = uniqueLetters();
    const name = `${env.TEST_DATA_PREFIX} Gate Dup Name ${tag}`;

    await employeesPage.fillCreateForm({
      name,
      username: `qagatedupnamea${tag}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Gate', name);

    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name, // same full name as the one just created above
      username: `qagatedupnameb${tag}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateNameError(name);
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(`qagatedupnamea${tag}`);
  });

  test('rejects a duplicate mobile number (Gate)', async ({ employeesPage }) => {
    const tag = uniqueLetters();
    const mobile = `8${String(Date.now()).slice(-9)}`;
    const nameA = `${env.TEST_DATA_PREFIX} Gate Dup Mobile A ${tag}`;

    await employeesPage.fillCreateForm({
      name: nameA,
      username: `qagatedupmobilea${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Gate', nameA);

    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Gate Dup Mobile B ${tag}`,
      username: `qagatedupmobileb${tag}`,
      password: 'QaAuto@12345',
      mobile, // same mobile as the one just created above
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateMobileError(mobile);
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(`qagatedupmobilea${tag}`);
  });
});

/**
 * Cross-tab uniqueness: Counter and Gate Employees share ONE pool for username/full-name/mobile
 * uniqueness, not two separate ones. Each test here creates a real Counter Employee, then
 * attempts a Gate Employee reusing one of its unique fields — confirmed live (with a fresh page
 * reload between checks, since toasts otherwise stack and can mislead) that all 3 are rejected
 * with the exact same messages as a same-tab duplicate.
 */
test.describe('Employees — negative: cross-tab uniqueness @super-admin @regression', () => {
  test('rejects a Gate Employee username already used by a Counter Employee', async ({
    employeesPage,
  }) => {
    const tag = uniqueLetters();
    const username = `qacrosstabuser${tag}`;
    const name = `${env.TEST_DATA_PREFIX} CrossTab Username ${tag}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name,
      username,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', name);

    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} CrossTab Username Gate ${tag}`,
      username, // same username as the Counter employee just created
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateUsernameError();
    await employeesPage.cancelButton.click();

    // The Counter employee to deactivate is on the Counter tab, not the Gate tab we're on now.
    await employeesPage.counterEmployeesTab.click();
    await employeesPage.deactivateEmployee(username);
  });

  test('rejects a Gate Employee full name already used by a Counter Employee', async ({
    employeesPage,
  }) => {
    const tag = uniqueLetters();
    const name = `${env.TEST_DATA_PREFIX} CrossTab Name ${tag}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name,
      username: `qacrosstabnamea${tag}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', name);

    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name, // same full name as the Counter employee just created
      username: `qacrosstabnameb${tag}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateNameError(name);
    await employeesPage.cancelButton.click();

    await employeesPage.counterEmployeesTab.click();
    await employeesPage.deactivateEmployee(`qacrosstabnamea${tag}`);
  });

  test('rejects a Gate Employee mobile number already used by a Counter Employee', async ({
    employeesPage,
  }) => {
    const tag = uniqueLetters();
    const mobile = `9${String(Date.now()).slice(-9)}`;
    const name = `${env.TEST_DATA_PREFIX} CrossTab Mobile ${tag}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name,
      username: `qacrosstabmobilea${tag}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', name);

    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} CrossTab Mobile Gate ${tag}`,
      username: `qacrosstabmobileb${tag}`,
      password: 'QaAuto@12345',
      mobile, // same mobile as the Counter employee just created
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateMobileError(mobile);
    await employeesPage.cancelButton.click();

    await employeesPage.counterEmployeesTab.click();
    await employeesPage.deactivateEmployee(`qacrosstabmobilea${tag}`);
  });
});

/**
 * DEF-009 (see docs/qa-reports/super-admin/defects.json — the frozen QA snapshot, where it's
 * still Open): confirmed FIXED on dev 2026-12-15. A symbols-only Name is stripped to empty by
 * the same character filter already documented for Sub Admin Name (DEF-007) and the Create Event
 * wizard's own employee form (DEF-005), which then trips the ordinary "Name is required" check —
 * blocking the submission on both the Counter and Gate dialogs.
 */
test.describe('Employees — character-class validation (fixed on dev) @super-admin @regression', () => {
  test('DEF-009: Name now rejects special-characters-only text', async ({
    page,
    employeesPage,
  }) => {
    const name = '!@#$%^&*()_';
    const username = `qacharclass${Date.now()}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({ name, username, password: 'QaAuto@12345' });
    await employeesPage.submitCreate();

    await expect(page.getByText('Name is required', { exact: true })).toBeVisible();
  });

  test('DEF-009: Name now rejects special-characters-only text (Gate dialog)', async ({
    page,
    employeesPage,
  }) => {
    const name = '!@#$%^&*()_';
    const username = `qagatecharclass${Date.now()}`;

    await employeesPage.goto();
    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({ name, username, password: 'QaAuto@12345' });
    await employeesPage.submitCreate();

    // Same fix reproduces on the Gate dialog — confirmed live, not assumed from the Counter result.
    await expect(page.getByText('Name is required', { exact: true })).toBeVisible();
  });
});

/**
 * Positive paths: both actually create a real (QA-AUTO-prefixed) employee and deactivate it
 * immediately after asserting success, so the QA environment doesn't accumulate test data —
 * Employees have no delete action, only Edit / Reset Password / Active toggle.
 */
test.describe('Employees — positive @super-admin @regression @write', () => {
  test('creates a Counter Employee end-to-end', async ({ employeesPage }) => {
    const tag = uniqueLetters();
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} Counter Positive ${tag}`;
    const username = `qaautocounterpos${tag}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name,
      username,
      password: 'QaAuto@12345',
      mobile: `9${String(suffix).slice(-9)}`,
      email: `qa-auto-${suffix}@example.com`,
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', name);
    await expect(employeesPage.table).toContainText(name);

    await employeesPage.deactivateEmployee(username);
  });

  test('creates a Gate Employee end-to-end', async ({ employeesPage }) => {
    const tag = uniqueLetters();
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} Gate Positive ${tag}`;
    const username = `qaautogatepos${tag}`;

    await employeesPage.goto();
    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name,
      username,
      password: 'QaAuto@12345',
      mobile: `8${String(suffix).slice(-9)}`,
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Gate', name);
    await expect(employeesPage.table).toContainText(name);

    await employeesPage.deactivateEmployee(username);
  });
});
