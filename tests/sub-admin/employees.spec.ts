import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';

/**
 * Sub Admin's own `/sub/employees` — identical component to Super Admin's own `/sa/employees`.
 * This account's Access grid grants Counter Employees and Gate staff View+Add+Edit, so the
 * create flow applies equally; scoped to the essentials (smoke, required fields, one format
 * check, one duplicate check, one positive creation per tab) rather than Super Admin's full
 * 21-test depth, since that level of validation coverage is already established there and this
 * is the same shared dialog component.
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

test.describe('Sub Admin employees — negative and positive @sub-admin @regression @write', () => {
  test.beforeEach(async ({ subAdminEmployeesPage }) => {
    await subAdminEmployeesPage.goto();
  });

  test('rejects an invalid Mobile Number format on a new Counter Employee', async ({
    subAdminEmployeesPage,
  }) => {
    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Neg Mobile ${Date.now()}`,
      username: `subadminnegmobile${Date.now()}`,
      password: 'QaAuto@12345',
      mobile: '12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectInvalidMobileError();
    await expect(subAdminEmployeesPage.saveButton).toBeVisible();
  });

  test('rejects a duplicate username on a new Counter Employee', async ({
    subAdminEmployeesPage,
  }) => {
    const suffix = Date.now();
    const username = `subadmindupusername${suffix}`;

    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Dup Username A ${suffix}`,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast(
      'Counter',
      `${env.TEST_DATA_PREFIX} SubAdmin Dup Username A ${suffix}`,
    );

    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({
      name: `${env.TEST_DATA_PREFIX} SubAdmin Dup Username B ${suffix}`,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectDuplicateUsernameError();
    await subAdminEmployeesPage.cancelButton.click();

    await subAdminEmployeesPage.deactivateEmployee(username);
  });

  test('creates a Counter Employee end-to-end', async ({ subAdminEmployeesPage }) => {
    const suffix = Date.now();
    const username = `subadmincounterpos${suffix}`;
    const name = `${env.TEST_DATA_PREFIX} SubAdmin Counter Positive ${suffix}`;

    await subAdminEmployeesPage.createCounterEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({ name, username, password: 'QaAuto@12345' });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Counter', name);

    await subAdminEmployeesPage.deactivateEmployee(username);
  });

  test('creates a Gate Employee end-to-end', async ({ subAdminEmployeesPage }) => {
    const suffix = Date.now();
    const username = `subadmingatepos${suffix}`;
    const name = `${env.TEST_DATA_PREFIX} SubAdmin Gate Positive ${suffix}`;

    await subAdminEmployeesPage.gateEmployeesTab.click();
    await subAdminEmployeesPage.createGateEmployeeButton.click();
    await subAdminEmployeesPage.fillCreateForm({ name, username, password: 'QaAuto@12345' });
    await subAdminEmployeesPage.submitCreate();
    await subAdminEmployeesPage.expectCreatedToast('Gate', name);

    await subAdminEmployeesPage.deactivateEmployee(username);
  });
});
