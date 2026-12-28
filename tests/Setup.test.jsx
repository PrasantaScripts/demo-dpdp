// First-run setup (2026-11-12): one deployed app = one organization.
//   - Not registered yet: every page shows "Set up your organization" (/register).
//   - Registered: /register goes to /login, and the app works as before.
//   - After registering: straight to the login page, with the admin's email filled in.
// The server side is T-SETUP-01 .. T-SETUP-07.
//
// T-SETUP-10 .. T-SETUP-16.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let registered;
vi.mock('../src/api/setup.api.js', () => ({
  getSetupStatus: vi.fn(async () => ({ registered })),
  registerOrganization: vi.fn(async (body) => ({ organization: { name: body.organization_name }, user: { email: body.admin.email } }))
}));
vi.mock('../src/api/auth.api.js', () => ({
  login: vi.fn(),
  fetchMe: vi.fn()
}));

const setupApi = await import('../src/api/setup.api.js');
const { store, clearSession } = await import('../src/app/store.js');
const { SetupGate } = await import('../src/app/SetupGate.jsx');
const { RegisterPage } = await import('../src/features/setup/RegisterPage.jsx');
const { LoginPage } = await import('../src/features/auth/LoginPage.jsx');
// The sign-in and setup pages carry the theme menu, as in main.jsx.
const { ThemeProvider } = await import('../src/components/theme/ThemeProvider.jsx');

let container;
let root;
// Where the app is, and a way to go somewhere, from inside the router.
let currentPath = '';
let navigateTo = null;
function LocationProbe() {
  currentPath = useLocation().pathname;
  navigateTo = useNavigate();
  return null;
}

async function settle() {
  for (let i = 0; i < 4; i += 1) await act(async () => { await Promise.resolve(); });
}

async function open(path) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  // The app's routes, as in app/router.jsx: SetupGate around every page.
  await act(async () => {
    root.render(
      <ThemeProvider>
      <Provider store={store}>
        <MemoryRouter initialEntries={[path]}>
          <LocationProbe />
          <Routes>
            <Route element={<SetupGate />}>
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/monitor" element={<div>the app</div>} />
              <Route path="*" element={<div>the app</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </Provider>
      </ThemeProvider>
    );
  });
  await settle();
}

const byLabel = (text) => {
  const label = [...document.querySelectorAll('label')].find((el) => el.textContent.trim() === text);
  return label ? document.getElementById(label.htmlFor) : null;
};
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function click(element) {
  await act(async () => { element.click(); });
  await settle();
}
async function fillForm() {
  await type(byLabel('Organization name'), 'Acme Retail');
  await type(byLabel('Legal name (Data Fiduciary)'), 'Acme Retail Pvt Ltd');
  await type(byLabel('Your name'), 'Asha Verma');
  await type(byLabel('Work email'), 'asha@acme.example');
  await type(byLabel('Password'), 'longenough1');
  await type(byLabel('Confirm password'), 'longenough1');
}

beforeEach(() => {
  vi.clearAllMocks();
  registered = false;
  store.dispatch(clearSession());
});
afterEach(async () => {
  await act(async () => { root?.unmount(); });
  document.body.innerHTML = '';
});

describe('First-run setup', () => {
  it('T-SETUP-10 not registered yet: every page, the login page too, shows the setup page', async () => {
    for (const path of ['/login', '/monitor', '/']) {
      await open(path);
      expect(currentPath).toBe('/register');
      expect(document.body.textContent).toContain('Set up your organization');
      await act(async () => { root.unmount(); });
      document.body.innerHTML = '';
    }
  });

  it('T-SETUP-11 registered: the setup page sends you to sign in; other pages work as before', async () => {
    registered = true;
    await open('/register');
    expect(currentPath).toBe('/login');
    expect(document.body.textContent).toContain('Sign in');
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';
    await open('/monitor');
    expect(currentPath).toBe('/monitor');
  });

  it('T-SETUP-12 registering sends the details, then goes straight to sign-in with the email filled in', async () => {
    await open('/register');
    expect(button('Register organization').disabled).toBe(true);
    await fillForm();
    await click(button('Register organization'));
    expect(setupApi.registerOrganization).toHaveBeenCalledWith({
      organization_name: 'Acme Retail',
      fiduciary_name: 'Acme Retail Pvt Ltd',
      admin: { name: 'Asha Verma', email: 'asha@acme.example', password: 'longenough1' }
    });
    expect(currentPath).toBe('/login');
    expect(document.body.textContent).toContain('Acme Retail is registered. Sign in with the admin account you just created.');
    expect(document.querySelector('input[type=email]').value).toBe('asha@acme.example');
    // …and the setup page is locked from now on.
    await act(async () => { navigateTo('/register'); });
    await settle();
    expect(currentPath).toBe('/login');
  });

  it('T-SETUP-13 the button waits for a valid password that matches its confirmation', async () => {
    await open('/register');
    await fillForm();
    await type(byLabel('Confirm password'), 'different99');
    expect(button('Register organization').disabled).toBe(true);
    expect(document.body.textContent).toContain('The passwords do not match');
    await type(byLabel('Password'), 'short');
    await type(byLabel('Confirm password'), 'short');
    expect(button('Register organization').disabled).toBe(true);
  });

  it('T-SETUP-14 someone else registered first: go to sign-in and say so', async () => {
    setupApi.registerOrganization.mockRejectedValueOnce({
      response: { status: 403, data: { error: { code: 'FORBIDDEN', message: 'This app is already registered' } } }
    });
    await open('/register');
    await fillForm();
    await click(button('Register organization'));
    expect(currentPath).toBe('/login');
    expect(document.body.textContent).toContain('This app is already registered. Sign in instead.');
  });

  it('T-SETUP-15 a refused form shows the reason and keeps what was typed', async () => {
    setupApi.registerOrganization.mockRejectedValueOnce({
      response: { status: 400, data: { error: { code: 'VALIDATION_ERROR', message: 'Invalid', details: [{ field: 'admin.email', message: 'Enter a valid email' }] } } }
    });
    await open('/register');
    await fillForm();
    await click(button('Register organization'));
    expect(document.querySelector('[role="alert"]').textContent).toBe('Enter a valid email');
    expect(byLabel('Organization name').value).toBe('Acme Retail');
    expect(currentPath).toBe('/register');
  });

  it('T-SETUP-16 the server cannot be reached: say so, and try again on request; no demo login is shown', async () => {
    setupApi.getSetupStatus.mockRejectedValueOnce(new Error('Network Error'));
    await open('/login');
    expect(document.body.textContent).toContain('Cannot reach the server');
    await click(button('Try again'));
    expect(currentPath).toBe('/register');

    registered = true;
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';
    await open('/login');
    expect(document.body.textContent).not.toContain('orgadmin@reddington.example');
    expect(document.body.textContent).not.toContain('Demo');
  });
});
