import { test, expect } from '../../src/fixtures';

test.describe('Sub Admins @super-admin @smoke', () => {
  test.beforeEach(async ({ subAdminsPage }) => {
    await subAdminsPage.goto();
  });

  test('loads the list', async ({ subAdminsPage }) => {
    await subAdminsPage.expectLoaded();
    await subAdminsPage.sidebar.expectActiveSection('Sub Admins');
    await expect(subAdminsPage.table).toBeVisible();
  });

  test('filters the list by search term @regression', async ({ subAdminsPage }) => {
    await subAdminsPage.searchFor('zzz-no-such-sub-admin-zzz');
    await expect(subAdminsPage.table).toContainText(/no sub admins/i);
  });

  test('requires name and username before creating @regression', async ({ subAdminsPage }) => {
    await subAdminsPage.openCreateDialog();
    await subAdminsPage.createSubmitButton.click();
    await subAdminsPage.expectRequiredFieldErrors();
  });

  test('cancel closes the dialog without creating @regression', async ({ subAdminsPage }) => {
    await subAdminsPage.openCreateDialog();
    await subAdminsPage.cancelButton.click();
    await expect(subAdminsPage.dialogHeading).toBeHidden();
  });
});
