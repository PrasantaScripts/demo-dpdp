// Opens every route, tab, detail panel and dialog of the built demo with the
// demo data, and walks the five demo stories from start to end.
import { test, expect } from '@playwright/test';
import { signIn, open, expectClean, expectNoProblems, watchProblems } from './helpers.js';

const MAIN_ROUTES = [
  '/monitor', '/dsar', '/consent', '/screens', '/notices', '/notices/policies', '/vault', '/vendors', '/ropa', '/clauses', '/rca', '/profile'
];
const SETTINGS_TABS = [
  'analysis-runs', 'organization', 'applications', 'users', 'api-keys', 'webhooks',
  'audit', 'ai-usage', 'retention', 'sdk-guide', 'appearance', 'about'
];
const HELP_PAGES = ['', '/getting-started', '/glossary', '/shortcuts', '/whats-new', '/about'];
const GUIDES = [
  'read-monitor', 'handle-a-dsar', 'design-a-consent-screen', 'review-a-vendor', 'write-a-notice',
  'keep-ropa-current', 'map-clauses', 'trace-a-violation', 'set-up-your-organisation'
];

test.describe('every screen renders with the demo data', () => {
  test('main screens, settings tabs and help pages, for each application', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    const applications = ['Bazaarika Store', 'Bazaarika Rewards', 'Bazaarika Seller Hub'];
    for (const application of applications) {
      // Pick the application in the sidebar switcher.
      await open(page, '/monitor');
      await page.getByRole('button', { name: /Switch application/ }).first().click();
      await page.getByRole('menuitem', { name: new RegExp(application) }).click();
      await page.waitForTimeout(800);
      for (const route of MAIN_ROUTES) {
        await open(page, route);
        await expectClean(page, `${application} ${route}`);
      }
    }
    for (const tab of SETTINGS_TABS) {
      await open(page, `/settings/${tab}`);
      await expectClean(page, `settings ${tab}`);
    }
    for (const help of HELP_PAGES) {
      await open(page, `/help${help}`);
      await expectClean(page, `help${help}`);
    }
    for (const guide of GUIDES) {
      await open(page, `/help/guides/${guide}`);
      await expectClean(page, `guide ${guide}`);
    }
    expectNoProblems(problems, 'screens');
  });

  test('the login screen is filled in and every sign-in enters the app', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await expectClean(page, 'monitor after sign-in');
    // Signing out returns to the login screen; signing in again works.
    await page.getByRole('button', { name: /Meera Kapoor/ }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await page.locator('#login-password').fill('anything at all');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.locator('[data-greeting]')).toBeVisible();
    // A refresh keeps you signed in and on the same page.
    await open(page, '/vendors');
    await page.reload();
    await page.waitForTimeout(1500);
    await expect(page).toHaveURL(/#\/vendors/);
    await expectClean(page, 'vendors after reload');
    expectNoProblems(problems, 'sign-in');
  });
});

