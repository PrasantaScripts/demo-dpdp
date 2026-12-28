// "My profile": opened from the user menu in the header. Every signed-in
// user can change their own name and password there.
//
// T-PROFILE-09 .. T-PROFILE-14 (the server side is T-PROFILE-01 .. 08).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { Provider } from 'react-redux';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const navigate = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useOutletContext: () => ({ setMeta: () => {} }),
  // The unsaved-changes guard; no navigation happens in these tests.
  useBlocker: () => ({ state: 'unblocked', proceed: () => {}, reset: () => {} })
}));
vi.mock('../src/hooks/useGraphMeta.js', () => ({ useGraphMeta: () => null }));
// Radix menus stall in jsdom (see tests/support/simpleDropdownMenu.jsx); the
// real menu is covered by the Playwright suite.
vi.mock('../src/components/primitives/dropdown-menu.jsx', () => import('./support/simpleDropdownMenu.jsx'));
// The header's shared dialogs are not under test here.
vi.mock('../src/components/layout/shellDialogs.jsx', () => ({
  useShellDialogs: () => ({ openSearch: () => {}, openPageHelp: () => {}, openShortcuts: () => {}, openAbout: () => {} })
}));
vi.mock('../src/api/auth.api.js', () => ({
  logout: vi.fn(async () => true),
  updateMyProfile: vi.fn(async ({ name }) => ({ user: { ...SIGNED_IN_USER, name } })),
  changeMyPassword: vi.fn(async () => ({ access_token: 'new-access', refresh_token: 'new-refresh' }))
}));

const SIGNED_IN_USER = {
  id: 'u1',
  email: 'asha@reddington.example',
  name: 'Asha Verma',
  status: 'active',
  roles: [{ role: 'AppAdmin', application_id: 'app-1' }]
};

const authApi = await import('../src/api/auth.api.js');
const { store, setSession, clearSession, setAppList } = await import('../src/app/store.js');
const { Header } = await import('../src/components/layout/Header.jsx');
const { ThemeProvider } = await import('../src/components/theme/ThemeProvider.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

// The header bar (the old top bar's replacement), with what it needs around it.
function TopBar({ meta }) {
  return <ThemeProvider><TooltipProvider><Header title={meta?.title || ''} description="" /></TooltipProvider></ThemeProvider>;
}
const ACCOUNT_MENU = 'button[aria-label$="account menu"]';
const { ProfilePage } = await import('../src/features/profile/ProfilePage.jsx');
// The app shell's toaster, so the page's toasts appear in the document.
const { Toaster } = await import('../src/components/primitives/sonner.jsx');

let container;
let root;

async function render(element) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<Provider store={store}><ThemeProvider>{element}<Toaster /></ThemeProvider></Provider>);
  });
}

const byLabel = (text) => {
  const label = [...container.querySelectorAll('label')].find((el) => el.textContent.trim() === text);
  return label ? document.getElementById(label.htmlFor) : null;
};
const button = (text) => [...container.querySelectorAll('button')].find((el) => el.textContent.trim() === text);

async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function click(element) {
  await act(async () => { element.click(); });
}

beforeEach(() => {
  vi.clearAllMocks();
  store.dispatch(clearSession());
  store.dispatch(setSession({
    access_token: 'old-access',
    refresh_token: 'old-refresh',
    user: SIGNED_IN_USER,
    organization: { id: 'o1', name: 'Reddington Retail' }
  }));
  store.dispatch(setAppList([{ id: 'app-1', name: 'Electronics market' }]));
});
afterEach(async () => {
  await act(async () => { root?.unmount(); });
  document.body.innerHTML = '';
});

