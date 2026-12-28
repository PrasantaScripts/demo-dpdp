// Settings → Users & roles: add users by hand and copy their login details;
// reset a password; and the "Set your own password" page at first sign-in.
//
// T-USR-20 .. T-USR-26 (the server side is T-USR-10 .. T-USR-18).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { Provider } from 'react-redux';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const navigate = vi.fn();
let currentPath = '/';
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: currentPath, search: '' }),
  // The users table (DataTable kit) keeps its search and sort in the URL.
  useHref: (to) => to,
  useSearchParams: () => [new URLSearchParams(), () => {}],
  Navigate: ({ to }) => <div data-testid="navigate">{to}</div>,
  Outlet: () => <div data-testid="app">the app</div>
}));

const USERS = [
  { id: 'me', name: 'Ananya Sen', email: 'orgadmin@example.com', status: 'active', must_change_password: false, roles: [{ role: 'OrgAdmin', application_id: null }] },
  { id: 'u2', name: 'Ravi Kumar', email: 'ravi@example.com', status: 'active', must_change_password: true, roles: [{ role: 'SupportAgent', application_id: 'app-1' }] },
  { id: 'u3', name: 'Dee Pee', email: 'dpo@example.com', status: 'active', must_change_password: false, roles: [{ role: 'DPO', application_id: null }] }
];

vi.mock('../src/api/applications.api.js', () => ({
  listUsers: vi.fn(async () => USERS),
  listApplications: vi.fn(async () => ({ data: [{ id: 'app-1', name: 'Electronics market' }, { id: 'app-2', name: 'apnaMarket' }] })),
  createUser: vi.fn(async (body) => ({ user: { id: 'new', status: 'active', must_change_password: true, ...body } })),
  resetUserPassword: vi.fn(async (id) => ({ user: { ...USERS.find((u) => u.id === id), must_change_password: true } })),
  changeUserRoles: vi.fn()
}));
// Signed out with no sign-in cookie: the guard's cookie attempt finds nothing
// (staying signed in through a refresh is tested in NoSampleData.test.jsx).
vi.mock('../src/app/restoreSession.js', () => ({ restoreSession: vi.fn(async () => false) }));
// The permission ticks and custom roles are tested in AccessControl.test.jsx.
vi.mock('../src/api/roles.api.js', () => ({
  listRoles: vi.fn(async () => ({ permissions: [], roles: [] }))
}));
vi.mock('../src/api/auth.api.js', () => ({
  changeMyPassword: vi.fn(async () => ({ access_token: 'own-access', refresh_token: 'own-refresh' })),
  fetchMe: vi.fn(async () => ({ user: { ...USERS[1], must_change_password: false }, organization: { name: 'Org' } })),
  logout: vi.fn(async () => true)
}));

const usersApi = await import('../src/api/applications.api.js');
const authApi = await import('../src/api/auth.api.js');
const { store, setSession, clearSession } = await import('../src/app/store.js');
const { UsersTab } = await import('../src/features/settings/UsersTab.jsx');
const { SetOwnPasswordPage } = await import('../src/features/auth/SetOwnPasswordPage.jsx');
const { RequireAuth } = await import('../src/app/RequireAuth.jsx');
const { buildLoginDetails } = await import('../src/lib/loginDetails.js');

let container;
let root;
const copied = [];

async function render(element) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<Provider store={store}>{element}</Provider>);
  });
  await act(async () => { await Promise.resolve(); });
}

// The dialogs render into document.body, so search the whole page.
const byLabel = (text) => {
  const label = [...document.querySelectorAll('label')].find((el) => el.textContent.trim() === text);
  return label ? document.getElementById(label.htmlFor) : null;
};
const buttons = (text) => [...document.querySelectorAll('button')].filter((el) => el.textContent.trim() === text);
const button = (text) => buttons(text)[0];
const rowFor = (email) => [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes(email));

