// Settings → SDK guide: the developer guide for the JavaScript and PHP SDKs.
//
// The guide is for a customer's developer, who does not have our tenant's
// data. So it must read nothing from the logged-in tenant, use placeholders
// only, and explain each key in a comment next to it.
//
// T-GUIDE-01 .. T-GUIDE-06.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// If the page ever starts calling the API again, these make the test fail.
const apiCalled = vi.fn();
vi.mock('../src/api/client.js', () => ({
  apiClient: { get: (...args) => { apiCalled(...args); return Promise.resolve({ data: {} }); } }
}));

const { SdkGuideTab } = await import('../src/features/settings/SdkGuideTab.jsx');

let container;
let root;
const copied = [];

async function render() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => { root.render(<SdkGuideTab />); });
}

const text = () => container.textContent;
const codeBlocks = () => [...container.querySelectorAll('pre')].map((el) => el.textContent).join('\n');
const button = (needle) => [...container.querySelectorAll('button')].find((el) => el.textContent.trim() === needle);

async function click(element) {
  await act(async () => { element.click(); });
}

beforeEach(() => {
  apiCalled.mockClear();
  copied.length = 0;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(async (value) => { copied.push(value); }) }
  });
});
afterEach(async () => {
  await act(async () => { root?.unmount(); });
  container?.remove();
});