test.describe('every detail panel and tab renders', () => {
  test('DSAR requests: every request and its three tabs', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    const codes = ['DSAR-2026-118', 'DSAR-2026-127', 'DSAR-2026-129', 'DSAR-2026-138', 'DSAR-2026-141', 'DSAR-2026-109', 'DSAR-2026-112', 'DSAR-2026-104'];
    for (const code of codes) {
      await open(page, `/dsar?view=all&sel=${code}`);
      await expect(page.getByText(code).first()).toBeVisible();
      for (const tab of ['Request', 'Data located', 'Response']) {
        await page.getByRole('tab', { name: new RegExp(`^${tab}`) }).click();
        if (tab === 'Request') await expect(page.getByRole('heading', { name: 'What they asked for' })).toBeVisible();
        await expectClean(page, `${code} ${tab}`);
      }
    }
    expectNoProblems(problems, 'dsar details');
  });

  test('Vendors, RoPA records and Root cause incidents with every tab', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    for (let number = 1; number <= 6; number += 1) {
      const code = `VND-00${number}`;
      await open(page, `/vendors?view=all&sel=${code}`);
      await expect(page.getByText(code).first()).toBeVisible();
      await expectClean(page, code);
    }
    for (let number = 1; number <= 6; number += 1) {
      const id = `ROPA-00${number}`;
      await open(page, `/ropa?sel=${id}`);
      await expect(page.getByText(id).first()).toBeVisible();
      await expectClean(page, id);
    }
    for (const id of ['INC-2026-001', 'INC-2026-002', 'INC-2026-003', 'INC-2026-016', 'INC-2026-017', 'INC-2026-018', 'INC-2026-036', 'INC-2026-038', 'INC-2026-039', 'INC-2026-042', 'INC-2026-043']) {
      await open(page, `/rca?sel=${id}`);
      for (const tab of ['Overview', 'Lineage', 'PII & principals', 'Activity', 'Related']) {
        await page.getByRole('tab', { name: new RegExp(`^${tab.replace('&', '\\&')}`) }).click();
        await page.waitForTimeout(300);
        await expectClean(page, `${id} ${tab}`);
      }
    }
    expectNoProblems(problems, 'vendor, ropa and rca details');
  });

  test('Monitor violation sheets, notices, clauses, consent designer and screens', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    for (const id of ['V-2026-014', 'V-2026-015', 'V-2026-016', 'V-2026-017', 'V-2026-018', 'V-2026-019', 'V-2026-036', 'V-2026-038', 'V-2026-039', 'V-2026-042', 'V-2026-043']) {
      await open(page, `/monitor?sel=${id}`);
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectClean(page, `violation ${id}`, '[role="dialog"]');
    }
    for (const row of ['gap:graph:festive_offers', 'notice:db:notice-signup', 'notice:db:notice-delivery', 'notice:db:notice-payments', 'notice:db:notice-recommendations', 'notice:db:notice-support']) {
      await open(page, `/notices?view=all&sel=${row}`);
      await expectClean(page, `notice ${row}`);
    }
    await open(page, '/notices?view=all&sel=notice:db:notice-delivery');
    await page.getByRole('button', { name: 'Preview notice' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectClean(page, 'notice preview', '[role="dialog"]');
    await page.keyboard.press('Escape');

    await open(page, '/clauses');
    await page.getByText('Notice must describe how to complain to the Data Protection Board of India.').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectClean(page, 'clause sheet', '[role="dialog"]');
    await page.keyboard.press('Escape');

    for (const screen of ['screen-signup', 'screen-checkout', 'screen-festive']) {
      for (const step of ['purposes', 'notice', 'branding', 'review']) {
        await open(page, `/consent?screen=${screen}&step=${step}`);
        await expectClean(page, `${screen} ${step}`);
      }
    }
    await open(page, '/screens');
    await page.getByRole('cell', { name: 'SCR-001' }).first().click();
    await page.waitForTimeout(600);
    await expectClean(page, 'screens detail');
    expectNoProblems(problems, 'other details');
  });
});