async function type(input, value) {
  await act(async () => {
    const proto = input.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, value);
    input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}
async function click(element) {
  await act(async () => { element.click(); });
  await act(async () => { await Promise.resolve(); });
}

function signInAs(user) {
  store.dispatch(clearSession());
  store.dispatch(setSession({ access_token: 'a', refresh_token: 'r', user }));
}

beforeEach(() => {
  vi.clearAllMocks();
  currentPath = '/';
  navigate.mockClear();
  copied.length = 0;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(async (value) => { copied.push(value); }) }
  });
  signInAs(USERS[0]);
});
afterEach(async () => {
  await act(async () => { root?.unmount(); });
  document.body.innerHTML = '';
});

describe('Settings → Users & roles', () => {
  it('T-USR-20 Add user: generate a password, create, then copy the login details — shown once only', async () => {
    await render(<UsersTab />);
    expect(button('Invite user')).toBeUndefined();
    await click(button('Add user'));

    await type(byLabel('Full name'), 'Meera Iyer');
    await type(byLabel('User ID (email)'), 'meera@example.com');
    await type(byLabel('Role'), 'SupportAgent');
    await type(byLabel('Application'), 'app-2');
    await click(button('Generate'));
    const password = byLabel('First password').value;
    expect(password).toMatch(/^[A-Za-z2-9]{12}$/);
    expect(password).toMatch(/\d/);
    // A generated password is shown, so the admin can read it.
    expect(byLabel('First password').type).toBe('text');

    await click(button('Create user'));
    expect(usersApi.createUser).toHaveBeenCalledWith({
      name: 'Meera Iyer',
      email: 'meera@example.com',
      password,
      require_password_change: true,
      roles: [{ role: 'SupportAgent', application_id: 'app-2' }],
      extra_permissions: []
    });

    const expected = buildLoginDetails({ kind: 'new', email: 'meera@example.com', password, signInUrl: `${window.location.origin}/login`, mustChange: true });
    expect(expected.split('\n').pop()).toBe('You will be asked to choose your own password when you sign in.');
    expect(document.querySelector('[data-login-details]').textContent).toBe(expected);
    await click(button('Copy login details'));
    expect(copied).toEqual([expected]);
    expect(expected).toContain('Sign in:   http');
    expect(expected).toContain('User ID:   meera@example.com');

    await click(button('Done'));
    expect(document.body.textContent).not.toContain(password);
  });

  it('T-USR-21 organization roles need no application; an App Admin given "Add users" cannot pick Org Admin or DPO', async () => {
    await render(<UsersTab />);
    await click(button('Add user'));
    await type(byLabel('Role'), 'DPO');
    expect(byLabel('Application')).toBeNull();
    const asOrgAdmin = [...byLabel('Role').options].map((o) => o.value);
    expect(asOrgAdmin).toContain('OrgAdmin');
    expect(asOrgAdmin).toContain('DPO');
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';

    // Since 2026-11-12 an App Admin adds users only with this extra permission.
    signInAs({ id: 'aa', name: 'App Admin', email: 'aa@example.com', roles: [{ role: 'AppAdmin', application_id: 'app-1' }], extra_permissions: ['users_manage'] });
    await render(<UsersTab />);
    await click(button('Add user'));
    const asAppAdmin = [...byLabel('Role').options].map((o) => o.value);
    expect(asAppAdmin).not.toContain('OrgAdmin');
    expect(asAppAdmin).not.toContain('DPO');
    // …and no Reset password on Org Admin / DPO rows.
    await click(button('Cancel'));
    expect(rowFor('orgadmin@example.com').textContent).not.toContain('Reset password');
    expect(rowFor('dpo@example.com').textContent).not.toContain('Reset password');
    expect(rowFor('ravi@example.com').textContent).toContain('Reset password');
  });

  it('T-USR-22 Reset password: not on your own row; the copied text says it was reset', async () => {
    await render(<UsersTab />);
    expect(rowFor('orgadmin@example.com').textContent).not.toContain('Reset password');
    // Someone who has not chosen their own password yet is marked.
    expect(rowFor('ravi@example.com').textContent).toContain('First sign-in pending');

    await click(rowFor('ravi@example.com').querySelector('button'));
    await type(byLabel('New first password'), 'TempPass2026');
    await click(button('Save new password'));
    expect(usersApi.resetUserPassword).toHaveBeenCalledWith('u2', { password: 'TempPass2026', require_password_change: true });

    const details = document.querySelector('[data-login-details]').textContent;
    expect(details.split('\n')[0]).toBe('Your password for DPDP Service Desk has been reset.');
    expect(details).toContain('Password:  TempPass2026');
  });

  it('T-USR-23 a refused user (e.g. email taken) shows the reason and keeps the form', async () => {
    usersApi.createUser.mockRejectedValueOnce({ response: { status: 409, data: { error: { code: 'CONFLICT', message: 'This email is already used' } } } });
    await render(<UsersTab />);
    await click(button('Add user'));
    await type(byLabel('Full name'), 'Ravi Again');
    await type(byLabel('User ID (email)'), 'ravi@example.com');
    await type(byLabel('Role'), 'DPO');
    await type(byLabel('First password'), 'Welcome2026');
    await click(button('Create user'));

    expect(document.querySelector('[role="alert"]').textContent).toBe('This email is already used');
    expect(byLabel('Full name').value).toBe('Ravi Again');
    expect(document.querySelector('[data-login-details]')).toBeNull();
  });
});

