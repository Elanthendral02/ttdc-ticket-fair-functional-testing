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

  test('requires name, username and password before creating @regression', async ({
    subAdminsPage,
  }) => {
    await subAdminsPage.openCreateDialog();
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectRequiredFieldErrors();
  });

  test('cancel closes the dialog without creating @regression', async ({ subAdminsPage }) => {
    await subAdminsPage.openCreateDialog();
    await subAdminsPage.cancelButton.click();
    await expect(subAdminsPage.dialogHeading).toBeHidden();
  });
});

/**
 * Format/uniqueness validation on the Create Sub Admin dialog — confirmed live, not guessed.
 * Mobile and Email are optional (no error when left empty, matching the smoke test above), but
 * ARE format-checked when a value is provided. Username and full Name must each be unique across
 * every sub admin in the system. None of these reach the list, so there's nothing to clean up.
 */
test.describe('Sub Admins — negative: format and uniqueness @super-admin @regression', () => {
  test.beforeEach(async ({ subAdminsPage }) => {
    await subAdminsPage.goto();
    await subAdminsPage.openCreateDialog();
  });

  test('rejects an invalid Mobile Number format', async ({ subAdminsPage }) => {
    await subAdminsPage.fillAccountDetails({
      name: `${env.TEST_DATA_PREFIX} Neg Mobile ${Date.now()}`,
      username: `qanegmobile${Date.now()}`,
      password: 'QaAuto@12345',
      mobile: '12345', // 5 digits, not 10
    });
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectInvalidMobileError();
    await expect(subAdminsPage.dialogHeading).toBeVisible();
  });

  test('rejects an invalid Email format', async ({ subAdminsPage }) => {
    await subAdminsPage.fillAccountDetails({
      name: `${env.TEST_DATA_PREFIX} Neg Email ${Date.now()}`,
      username: `qanegemail${Date.now()}`,
      password: 'QaAuto@12345',
      email: 'not-an-email',
    });
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectInvalidEmailError();
    await expect(subAdminsPage.dialogHeading).toBeVisible();
  });

  test('rejects a duplicate username', async ({ subAdminsPage, page }) => {
    const tag = uniqueLetters();
    const username = `qadupusername${tag}`;
    const nameA = `${env.TEST_DATA_PREFIX} Dup Username A ${tag}`;

    // Create the first one for real so the 2nd attempt has a genuine duplicate to collide with.
    // Left on the dialog's own default Access template — confirmed live 2026-12-15 that creating
    // with zero access is no longer allowed (see the rewritten "requires at least one Access
    // permission" test below), so this no longer clears it first.
    await subAdminsPage.fillAccountDetails({
      name: nameA,
      username,
      password: 'QaAuto@12345',
    });
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectCreatedToast();

    await subAdminsPage.openCreateDialog();
    await subAdminsPage.fillAccountDetails({
      name: `${env.TEST_DATA_PREFIX} Dup Username B ${tag}`,
      username, // same username as the one just created above
      password: 'QaAuto@12345',
    });
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectDuplicateUsernameError();
    await subAdminsPage.cancelButton.click();

    // Clean up the one that DID get created.
    await subAdminsPage.deactivateSubAdmin(nameA);
    await expect(page).toHaveURL(/\/sa\/sub-admins$/);
  });

  test('rejects a duplicate full name', async ({ subAdminsPage, page }) => {
    const tag = uniqueLetters();
    const name = `${env.TEST_DATA_PREFIX} Dup Name ${tag}`;

    await subAdminsPage.fillAccountDetails({
      name,
      username: `qadupnamea${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectCreatedToast();

    await subAdminsPage.openCreateDialog();
    await subAdminsPage.fillAccountDetails({
      name, // same full name as the one just created above
      username: `qadupnameb${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminsPage.submitCreate();
    await subAdminsPage.expectDuplicateNameError(name);
    await subAdminsPage.cancelButton.click();

    await subAdminsPage.deactivateSubAdmin(name);
    await expect(page).toHaveURL(/\/sa\/sub-admins$/);
  });
});

/**
 * DEF-007 (see docs/qa-reports/super-admin/defects.json — the frozen QA snapshot, where it's
 * still Open): confirmed FIXED on dev 2026-12-15, same underlying character-class gap already
 * closed on Create Event's Event Name/Venue/City (DEF-004), Employee names (DEF-005) and Ticket
 * Category Name (DEF-006) — see DEF-009 (Employees) for the sibling fix on this dialog's
 * counterpart.
 */
test.describe('Sub Admins — character-class validation (fixed on dev) @super-admin @regression', () => {
  test('DEF-007: Name now rejects special-characters-only text', async ({
    subAdminsPage,
    page,
  }) => {
    // Confirmed live on dev 2026-12-15: a symbols-only Name is stripped to empty by the same
    // character filter documented in docs/Manual-Test-Data.md, which then trips the ordinary
    // "Name is required" check — blocking the submission (a blunter mechanism than a dedicated
    // message, but it does block it). Previously silently accepted as-is (still true on QA).
    const name = '!@#$%^&*()_';
    await subAdminsPage.goto();
    await subAdminsPage.openCreateDialog();
    await subAdminsPage.fillAccountDetails({
      name,
      username: `qacharclass${Date.now()}`,
      password: 'QaAuto@12345',
    });
    await subAdminsPage.clearAllAccess();
    await subAdminsPage.submitCreate();

    await expect(page.getByText('Name is required', { exact: true })).toBeVisible();
  });
});

/**
 * The Access grid's View/Add/Edit checkboxes enforce a dependency in both directions — confirmed
 * live: unchecking View also clears Add/Edit on that row, and checking Add or Edit while View is
 * off turns View back on. This is correct, sensible behaviour (you can't Add/Edit a screen you
 * can't View) — these tests lock it in as a regression guard, not a defect.
 */
test.describe('Sub Admins — Access grid dependency @super-admin @regression', () => {
  test.beforeEach(async ({ subAdminsPage }) => {
    await subAdminsPage.goto();
    await subAdminsPage.openCreateDialog();
  });

  test('unchecking View also clears Add and Edit on that screen', async ({ subAdminsPage }) => {
    // The dialog's default template has Events pre-checked for View+Add+Edit.
    expect(await subAdminsPage.isAccessChecked('Events', 'View')).toBe(true);
    expect(await subAdminsPage.isAccessChecked('Events', 'Add')).toBe(true);
    expect(await subAdminsPage.isAccessChecked('Events', 'Edit')).toBe(true);

    await subAdminsPage.setAccess('Events', 'View', false);

    expect(await subAdminsPage.isAccessChecked('Events', 'View')).toBe(false);
    expect(await subAdminsPage.isAccessChecked('Events', 'Add')).toBe(false);
    expect(await subAdminsPage.isAccessChecked('Events', 'Edit')).toBe(false);
  });

  test('checking Add while View is off turns View back on', async ({ subAdminsPage }) => {
    await subAdminsPage.setAccess('Events', 'View', false); // also clears Add/Edit (see test above)
    await subAdminsPage.setAccess('Events', 'Add', true);

    expect(await subAdminsPage.isAccessChecked('Events', 'View')).toBe(true);
    expect(await subAdminsPage.isAccessChecked('Events', 'Add')).toBe(true);
  });

  test('DEF-008: "Select all" bulk-toggles every permission in the grid', async ({
    subAdminsPage,
  }) => {
    // Confirmed fixed on dev 2026-12-15 — a bulk control now exists (dialog opens with every
    // checkbox already ticked from the default template, so the first click clears all 19).
    await expect(subAdminsPage.selectAllAccessCheckbox).toBeChecked();
    await subAdminsPage.selectAllAccessCheckbox.click();
    expect(await subAdminsPage.isAccessChecked('Events', 'View')).toBe(false);
    expect(await subAdminsPage.isAccessChecked('Events', 'Edit')).toBe(false);

    await subAdminsPage.selectAllAccessCheckbox.click();
    await expect(subAdminsPage.selectAllAccessCheckbox).toBeChecked();
    expect(await subAdminsPage.isAccessChecked('Events', 'View')).toBe(true);
    expect(await subAdminsPage.isAccessChecked('Events', 'Edit')).toBe(true);
  });
});

/**
 * Positive paths: both actually create a real (QA-AUTO-prefixed) sub admin and deactivate it
 * immediately after asserting success, so the QA environment doesn't accumulate test data —
 * Sub Admins have no delete action, only Active/Inactive (same as Employees).
 */
test.describe('Sub Admins — positive @super-admin @regression @write', () => {
  test('creates a sub admin with custom access and zero access alike', async ({
    subAdminsPage,
    page,
  }) => {
    const tag = uniqueLetters();
    const suffix = Date.now();
    const name = `${env.TEST_DATA_PREFIX} Sub Admin Complete ${tag}`;

    await subAdminsPage.goto();
    await subAdminsPage.openCreateDialog();
    await subAdminsPage.fillAccountDetails({
      name,
      username: `qaautosubadmin${tag}`.slice(-80),
      password: 'QaAuto@12345',
      mobile: `9${String(suffix).slice(-9)}`,
      email: `qa-auto-${suffix}@example.com`,
    });

    // Customize the default template: drop Ticket Categories entirely, add GST Report Edit is
    // not available (View-only row), so instead turn off Gate staff's Add/Edit, keeping View.
    await subAdminsPage.setAccess('Ticket Categories', 'View', false);
    await subAdminsPage.setAccess('Gate staff', 'Add', false);
    await subAdminsPage.setAccess('Gate staff', 'Edit', false);

    await subAdminsPage.submitCreate();
    await subAdminsPage.expectCreatedToast();

    await expect(subAdminsPage.table).toContainText(name);

    await subAdminsPage.deactivateSubAdmin(name);
    await expect(page).toHaveURL(/\/sa\/sub-admins$/);
  });

  test('requires at least one Access permission before creating', async ({
    subAdminsPage,
    page,
  }) => {
    const tag = uniqueLetters();

    // Confirmed live 2026-12-15: creating with zero access is now BLOCKED — previously allowed
    // (the dialog's own subtitle says access can be changed later via the "Access" button, which
    // used to make a zero-permission starting point valid). Nothing gets created, so no cleanup.
    await subAdminsPage.goto();
    await subAdminsPage.openCreateDialog();
    await subAdminsPage.fillAccountDetails({
      name: `${env.TEST_DATA_PREFIX} Sub Admin Zero Access ${tag}`,
      username: `qaautozeroaccess${tag}`,
      password: 'QaAuto@12345',
    });
    await subAdminsPage.clearAllAccess();
    await subAdminsPage.submitCreate();

    await expect(page.getByText('Tick at least one screen this Sub Admin can open.')).toBeVisible();
    await expect(subAdminsPage.dialogHeading).toBeVisible();
  });
});