describe('My profile', () => {
  it('T-PROFILE-09 the name in the header opens a menu offering "My profile", which opens /profile', async () => {
    await render(<TopBar meta={{ title: 'Monitor' }} />);

    await click(container.querySelector(ACCOUNT_MENU));
    const item = [...document.querySelectorAll('[role="menuitem"]')].find((el) => el.textContent.includes('My profile'));
    expect(item).toBeTruthy();

    await click(item);
    expect(navigate).toHaveBeenCalledWith('/profile');
    // The menu closes after choosing an item.
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it('T-PROFILE-10 shows who you are, the name to edit, and email and organization locked', async () => {
    await render(<ProfilePage />);

    // Header: name, email, and each role — a role tied to one application names it.
    expect(container.querySelector('h2').textContent).toBe('Asha Verma');
    expect(container.textContent).toContain('Application Admin · Electronics market');
    expect(container.textContent).toContain('Reddington Retail');

    expect(byLabel('Full name').value).toBe('Asha Verma');
    expect(byLabel('Email').value).toBe('asha@reddington.example');
    expect(byLabel('Email').disabled).toBe(true);
    expect(byLabel('Organization').value).toBe('Reddington Retail');
    expect(byLabel('Organization').disabled).toBe(true);
  });

  it('T-PROFILE-11 Save is enabled only for a changed, non-blank name; saving updates the header too', async () => {
    await render(<><TopBar meta={{}} /><ProfilePage /></>);
    const save = button('Save changes');
    expect(save.disabled).toBe(true);
    expect(button('Cancel').disabled).toBe(true);

    await type(byLabel('Full name'), '   ');
    expect(save.disabled).toBe(true);
    expect(container.textContent).toContain('Your name can’t be blank.');

    // Cancel puts the saved name back.
    await type(byLabel('Full name'), 'Someone Else');
    expect(container.textContent).toContain('You have unsaved changes');
    await click(button('Cancel'));
    expect(byLabel('Full name').value).toBe('Asha Verma');

    await type(byLabel('Full name'), 'Asha V. Rao');
    expect(save.disabled).toBe(false);
    await click(save);

    expect(authApi.updateMyProfile).toHaveBeenCalledWith({ name: 'Asha V. Rao' });
    expect(store.getState().auth.user.name).toBe('Asha V. Rao');
    // The name next to the avatar in the header follows.
    expect(container.querySelector(ACCOUNT_MENU).textContent).toContain('Asha V. Rao');
  });

  it('T-PROFILE-12 password: hidden until "Change password"; no current password; the checklist turns green; success keeps this session signed in', async () => {
    await render(<ProfilePage />);
    expect(byLabel('Current password')).toBeNull();
    // Closed by default: only the button, no fields.
    expect(byLabel('New password')).toBeNull();
    const save = button('Save changes');
    expect(save.disabled).toBe(true);

    await click(button('Change password'));
    expect(byLabel('New password')).toBeTruthy();
    expect(button('Change password')).toBeUndefined();
    expect(save.disabled).toBe(true);

    const metRules = () => [...container.querySelectorAll('li[data-met="true"]')].map((li) => li.textContent);

    await type(byLabel('New password'), 'short');
    expect(metRules()).toEqual([]);

    await type(byLabel('New password'), 'newpassword2');
    expect(metRules()).toEqual(['At least 10 characters', 'Contains a number']);

    await type(byLabel('Confirm new password'), 'newpassword3');
    expect(metRules()).not.toContain('Passwords match');
    expect(save.disabled).toBe(true);

    await type(byLabel('Confirm new password'), 'newpassword2');
    expect(metRules()).toContain('Passwords match');
    expect(save.disabled).toBe(false);

    // The eye button shows both passwords as plain text.
    await click(container.querySelector('button[aria-label="Show password"]'));
    expect(byLabel('New password').type).toBe('text');

    await click(save);
    expect(authApi.updateMyProfile).not.toHaveBeenCalled(); // the name did not change
    expect(authApi.changeMyPassword).toHaveBeenCalledWith({ newPassword: 'newpassword2' });
    // The server signed out every other device and sent this one new tokens.
    expect(store.getState().auth.accessToken).toBe('new-access');
    expect(store.getState().auth.refreshToken).toBe('new-refresh');
    // The section closes again.
    expect(byLabel('New password')).toBeNull();
    expect(button('Change password')).toBeTruthy();
  });

  it('T-PROFILE-13 a password the server refuses is explained on the page and keeps the session as it was', async () => {
    authApi.changeMyPassword.mockRejectedValueOnce({
      response: { status: 400, data: { error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid new password',
        details: [{ field: 'new_password', message: 'New password must be different from the current one' }]
      } } }
    });
    await render(<ProfilePage />);

    await click(button('Change password'));
    await type(byLabel('New password'), 'samepassword1');
    await type(byLabel('Confirm new password'), 'samepassword1');
    await click(button('Save changes'));

    expect(container.querySelector('[role="alert"]').textContent).toBe('New password must be different from the current one');
    expect(store.getState().auth.accessToken).toBe('old-access');
    // The section stays open with what was typed, so the person can just edit it.
    expect(byLabel('New password').value).toBe('samepassword1');
  });

  it('T-PROFILE-14 one Save button saves the name and the password together; Cancel closes everything', async () => {
    await render(<ProfilePage />);
    const saveButtons = [...container.querySelectorAll('button[type="submit"]')];
    expect(saveButtons.map((b) => b.textContent.trim())).toEqual(['Save changes']);

    // "Keep my current password" closes the section without saving anything.
    await click(button('Change password'));
    await click(button('Keep my current password'));
    expect(byLabel('New password')).toBeNull();
    expect(button('Save changes').disabled).toBe(true);

    // Cancel undoes the name and closes the password section.
    await type(byLabel('Full name'), 'Someone Else');
    await click(button('Change password'));
    await click(button('Cancel'));
    expect(byLabel('Full name').value).toBe('Asha Verma');
    expect(byLabel('New password')).toBeNull();

    // Both at once, with the one button.
    await type(byLabel('Full name'), 'Asha V. Rao');
    await click(button('Change password'));
    await type(byLabel('New password'), 'newpassword2');
    await type(byLabel('Confirm new password'), 'newpassword2');
    await click(button('Save changes'));

    expect(authApi.updateMyProfile).toHaveBeenCalledWith({ name: 'Asha V. Rao' });
    expect(authApi.changeMyPassword).toHaveBeenCalledWith({ newPassword: 'newpassword2' });
    expect(store.getState().auth.user.name).toBe('Asha V. Rao');
    expect(store.getState().auth.accessToken).toBe('new-access');
    expect(document.body.textContent).toContain('Your name and password have been updated.');
  });
});