test.describe('consent screens, policies and the consent vault', () => {
  test('the designer shows the banner, its preference centre, the documents and the launcher', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await open(page, '/consent?screen=screen-signup&step=branding');
    await expect(page.getByLabel('Show the launcher on every page')).toBeChecked();
    await expect(page.getByText('Cookie policy · Published v1')).toBeVisible();
    const states = page.getByTestId('preview-states');
    await states.getByText('Launcher', { exact: true }).click();
    await expect(page.locator('[data-launcher-preview]').first()).toBeVisible();
    await states.getByText('Manage preferences', { exact: true }).click();
    await page.getByRole('button', { name: 'Cookie policy' }).first().click();
    await expect(page.getByText(/A cookie is a small file/).first()).toBeVisible();
    expectNoProblems(problems, 'designer');
  });

  test('policies: read a published text, fill in the terms, draft and publish a cookie policy', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await open(page, '/notices');
    await page.getByRole('link', { name: 'Policies & legal' }).click();
    const cookies = page.locator('[data-policy-card="cookies"]');
    await cookies.getByRole('button', { name: 'View published text' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'हिन्दी' }).click();
    await expect(page.getByRole('dialog')).toContainText('कुकी एक छोटी फ़ाइल है');
    await page.keyboard.press('Escape');

    // A new cookie, a new draft, its translations, and version 2.
    await cookies.getByRole('button', { name: 'Add a cookie' }).click();
    await cookies.getByLabel('Cookie 6 name').fill('bz_theme');
    await cookies.getByLabel('Cookie 6 set by').fill('Bazaarika');
    await cookies.getByLabel('Cookie 6 purpose').fill('Remembers your language');
    await cookies.getByLabel('Cookie 6 lasts').fill('1 year');
    await cookies.getByRole('button', { name: 'Generate a draft with AI' }).click();
    await expect(cookies.getByLabel('Text (English)')).toHaveValue(/bz_theme/, { timeout: 10000 });
    await cookies.getByRole('button', { name: 'Translate' }).click();
    await expect(cookies.getByText('Also in Bengali, Hindi')).toBeVisible();
    await cookies.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(cookies.getByText('Published v2')).toBeVisible();

    // Seller Hub's terms cannot be published while a blank is left.
    await page.getByRole('button', { name: /Switch application/ }).first().click();
    await page.getByRole('menuitem', { name: /Seller Hub/ }).click();
    const terms = page.locator('[data-policy-card="terms"]');
    await expect(terms.getByText(/Fill in the template blanks first/)).toBeVisible();
    await expect(terms.getByRole('button', { name: 'Publish', exact: true })).toBeDisabled();
    await expect(page.getByText('GST and TDS reporting').first()).toBeVisible();
    expectNoProblems(problems, 'policies');
  });

  test('consent vault: open a person, download the receipt, record a withdrawal', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Consent vault' }).click();
    await page.getByRole('searchbox').or(page.getByLabel('Find a principal by name, email or ID')).first().fill('Kavita');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Kavita Reddy/ }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download receipt' }).click();
    expect((await downloadPromise).suggestedFilename()).toBe('consent-receipt-cust-12210.txt');
    await page.getByRole('dialog').getByLabel('Withdrawn', { exact: true }).click();
    await page.getByRole('dialog').getByLabel('Note').fill('Withdrew by phone');
    await page.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Decision recorded')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('cell', { name: 'admin' })).toBeVisible();
    expectNoProblems(problems, 'vault');
  });
});

