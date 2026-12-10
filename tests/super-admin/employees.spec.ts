import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';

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
    const suffix = Date.now();
    const username = `qadupusername${suffix}`;

    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Dup Username A ${suffix}`,
      username,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast(
      'Counter',
      `${env.TEST_DATA_PREFIX} Dup Username A ${suffix}`,
    );

    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Dup Username B ${suffix}`,
      username, // same username as the one just created above
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateUsernameError();
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(username);
  });

  test('rejects a duplicate full name', async ({ employeesPage }) => {
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} Dup Name ${suffix}`;

    await employeesPage.fillCreateForm({
      name,
      username: `qadupname1${suffix}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', name);

    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name, // same full name as the one just created above
      username: `qadupname2${suffix}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateNameError(name);
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(`qadupname1${suffix}`);
  });

  test('rejects a duplicate mobile number', async ({ employeesPage }) => {
    const suffix = Date.now();
    const mobile = `9${String(suffix).slice(-9)}`;

    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Dup Mobile A ${suffix}`,
      username: `qadupmobile1${suffix}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast(
      'Counter',
      `${env.TEST_DATA_PREFIX} Dup Mobile A ${suffix}`,
    );

    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Dup Mobile B ${suffix}`,
      username: `qadupmobile2${suffix}`,
      password: 'QaAuto@12345',
      mobile, // same mobile as the one just created above
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateMobileError(mobile);
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(`qadupmobile1${suffix}`);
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
    const suffix = Date.now();
    const username = `qagatedupusername${suffix}`;

    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Gate Dup Username A ${suffix}`,
      username,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast(
      'Gate',
      `${env.TEST_DATA_PREFIX} Gate Dup Username A ${suffix}`,
    );

    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Gate Dup Username B ${suffix}`,
      username, // same username as the one just created above
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateUsernameError();
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(username);
  });

  test('rejects a duplicate full name (Gate)', async ({ employeesPage }) => {
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} Gate Dup Name ${suffix}`;

    await employeesPage.fillCreateForm({
      name,
      username: `qagatedupname1${suffix}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Gate', name);

    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name, // same full name as the one just created above
      username: `qagatedupname2${suffix}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateNameError(name);
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(`qagatedupname1${suffix}`);
  });

  test('rejects a duplicate mobile number (Gate)', async ({ employeesPage }) => {
    const suffix = Date.now();
    const mobile = `8${String(suffix).slice(-9)}`;

    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Gate Dup Mobile A ${suffix}`,
      username: `qagatedupmobile1${suffix}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast(
      'Gate',
      `${env.TEST_DATA_PREFIX} Gate Dup Mobile A ${suffix}`,
    );

    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} Gate Dup Mobile B ${suffix}`,
      username: `qagatedupmobile2${suffix}`,
      password: 'QaAuto@12345',
      mobile, // same mobile as the one just created above
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateMobileError(mobile);
    await employeesPage.cancelButton.click();

    await employeesPage.deactivateEmployee(`qagatedupmobile1${suffix}`);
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
    const suffix = Date.now();
    const username = `qacrosstabuser${suffix}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} CrossTab Username ${suffix}`,
      username,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast(
      'Counter',
      `${env.TEST_DATA_PREFIX} CrossTab Username ${suffix}`,
    );

    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} CrossTab Username Gate ${suffix}`,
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
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} CrossTab Name ${suffix}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name,
      username: `qacrosstabname1${suffix}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast('Counter', name);

    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name, // same full name as the Counter employee just created
      username: `qacrosstabname2${suffix}`,
      password: 'QaAuto@12345',
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateNameError(name);
    await employeesPage.cancelButton.click();

    await employeesPage.counterEmployeesTab.click();
    await employeesPage.deactivateEmployee(`qacrosstabname1${suffix}`);
  });

  test('rejects a Gate Employee mobile number already used by a Counter Employee', async ({
    employeesPage,
  }) => {
    const suffix = Date.now();
    const mobile = `9${String(suffix).slice(-9)}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} CrossTab Mobile ${suffix}`,
      username: `qacrosstabmobile1${suffix}`,
      password: 'QaAuto@12345',
      mobile,
    });
    await employeesPage.submitCreate();
    await employeesPage.expectCreatedToast(
      'Counter',
      `${env.TEST_DATA_PREFIX} CrossTab Mobile ${suffix}`,
    );

    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} CrossTab Mobile Gate ${suffix}`,
      username: `qacrosstabmobile2${suffix}`,
      password: 'QaAuto@12345',
      mobile, // same mobile as the Counter employee just created
    });
    await employeesPage.submitCreate();
    await employeesPage.expectDuplicateMobileError(mobile);
    await employeesPage.cancelButton.click();

    await employeesPage.counterEmployeesTab.click();
    await employeesPage.deactivateEmployee(`qacrosstabmobile1${suffix}`);
  });
});

/**
 * Known defect (DEF-009, see docs/qa-reports/super-admin/defects.json): Name accepts
 * special-characters-only text with no validation — same character-class gap already confirmed
 * on Create Event's Event Name/Venue/City (DEF-004), Employee names via the wizard (DEF-005),
 * Ticket Category Name (DEF-006) and Sub Admin Name (DEF-007). This test locks in the CURRENT
 * (buggy) behaviour on purpose: if the app ever adds the missing validation, it will start
 * failing — that's the signal to update/close DEF-009, not a regression to "fix" by changing the
 * assertion.
 */
test.describe('Employees — known defects @super-admin @regression', () => {
  test('DEF-009: Name accepts special-characters-only text', async ({ employeesPage }) => {
    // Full-name uniqueness is enforced (see above), so a fixed string would permanently collide
    // with itself across runs — mix in digits (zero letters still, so the defect is proven the
    // same way) to keep it unique per run.
    const name = `!@#$%^&*()_${Date.now()}`;
    const username = `qacharclass${Date.now()}`;

    await employeesPage.goto();
    await employeesPage.createCounterEmployeeButton.click();
    await employeesPage.fillCreateForm({ name, username, password: 'QaAuto@12345' });
    await employeesPage.submitCreate();

    // No validation error — the dialog accepts it and the employee is created as-is.
    await employeesPage.expectCreatedToast('Counter', name);

    await employeesPage.deactivateEmployee(username);
  });

  test('DEF-009: Name accepts special-characters-only text (Gate dialog)', async ({
    employeesPage,
  }) => {
    const name = `!@#$%^&*()_${Date.now()}`;
    const username = `qagatecharclass${Date.now()}`;

    await employeesPage.goto();
    await employeesPage.gateEmployeesTab.click();
    await employeesPage.createGateEmployeeButton.click();
    await employeesPage.fillCreateForm({ name, username, password: 'QaAuto@12345' });
    await employeesPage.submitCreate();

    // Same gap reproduces on the Gate dialog — confirmed live, not assumed from the Counter result.
    await employeesPage.expectCreatedToast('Gate', name);

    await employeesPage.deactivateEmployee(username);
  });
});

/**
 * Positive paths: both actually create a real (QA-AUTO-prefixed) employee and deactivate it
 * immediately after asserting success, so the QA environment doesn't accumulate test data —
 * Employees have no delete action, only Edit / Reset Password / Active toggle.
 */
test.describe('Employees — positive @super-admin @regression @write', () => {
  test('creates a Counter Employee end-to-end', async ({ employeesPage }) => {
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} Counter Positive ${suffix}`;
    const username = `qaautocounterpos${suffix}`;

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
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} Gate Positive ${suffix}`;
    const username = `qaautogatepos${suffix}`;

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