describe('Settings → SDK guide', () => {
  it('T-GUIDE-01 is the same for every customer: placeholders only, no tenant data, no API calls', async () => {
    await render();
    await click(button('PHP'));
    await click(button('JavaScript'));

    expect(apiCalled).not.toHaveBeenCalled();
    const code = codeBlocks();
    expect(code).toContain('https://cmp.example.com');
    expect(code).toContain('YOUR_SDK_KEY');
    expect(code).toContain("'marketing_emails'");
    // Nothing from a development machine or a test tenant.
    expect(text()).not.toContain('localhost');
    expect(text()).not.toContain('dpdp_live_');
  });

  it('T-GUIDE-02 the JavaScript guide covers load, identify, check, change and logout', async () => {
    await render();

    const code = codeBlocks();
    expect(code).toContain('<script src="https://cmp.example.com/sdk/v1/consent-sdk.min.js"></script>');
    expect(code).toContain("apiKey: 'YOUR_SDK_KEY'");
    expect(code).toContain('DpdpConsent.identify(');
    expect(code).toContain("DpdpConsent.showScreen({ displayId: 'SCR-001' })");
    expect(code).toContain("DpdpConsent.hasConsent('marketing_emails')");
    expect(code).toContain('DpdpConsent.showPreferenceCenter()');
    expect(code).toContain('DpdpConsent.reset()');
    expect(code).not.toContain('<?php');
  });

  it('T-GUIDE-07 says hasConsent() works only after identify() has finished — once, not twice', async () => {
    await render();

    const sentence = 'Call it after identify() from step 2 has finished: before that it is always false.';
    expect(text()).toContain(sentence);
    expect(text().split('after identify()').length - 1).toBe(1);
  });

  it('T-GUIDE-08 "update your page when the user answers" is a tip, not a step', async () => {
    await render();

    const stepTitles = [...container.querySelectorAll('ol > li')].map((li) => li.querySelector('div > div')?.textContent);
    expect(stepTitles).toEqual([
      'Add the SDK to your page',
      'Tell the SDK who logged in',
      'Check consent before you use their data',
      'Let users change their mind',
      'Clear it on logout'
    ]);
    expect(text()).toContain('Update your page when the user answers');
    expect(codeBlocks()).toContain("window.addEventListener('dpdpconsent:saved', async () => {");
  });

  it('T-GUIDE-09 has no "When something does not work" table', async () => {
    await render();
    await click(button('PHP'));

    expect(text()).not.toContain('When something does not work');
    expect(container.querySelector('table')).toBeNull();
  });

  it('T-GUIDE-03 switching to PHP shows the PHP steps', async () => {
    await render();
    await click(button('PHP'));

    const code = codeBlocks();
    expect(code).toContain('curl -o dpdp-consent.php https://cmp.example.com/sdk/v1/dpdp-consent.php');
    expect(code).toContain("require __DIR__ . '/dpdp-consent.php';");
    // The same placeholder as "Before you start" — no environment variable
    // to forget (an unset one would stop every page with a fatal error).
    expect(code).toContain("'apiKey'  => 'YOUR_SDK_KEY'");
    expect(code).not.toContain('getenv(');
    expect(code).toContain("'baseUrl' => 'https://cmp.example.com'");
    expect(code).toContain("$consent->widgetTags((string) $user->id, [], ['screenId' => 'SCR-001'])");
    expect(code).toContain("$consent->hasConsent((string) $user->id, 'marketing_emails')");
    expect(code).not.toContain('<script src=');
  });

  it('T-GUIDE-04 a two-line comment says what the SDK key is for, in both guides', async () => {
    const what = '// Your SDK key: tells the consent manager which application this is.';
    await render();
    expect(codeBlocks()).toContain(what);
    expect(codeBlocks()).toContain('// Safe in a web page: it can only read your screens and save answers.');

    await click(button('PHP'));
    expect(codeBlocks()).toContain(what);
    expect(codeBlocks()).toContain('// Not a secret: the consent screen (step 3) puts it in the web page.');
  });

  it('T-GUIDE-11 both guides name the screen to show, and say why — in the code only', async () => {
    // Without a name the SDK opens whichever screen is still unanswered, so a
    // second screen would pop up right after sign-up.
    const why = '// Without it, the SDK opens whichever screen is still unanswered.';
    const what = "// 'SCR-001' is the ID of the screen to show here (for example sign-up).";
    await render();
    expect(codeBlocks()).toContain(what);
    expect(codeBlocks()).toContain(why);
    expect(text().split('whichever screen is still unanswered').length - 1).toBe(1);

    await click(button('PHP'));
    expect(codeBlocks()).toContain(what);
    expect(codeBlocks()).toContain(why);
    expect(text().split('whichever screen is still unanswered').length - 1).toBe(1);
  });

  it('T-GUIDE-12 no second screen, a plain My consents button, and the empty [] explained', async () => {
    await render();
    // The checkout-screen tip is gone: a purpose on two screens can lose consent.
    expect(text()).not.toContain('Ask at a particular moment');
    expect(text()).not.toContain('SCR-002');
    // "My consents" is a ready-to-paste button, not an undefined variable.
    expect(codeBlocks()).toContain('<button type="button" onclick="DpdpConsent.showPreferenceCenter()">');
    expect(codeBlocks()).not.toContain('myConsentsLink');

    await click(button('PHP'));
    expect(codeBlocks()).toContain("// [] is the user's optional email and name, e.g. ['email' => $user->email].");
  });

  it('T-GUIDE-10 PHP: after a save the page reloads and refresh() fetches the new answer, except after "Not now"', async () => {
    await render();
    await click(button('PHP'));

    expect(text()).toContain('Use the new answer straight away');
    const code = codeBlocks();
    expect(code).toContain("if (isset($_GET['consent_saved'])) {");
    expect(code).toContain('$consent->refresh((string) $user->id);');
    expect(code).toContain("window.addEventListener('dpdpconsent:saved', (event) => {");
    expect(code).toContain("if (event.detail.action === 'decline') return;");
  });

  it('T-GUIDE-05 comments explain the purpose key and the user id, in both guides', async () => {
    await render();
    expect(codeBlocks()).toContain("// 'marketing_emails' is a purpose key: the name of one reason you use");
    expect(codeBlocks()).toContain('Your own ID for this user. Their answers are saved against it.');

    await click(button('PHP'));
    expect(codeBlocks()).toContain("// 'marketing_emails' is a purpose key: the name of one reason you use");
    expect(codeBlocks()).toContain('$user->id is your own ID for this user. Their answers are saved against it.');
  });

  it('T-GUIDE-06 lists what to get first, and Copy copies exactly the code shown', async () => {
    await render();

    expect(text()).toContain('Before you start, get these from your consent manager admin');
    expect(text()).toContain('Your consent manager address');
    expect(text()).toContain('An SDK key for your application');
    expect(text()).toContain('The ID of the consent banner to show at sign-up');
    expect(text()).toContain('The purpose keys your privacy team set up');

    const firstCopy = [...container.querySelectorAll('button')].find((el) => el.textContent.includes('Copy'));
    await click(firstCopy);
    expect(copied).toHaveLength(1);
    expect(copied[0]).toBe(container.querySelector('pre').textContent);
  });
});