test.describe('every dialog opens with sensible content', () => {
  test('desk dialogs, settings dialogs and the shell menus', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    const dialogs = [
      ['/dsar', 'Log new request'],
      ['/vendors', 'Add vendor'],
      ['/notices', 'New notice'],
      ['/notices', /Generate notices/],
      ['/rca', 'Export'],
      ['/settings/applications', 'Create application'],
      ['/settings/users', 'Add user'],
      ['/settings/users', 'New role'],
      ['/settings/api-keys', 'Create key'],
      ['/settings/webhooks', 'Create endpoint']
    ];
    for (const [route, label] of dialogs) {
      await test.step(`${route} → ${label}`, async () => {
        await open(page, route);
        await page.getByRole('button', { name: label }).first().click();
        await expect(page.locator('[role="dialog"], [role="alertdialog"]').first()).toBeVisible();
        await page.waitForTimeout(500);
        await expectClean(page, `${route} ${label}`, '[role="dialog"], [role="alertdialog"]');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
      });
    }
    // Command palette, keyboard shortcuts, help menu and About.
    await open(page, '/monitor');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('Sandesa');
    await expect(page.getByRole('dialog')).toContainText('Sandesa Reach');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Help' }).click();
    await page.getByRole('menuitem', { name: /About/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectClean(page, 'about dialog', '[role="dialog"]');
    await page.keyboard.press('Escape');
    expectNoProblems(problems, 'dialogs');
  });

  test('Export downloads a file', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await open(page, '/rca');
    await page.getByRole('button', { name: 'Export' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('dialog').getByRole('button', { name: /^Export/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^violations-bazaarika-store-.*\.csv$/);
    expectNoProblems(problems, 'export');
  });
});

test.describe('the five stories can be followed from start to end', () => {
  test('story 1: data leaves without consent → Root cause shows the broken step and the fix', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await page.getByRole('row', { name: /CRM enrolment happens before consent is recorded/ }).click();
    await expect(page.getByRole('dialog')).toContainText('Consent check absent on this edge');
    await page.getByRole('button', { name: 'Open root-cause analysis' }).click();
    await expect(page).toHaveURL(/#\/rca\?q=V-7f3a9c/);
    await expect(page.getByText('INC-2026-001').first()).toBeVisible();
    await page.getByRole('tab', { name: /^Lineage/ }).click();
    await expect(page.getByText('Consent check absent on this edge').first()).toBeVisible();
    // "Open larger" is above the graph, on screen without scrolling.
    await expect(page.getByRole('button', { name: 'Open larger' })).toBeInViewport();
    await page.getByRole('tab', { name: /^Activity/ }).click();
    await expect(page.getByText(/Move enrollInCrm\(\) behind a consent-ledger check/)).toBeVisible();
    expectNoProblems(problems, 'story 1');
  });

  test('story 2: a request is late → data located, draft reply, answer it', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /DSAR desk/ }).click();
    await page.getByRole('radio', { name: /Overdue/ }).or(page.getByRole('button', { name: /^Overdue/ })).first().click();
    await page.getByRole('row', { name: /Shruti Deshpande/ }).click();
    await page.getByRole('tab', { name: /^Data located/ }).click();
    await expect(page.getByText('Festive sale campaign').first()).toBeVisible();
    await page.getByRole('tab', { name: /^Response/ }).click();
    await expect(page.getByText(/We are sorry that this reply is late/)).toBeVisible();
    await page.getByRole('button', { name: 'Send & mark responded' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Send & mark responded' }).click();
    await expect(page.getByText(/responded/i).first()).toBeVisible();
    // The sidebar badge drops from 5 to 4.
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /DSAR desk/ })).toContainText('4', { timeout: 35000 });
    expectNoProblems(problems, 'story 2');
  });

  test('story 3: a vendor has no contract → it links to the story 1 violation', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await page.getByRole('link', { name: '1 vendor without a contract' }).click();
    await page.getByRole('row', { name: /Sandesa Reach/ }).first().click();
    await expect(page.getByText('No processing contract on file').first()).toBeVisible();
    await page.getByRole('link', { name: 'V-7f3a9c' }).click();
    await expect(page).toHaveURL(/#\/rca\?q=V-7f3a9c/);
    await expect(page.getByText('INC-2026-001').first()).toBeVisible();
    expectNoProblems(problems, 'story 3');
  });

  test('story 4: a notice is missing something → restore the improved version and publish it', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await open(page, '/notices?view=all&sel=notice:db:notice-delivery');
    await expect(page.getByText('No mention of the Data Protection Board of India.').first()).toBeVisible();
    await page.getByRole('button', { name: 'Preview notice' }).click();
    await page.getByRole('button', { name: 'Edit body' }).click();
    await page.getByRole('button', { name: 'Restore original' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Restore original' }).click();
    await expect(page.getByText(/All required checks pass/)).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Approve & publish|Publish/ }).first().click();
    await expect(page.getByText('All checks pass').first()).toBeVisible({ timeout: 15000 });
    await open(page, '/monitor');
    await expect(page.getByText('3/3').first()).toBeVisible();
    expectNoProblems(problems, 'story 4');
  });

  test('story 5: things are improving → analysis runs show falling violations', async ({ page }) => {
    const problems = watchProblems(page);
    await signIn(page);
    await open(page, '/settings/analysis-runs');
    // The oldest Store run, then the live one: each run's sheet lists what it found.
    await page.getByRole('row', { name: /run-store-0101/ }).click();
    await expect(page.getByRole('dialog')).toContainText('22 open violations');
    await expect(page.getByRole('dialog')).toContainText('55% compliance score');
    await page.keyboard.press('Escape');
    await page.getByRole('row', { name: /run-store-0612/ }).click();
    await expect(page.getByRole('dialog')).toContainText('11 open violations');
    await expect(page.getByRole('dialog')).toContainText('75% compliance score');
    expectNoProblems(problems, 'story 5');
  });
});
