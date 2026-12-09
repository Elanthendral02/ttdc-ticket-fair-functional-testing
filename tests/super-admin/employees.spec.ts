import { test, expect } from '../../src/fixtures';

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
    await employeesPage.saveButton.click();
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