describe('Settings → Users & roles — "set their own password" checkbox', () => {
  it('T-USR-26 the box is ticked by default; unticked, the user keeps the password and the copied text says so', async () => {
    const unticked = 'You can change your password any time in My profile (click your name, top right).';

    // Add user
    await render(<UsersTab />);
    await click(button('Add user'));
    const addBox = byLabel('Ask them to set their own password at first sign-in');
    expect(addBox.type).toBe('checkbox');
    expect(addBox.checked).toBe(true);
    await type(byLabel('Full name'), 'Kept Password');
    await type(byLabel('User ID (email)'), 'kept@example.com');
    await type(byLabel('Role'), 'DPO');
    await type(byLabel('First password'), 'Welcome2026');
    await click(addBox);
    expect(addBox.checked).toBe(false);
    await click(button('Create user'));
    expect(usersApi.createUser.mock.calls[0][0].require_password_change).toBe(false);
    const added = document.querySelector('[data-login-details]').textContent;
    expect(added.split('\n').pop()).toBe(unticked);
    expect(document.body.textContent).toContain('They can sign in with this password and keep using it.');
    await click(button('Done'));

    // Reset password
    await click(rowFor('ravi@example.com').querySelector('button'));
    const resetBox = byLabel('Ask them to set their own password at next sign-in');
    expect(resetBox.checked).toBe(true);
    await type(byLabel('New first password'), 'TempPass2026');
    await click(resetBox);
    await click(button('Save new password'));
    expect(usersApi.resetUserPassword).toHaveBeenCalledWith('u2', { password: 'TempPass2026', require_password_change: false });
    expect(document.querySelector('[data-login-details]').textContent.split('\n').pop()).toBe(unticked);
  });
});

describe('First sign-in', () => {
  it('T-USR-24 "Set your own password" saves it; the user record then lets the app open', async () => {
    signInAs(USERS[1]);
    await render(<SetOwnPasswordPage />);
    expect(document.body.textContent).toContain('Set your own password');

    await type(byLabel('New password'), 'MyOwnPass9');
    await type(byLabel('Confirm new password'), 'MyOwnPass9');
    await click(button('Save and continue'));

    expect(authApi.changeMyPassword).toHaveBeenCalledWith({ newPassword: 'MyOwnPass9' });
    expect(store.getState().auth.accessToken).toBe('own-access');
    expect(store.getState().auth.user.must_change_password).toBe(false);
  });

  it('T-USR-25 while a first password is in use, the app is replaced by the "Set your own password" page', async () => {
    store.dispatch(clearSession());
    await render(<RequireAuth />);
    expect(document.querySelector('[data-testid="navigate"]').textContent).toBe('/login');
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';

    signInAs(USERS[1]);
    // Any other address first goes to "/", where the page sits.
    currentPath = '/settings';
    await render(<RequireAuth />);
    expect(document.querySelector('[data-testid="navigate"]').textContent).toBe('/');
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';

    currentPath = '/';
    await render(<RequireAuth />);
    expect(document.querySelector('[data-testid="app"]')).toBeNull();
    expect(document.body.textContent).toContain('Set your own password');
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';

    signInAs(USERS[0]);
    await render(<RequireAuth />);
    expect(document.querySelector('[data-testid="app"]')).toBeTruthy();
  });
});
