// The sign-in form's new presentation (docs/SCREEN_SPECS.md §12): show / hide
// password, the Caps Lock hint and the double-submit guard. The auth calls
// and their order are unchanged; TC-AUTH-01..09 cover them end to end.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

vi.mock('../../../src/api/auth.api.js', () => ({
  login: vi.fn(),
  fetchMe: vi.fn()
}));

const authApi = await import('../../../src/api/auth.api.js');
const { store, clearSession } = await import('../../../src/app/store.js');
const { LoginPage } = await import('../../../src/features/auth/LoginPage.jsx');
const { ThemeProvider } = await import('../../../src/components/theme/ThemeProvider.jsx');
const { WELCOME_FLAG_KEY } = await import('../../../src/lib/welcomeFlag.js');

function renderLogin() {
  return render(
    <ThemeProvider>
      <Provider store={store}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<div>the app</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    </ThemeProvider>
  );
}

const passwordInput = () => document.getElementById('login-password');
const emailInput = () => screen.getByLabelText('Email');

function fill(email, password) {
  fireEvent.change(emailInput(), { target: { value: email } });
  fireEvent.change(passwordInput(), { target: { value: password } });
}

/** A held promise, so the test decides when the server answers. */
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
  store.dispatch(clearSession());
  window.sessionStorage.clear();
});
afterEach(cleanup);

describe('LoginPage form', () => {
  it('TC-AUTH-04 the show / hide toggle switches the field and reports aria-pressed', () => {
    renderLogin();
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(passwordInput().getAttribute('type')).toBe('password');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(passwordInput().getAttribute('type')).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(toggle);
    expect(passwordInput().getAttribute('type')).toBe('password');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
  });

  it('TC-AUTH-04 the Caps Lock hint appears under the password and goes away again', () => {
    renderLogin();
    expect(screen.queryByText('Caps Lock is on')).toBeNull();
    fireEvent.keyDown(passwordInput(), { key: 'A', modifierCapsLock: true });
    expect(screen.getByText('Caps Lock is on')).toBeTruthy();
    expect(passwordInput().getAttribute('aria-describedby')).toBe('login-caps-lock');
    fireEvent.keyUp(passwordInput(), { key: 'a', modifierCapsLock: false });
    expect(screen.queryByText('Caps Lock is on')).toBeNull();
    expect(passwordInput().hasAttribute('aria-describedby')).toBe(false);
  });

  it('TC-AUTH-03 a second submit while signing in sends nothing; the button shows loading', async () => {
    const held = deferred();
    authApi.login.mockReturnValueOnce(held.promise);
    renderLogin();
    fill('asha.verma@example.in', 'a-good-password-1');
    const form = passwordInput().closest('form');
    // Enter twice in a row, before React has re-rendered.
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    expect(authApi.login).toHaveBeenCalledTimes(1);
    const busyButton = screen.getByRole('button', { name: 'Signing in…' });
    expect(busyButton.disabled).toBe(true);
    fireEvent.click(busyButton);
    expect(authApi.login).toHaveBeenCalledTimes(1);

    await act(async () => { held.reject({ response: { status: 401, data: { error: { code: 'UNAUTHENTICATED', message: 'Invalid credentials' } } } }); });
    // Free again after the answer: the next submit goes out.
    expect(screen.getByRole('button', { name: 'Sign in' }).disabled).toBe(false);
    authApi.login.mockRejectedValueOnce({ response: { status: 401, data: { error: { code: 'UNAUTHENTICATED' } } } });
    await act(async () => { fireEvent.submit(form); });
    expect(authApi.login).toHaveBeenCalledTimes(2);
  });

  it('TC-AUTH-02 errors: generic text, "Account disabled", other FORBIDDEN messages verbatim', async () => {
    renderLogin();
    fill('asha.verma@example.in', 'wrong-password-1');
    const form = passwordInput().closest('form');

    authApi.login.mockRejectedValueOnce({ response: { status: 401, data: { error: { code: 'UNAUTHENTICATED', message: 'Invalid credentials' } } } });
    await act(async () => { fireEvent.submit(form); });
    expect(screen.getByRole('alert').textContent).toBe('Email or password is incorrect');

    authApi.login.mockRejectedValueOnce({ response: { status: 403, data: { error: { code: 'FORBIDDEN', message: 'User disabled' } } } });
    await act(async () => { fireEvent.submit(form); });
    expect(screen.getByRole('alert').textContent).toBe('Account disabled');

    authApi.login.mockRejectedValueOnce({ response: { status: 403, data: { error: { code: 'FORBIDDEN', message: 'Ask your admin to set a password for you' } } } });
    await act(async () => { fireEvent.submit(form); });
    expect(screen.getByRole('alert').textContent).toBe('Ask your admin to set a password for you');

    authApi.login.mockRejectedValueOnce(new Error('Network Error'));
    await act(async () => { fireEvent.submit(form); });
    expect(screen.getByRole('alert').textContent).toBe('Email or password is incorrect');
    // A failed sign-in never asks for the welcome moment.
    expect(window.sessionStorage.getItem(WELCOME_FLAG_KEY)).toBeNull();
  });

  it('TC-AUTH-01 a sign-in calls login then /auth/me, goes to "/" and asks for the welcome moment', async () => {
    const user = { id: 'u-org', name: 'Asha Verma', email: 'asha.verma@example.in' };
    authApi.login.mockResolvedValueOnce({ access_token: 'a', refresh_token: 'r', user });
    authApi.fetchMe.mockResolvedValueOnce({ user, organization: { id: 'org-1', name: 'Example Retail Pvt Ltd' } });
    renderLogin();
    fill('asha.verma@example.in', 'a-good-password-1');
    await act(async () => { fireEvent.submit(passwordInput().closest('form')); });
    expect(authApi.login).toHaveBeenCalledWith({ email: 'asha.verma@example.in', password: 'a-good-password-1' });
    expect(authApi.fetchMe).toHaveBeenCalledTimes(1);
    expect(authApi.login.mock.invocationCallOrder[0]).toBeLessThan(authApi.fetchMe.mock.invocationCallOrder[0]);
    expect(screen.getByText('the app')).toBeTruthy();
    expect(window.sessionStorage.getItem(WELCOME_FLAG_KEY)).toBe('pending');
  });

  it('TC-AUTH-08 the page itself calls nothing and shows only bundled copy', () => {
    renderLogin();
    expect(authApi.login).not.toHaveBeenCalled();
    expect(authApi.fetchMe).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in to DPDP Service Desk' })).toBeTruthy();
    expect(screen.getByText('Forgot your password? Contact your administrator.')).toBeTruthy();
    // No organisation name is configured in tests, so no "Deployed for" line.
    expect(screen.queryByText(/Deployed for/)).toBeNull();
  });
});
