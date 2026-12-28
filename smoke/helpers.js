// Shared steps for the smoke test: open the built file, sign in, watch for
// problems and check what is on screen.
import { expect } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DEMO_FILE = pathToFileURL(path.resolve(here, '../dist/index.html')).href;

// Text that must never appear on a screen.
const BAD_TEXT = ['undefined', 'NaN', 'Invalid date', 'Invalid Date', 'This page failed to render', '[object Object]'];

/**
 * Collects console errors, page errors and any request that would leave the
 * page. React Router's warning about the blocker on hash jumps comes from the
 * test moving by URL, not from the app, so it is ignored.
 */
export function watchProblems(page) {
  const problems = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console error: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith('file:') && !url.startsWith('data:') && !url.startsWith('blob:')) {
      problems.push(`outside request: ${url}`);
    }
  });
  return problems;
}

export async function signIn(page) {
  await page.goto(`${DEMO_FILE}#/login`);
  await expect(page.getByLabel('Email')).toHaveValue(/@example\.com$/);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('[data-greeting]')).toBeVisible({ timeout: 15000 });
  // The first-run tour pops up once after sign-in; close it so it covers nothing.
  await page.keyboard.press('Escape');
}

/** Opens a route (e.g. "/dsar?view=all") and waits for the page to settle. */
export async function open(page, route) {
  await page.goto(`${DEMO_FILE}#${route}`);
  await page.waitForTimeout(900);
  await expect(page.locator('main [data-monitor-loading], main .animate-pulse').first()).toHaveCount(0, { timeout: 10000 }).catch(() => {});
}

/** The page has content and none of the bad words. */
export async function expectClean(page, where, scope = 'body') {
  const text = await page.locator(scope).first().innerText();
  expect(text.trim().length, `${where}: blank screen`).toBeGreaterThan(40);
  for (const bad of BAD_TEXT) {
    expect(text.includes(bad), `${where}: shows "${bad}"`).toBe(false);
  }
}

export function expectNoProblems(problems, where) {
  expect(problems, `${where}: ${problems.join('\n')}`).toEqual([]);
}