// The guide as rewritten on 2026-11-13: dark code, what happens after the
// screen opens, a new user and a returning one, the withdrawal path, and a
// reference that cannot drift from the SDKs.
describe('Settings → SDK guide — after the screen opens', () => {
  it('T-GUIDE-13 code is on a dark block, coloured, and Copy still copies exactly what is shown', async () => {
    const { highlight } = await import('../src/features/settings/codeHighlight.js');
    const { JAVASCRIPT_GUIDE, PHP_GUIDE } = await import('../src/features/settings/sdkGuideSamples.js');
    // The colouring only splits the text: every sample joins back unchanged.
    for (const guide of [JAVASCRIPT_GUIDE, PHP_GUIDE]) {
      for (const sample of [...guide.steps, ...guide.scenarios, ...guide.tips].filter((s) => s.code)) {
        expect(highlight(sample.code, sample.lang).map((p) => p.text).join('')).toBe(sample.code);
      }
    }
    // A URL in quotes is a string, not a comment; an apostrophe in a comment stays in it.
    expect(highlight('<script src="https://cmp.example.com/x.js"></script>', 'html').map((p) => p.kind)).not.toContain('comment');
    expect(highlight("// [] is the user's optional email", 'php')).toEqual([{ text: "// [] is the user's optional email", kind: 'comment' }]);
    expect(highlight('# a note', 'shell')).toEqual([{ text: '# a note', kind: 'comment' }]);

    await render();
    const blocks = [...container.querySelectorAll('pre')];
    expect(blocks.length).toBeGreaterThan(5);
    expect(blocks.every((pre) => pre.closest('[data-code-block]'))).toBe(true);
    expect(container.querySelector('[data-code-block] [data-token="comment"]')).not.toBeNull();
    expect(container.querySelector('[data-code-block] [data-token="string"]')).not.toBeNull();
  });

  it('T-GUIDE-14 shows the journey from identify to an answer, the three statuses, and when it asks again', async () => {
    await render();
    for (const stage of ['Your code says who the user is', 'The consent manager decides whether to ask',
      'The user answers', 'The answer is saved', 'Your code finds out']) {
      expect(text()).toContain(stage);
    }
    for (const status of ['accepted', 'declined', 'withdrawn']) expect(text()).toContain(status);
    expect(text()).toContain('"Not now" closes the screen and saves them all as declined');
    expect(text()).toContain('The user closed it with "Not now" last time.');
    expect(text()).toContain('the promise showScreen() returned resolves with the user\'s answers');

    await click(button('PHP'));
    expect(text()).toContain('Your code finds out');
    expect(text()).toContain('as soon as it calls refresh() (step 5), and within 60 seconds without it');
  });

  it('T-GUIDE-15 tells a new user from a returning one, in both guides', async () => {
    await render();
    expect(text()).toContain('A new user signs up');
    expect(text()).toContain('Has this user answered before?');
    expect(codeBlocks()).toContain('if (result.user === null) {');
    expect(codeBlocks()).toContain("const answers = await DpdpConsent.showScreen({ displayId: 'SCR-001' });");

    await click(button('PHP'));
    expect(codeBlocks()).toContain('$answers = $consent->consent($userId);');
    expect(codeBlocks()).toContain('$pending = $consent->screenToShow($userId);');
  });

  it('T-GUIDE-16 the withdrawal path: My consents needs a published preference centre, and nothing calls your server', async () => {
    await render();
    expect(text()).toContain('It opens your Preference center screen, so your team has to publish one first.');
    expect(text()).toContain('The consent manager does not call your server');
    expect(codeBlocks()).toContain("if (event.detail.action !== 'withdraw') return;");

    await click(button('PHP'));
    expect(text()).toContain('It opens your Preference center screen, so your team has to publish one first.');
    expect(text()).toContain('The consent manager does not call your server');
    expect(codeBlocks()).toContain("$result = $consent->withdraw($userId, $screen, ['marketing_emails']);");
  });

  it('T-GUIDE-17 "Not now" is described as saving declines, never as saving nothing', async () => {
    await render();
    await click(button('PHP'));
    expect(codeBlocks()).not.toContain('"Not now" changes nothing');
    expect(codeBlocks()).toContain('// "Not now" saves every purpose as declined, which never turns consent');
  });

  it('T-GUIDE-18 the reference lists only calls the SDKs really have', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    // The SDK sources are read relative to this file, so the test runs from
    // any checkout folder on any machine. (__dirname, not import.meta.url:
    // under jsdom import.meta.url is not a file: URL.)
    const repoRoot = path.resolve(__dirname, '..', '..');
    const { DpdpConsent } = await import('@dpdp/consent-sdk/src/index.js');
    const { JAVASCRIPT_GUIDE, PHP_GUIDE } = await import('../src/features/settings/sdkGuideSamples.js');

    for (const entry of JAVASCRIPT_GUIDE.reference) {
      const method = entry.name.match(/^DpdpConsent\.(\w+)\(/)?.[1];
      if (method) expect(typeof DpdpConsent[method]).toBe('function');
    }
    const consentSource = fs.readFileSync(path.join(repoRoot, 'sdk', 'js-sdk', 'src', 'consent.js'), 'utf8');
    expect(consentSource).toContain("new CustomEvent('dpdpconsent:saved'");
    // The detail the guide documents: action, screen_display_id and
    // current_consent (built once and also given to init({ onConsentChange })).
    expect(consentSource).toContain('({ action, screen_display_id: screen.display_id, current_consent:');

    const phpSource = fs.readFileSync(path.join(repoRoot, 'sdk', 'php-sdk', 'src', 'DpdpConsent.php'), 'utf8');
    const phpMethods = ['widgetTags', 'hasConsent', 'consent', 'screenToShow', 'screens', 'refresh', 'submit', 'withdraw', 'decline', 'lastError'];
    const named = PHP_GUIDE.reference.map((entry) => entry.name).join(' ');
    for (const method of phpMethods) {
      expect(named).toContain(method);
      expect(phpSource).toContain(`public function ${method}(`);
    }
  });

  // Two widget types and the launcher (owner, 2026-12-22): the guide explains
  // the round button, how to turn it off or move it, and no longer mentions
  // the embedded form's container.
  it('T-GUIDE-20 the launcher is explained, with how to turn it off or move it; the embedded form is gone', async () => {
    await render();
    expect(text()).toContain('a round button in the corner of every page');
    expect(codeBlocks()).toContain('launcher: false');
    expect(codeBlocks()).toContain("launcher: { position: 'bottom-left' }");
    expect(text()).toContain('DpdpConsent.showBanner({ language })');
    expect(text()).toContain('DpdpConsent.init({ apiKey, defaultLanguage, launcher })');
    // The embedded form and its container went with the modal.
    expect(text()).not.toContain('Embedded form');
    expect(codeBlocks()).not.toContain('container:');
    expect(codeBlocks()).not.toContain('consent-slot');

    await click(button('PHP'));
    expect(text()).toContain('a round button in the corner of every page');
  });

  it('T-GUIDE-19 any other backend can check consent with one call', async () => {
    await render();
    expect(text()).toContain('Check consent from your server');
    expect(codeBlocks()).toContain('curl "https://cmp.example.com/sdk/v1/screens?external_user_id=USER_ID&languages=en"');
    expect(codeBlocks()).toContain('-H "X-Api-Key: YOUR_SDK_KEY"');
  });
});
