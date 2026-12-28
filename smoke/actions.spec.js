// Presses the main action buttons and checks each one answers with the app's
// own feedback (a toast, a dialog or a changed record), never an error page.
import { test, expect } from '@playwright/test';
import { signIn, open, expectClean, expectNoProblems, watchProblems } from './helpers.js';

function toast(page) {
  return page.locator('[data-sonner-toast]').last();
}

test('desk actions: log a request, add a vendor, try to activate a contract', async ({ page }) => {
  const problems = watchProblems(page);
  await signIn(page);

  await open(page, '/dsar');
  await page.getByRole('button', { name: 'Log new request' }).click();
  await page.locator('#dsar-principal-name').fill('Rohit Kulkarni');
  await page.getByRole('button', { name: 'Log request' }).click();
  await expect(toast(page)).toContainText('DSAR-2026-142');
  await expect(page.getByText('Rohit Kulkarni').first()).toBeVisible();

  await open(page, '/vendors');
  await page.getByRole('button', { name: 'Add vendor' }).first().click();
  await page.locator('#vendor-name').fill('Chitra Print Partners');
  await page.getByRole('dialog').getByRole('button', { name: 'Add vendor' }).click();
  await expect(toast(page)).toContainText('VND-011');

  // No clause of Sandesa Reach's contract is in place, so activation is refused
  // with the list of what is missing — as the real desk does.
  await open(page, '/vendors?view=all&sel=VND-001');
  await page.getByRole('button', { name: 'Mark contract active' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Mark contract active' }).click();
  await expect(toast(page)).toContainText(/Data Processing Agreement executed/);
  // The confirm dialog stays open after a refusal; close it.
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Generate DPA draft' }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Generate DPA draft' }).click();
  await expect(toast(page)).toBeVisible();
  expectNoProblems(problems, 'desk actions');
});

test('root cause actions: triage, evidence link, and Monitor follows the triage', async ({ page }) => {
  const problems = watchProblems(page);
  await signIn(page);
  await open(page, '/rca?sel=INC-2026-018');
  await page.getByRole('radio', { name: 'Resolved' }).or(page.getByRole('button', { name: 'Resolved' })).first().click();
  await page.getByRole('button', { name: 'Save triage' }).click();
  await expect(toast(page)).toContainText('INC-2026-018');

  await page.locator('[data-attachment-link-form] input').first().fill('Retention job fix');
  await page.locator('[data-attachment-link-form] input[type="url"]').fill('https://tickets.bazaarika.example/RET-42');
  await page.locator('[data-attachment-link-form]').getByRole('button', { name: 'Add link' }).click();
  await expect(toast(page)).toContainText('Link added');
  await expect(page.getByText('Retention job fix').first()).toBeVisible();

  // A resolved incident is no longer an open violation on Monitor.
  await open(page, '/monitor');
  await expect(page.locator('[data-metric="violations"]')).toContainText('10');
  await expect(page.locator('[data-metric="score"]')).toContainText('77');
  expectNoProblems(problems, 'root cause actions');
});

test('notice and settings actions: generate a notice, create a key, copy the breach letter', async ({ page }) => {
  const problems = watchProblems(page);
  await signIn(page);

  await open(page, '/notices');
  await page.getByRole('button', { name: /Generate notices \(1\)/ }).click();
  await page.getByRole('button', { name: 'Generate 1 notice' }).click();
  await expect(page.getByRole('row', { name: /Festive offers notice/ })).toBeVisible({ timeout: 20000 });
  await open(page, '/monitor');
  await expect(page.getByText('1 activity without a notice')).toHaveCount(0);

  await open(page, '/settings/api-keys');
  await page.getByRole('button', { name: 'Create key' }).first().click();
  await page.locator('#key-name').fill('Store mobile SDK');
  await page.getByRole('dialog').getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('dialog')).toContainText('DEMO_ONLY');
  await page.keyboard.press('Escape');

  await open(page, '/monitor');
  await page.getByRole('button', { name: 'Copy template' }).click();
  await expect(toast(page)).toContainText('Template copied');
  await expectClean(page, 'monitor after actions');
  expectNoProblems(problems, 'notice and settings actions');
});
