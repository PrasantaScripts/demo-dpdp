// Access control redesign (2026-11-12), the web side:
//   - Add user / Edit access say in plain words what the chosen role can do;
//     "Give extra permissions" offers checkboxes for what the role does not
//     have yet (never a locked one), for this one person.
//   - Custom roles: a name plus ticked permissions; the scope is chosen per
//     user (one application, or the whole organization).
//   - Buttons follow permissions, not role names (step tracker).
//
// T-PERM-20 .. T-PERM-27 (the server side is T-PERM-01 .. T-PERM-14).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { Provider } from 'react-redux';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const CATALOGUE = [
  { key: 'org_settings', label: 'Organization settings', locked: true, roles: ['OrgAdmin'] },
  { key: 'applications_manage', label: 'Create or delete applications', locked: true, roles: ['OrgAdmin'] },
  { key: 'users_manage', label: 'Add users and reset passwords', locked: false, roles: ['OrgAdmin', 'DPO'] },
  { key: 'roles_manage', label: "Change someone's role or permissions", locked: true, roles: ['OrgAdmin'] },
  { key: 'api_keys', label: 'SDK / API keys', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin'] },
  { key: 'content_edit', label: 'Create and edit consent screens and notices', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin'] },
  { key: 'request_approval', label: 'Ask for approval', locked: false, roles: ['AppAdmin', 'SupportAgent'] },
  { key: 'final_approval', label: 'Final approval of a consent screen or notice', locked: false, roles: ['OrgAdmin', 'DPO'] },
  { key: 'consent_record', label: 'Record or withdraw a consent by hand', locked: false, roles: ['DPO', 'SupportAgent'] },
  { key: 'dsar', label: 'DSAR requests', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin', 'SupportAgent'] },
  { key: 'vendors_manage', label: 'Manage vendors', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin'] },
  { key: 'vendor_documents', label: 'Upload vendor documents', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin'] },
  { key: 'audit_log', label: 'Audit log', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin', 'SupportAgent'] }
];

const ORG_ADMIN = { id: 'me', name: 'Ananya Sen', email: 'orgadmin@example.com', status: 'active', roles: [{ role: 'OrgAdmin', application_id: null }], extra_permissions: [] };
let users;
let customRoles;

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  // The users table (DataTable kit) keeps its search and sort in the URL.
  useLocation: () => ({ pathname: '/settings/users', search: '' }),
  useHref: (to) => to,
  useSearchParams: () => [new URLSearchParams(), () => {}]
}));
vi.mock('../src/api/applications.api.js', () => ({
  listUsers: vi.fn(async () => structuredClone(users)),
  listApplications: vi.fn(async () => ({ data: [{ id: 'app-1', name: 'Electronics market' }, { id: 'app-2', name: 'apnaMarket' }] })),
  createUser: vi.fn(async (body) => ({ user: { id: 'new', status: 'active', ...body } })),
  resetUserPassword: vi.fn(),
  changeUserRoles: vi.fn(async (id, body) => {
    const user = users.find((u) => u.id === id);
    Object.assign(user, { roles: body.roles, extra_permissions: body.extra_permissions });
    return user;
  })
}));
vi.mock('../src/api/roles.api.js', () => ({
  listRoles: vi.fn(async () => ({ permissions: CATALOGUE, roles: structuredClone(customRoles) })),
  createRole: vi.fn(async (body) => {
    const role = { id: `role-${customRoles.length + 1}`, users_count: 0, ...body };
    customRoles.push(role);
    return role;
  }),
  updateRole: vi.fn(async (id, body) => Object.assign(customRoles.find((r) => r.id === id), body)),
  deleteRole: vi.fn(async () => {
    throw { response: { status: 409, data: { error: { code: 'CONFLICT', message: '1 user has this role. Give them another role first.' } } } };
  })
}));

const usersApi = await import('../src/api/applications.api.js');
const rolesApi = await import('../src/api/roles.api.js');
const { store, setSession, clearSession } = await import('../src/app/store.js');
const { UsersTab } = await import('../src/features/settings/UsersTab.jsx');
const { publishProgress } = await import('../src/features/consent/publishProgress.js');

let container;
let root;

async function render() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<Provider store={store}><UsersTab /></Provider>);
  });
  await act(async () => { await Promise.resolve(); });
  await act(async () => { await Promise.resolve(); });
}

const byLabel = (text) => {
  const label = [...document.querySelectorAll('label')].find((el) => el.textContent.trim() === text);
  return label ? document.getElementById(label.htmlFor) : null;
};
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const rowFor = (text) => [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes(text));
const rolesCard = () => [...document.querySelectorAll('[data-custom-roles]')].find((el) => el.textContent.includes('Custom roles'));
const roleRow = (name) => [...rolesCard().querySelectorAll('[data-role-card]')].find((card) => card.textContent.includes(name));
// An extra-permission (or custom role) checkbox, or null when not offered.
const tick = (key) => document.querySelector(`[data-overlay="dialog"] input[data-permission="${key}"]`);
// "What … can do": { key: 'role' | 'extra' } for every listed permission.
const canDo = () => Object.fromEntries([...document.querySelectorAll('[data-overlay="dialog"] [data-can-do] [data-permission-item]')]
  .map((item) => [item.dataset.permissionItem, item.dataset.source]));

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
  await act(async () => { await Promise.resolve(); });
}

function signInAs(user) {
  store.dispatch(clearSession());
  store.dispatch(setSession({ access_token: 'a', refresh_token: 'r', user }));
}

beforeEach(() => {
  vi.clearAllMocks();
  customRoles = [{ id: 'role-1', name: 'Key keeper', permissions: ['api_keys', 'audit_log'], users_count: 1 }];
  users = [
    structuredClone(ORG_ADMIN),
    { id: 'u2', name: 'Ravi Kumar', email: 'ravi@example.com', status: 'active', roles: [{ role: 'AppAdmin', application_id: 'app-1' }], extra_permissions: [] },
    { id: 'u3', name: 'Kiran Rao', email: 'kiran@example.com', status: 'active', roles: [{ role: 'Custom', custom_role_id: 'role-1', custom_role_name: 'Key keeper', application_id: null }], extra_permissions: [] }
  ];
  signInAs(structuredClone(ORG_ADMIN));
});
afterEach(async () => {
  await act(async () => { root?.unmount(); });
  document.body.innerHTML = '';
});

describe('Settings → Users & roles — permissions per user', () => {
  it('T-PERM-20 Add user: the role says what it can do; extras are offered for the rest (never a locked one) and sent', async () => {
    await render();
    await click(button('Add user'));
    await type(byLabel('Role'), 'SupportAgent');

    expect(document.querySelector('[data-overlay="dialog"]').textContent).toContain('What a Support Agent can do');
    expect(canDo()).toEqual({ request_approval: 'role', consent_record: 'role', dsar: 'role', audit_log: 'role' });
    // No checkboxes until asked for.
    expect(tick('api_keys')).toBeNull();
    await click(button('Give extra permissions'));
    expect(tick('api_keys').checked).toBe(false);
    expect(tick('request_approval')).toBeNull();     // the role has it already
    expect(tick('org_settings')).toBeNull();         // locked: never offered
    expect(tick('roles_manage')).toBeNull();
    expect(tick('final_approval')).not.toBeNull();   // not locked: can be given

    await click(tick('api_keys'));
    expect(canDo().api_keys).toBe('extra');

    // Changing the role keeps the extra, unless the new role already has it.
    await type(byLabel('Role'), 'AppAdmin');
    expect(canDo().api_keys).toBe('role');
    expect(tick('api_keys')).toBeNull();
    await type(byLabel('Role'), 'SupportAgent');
    expect(canDo().api_keys).toBe('extra');

    await type(byLabel('Full name'), 'Meera Iyer');
    await type(byLabel('User ID (email)'), 'meera@example.com');
    await type(byLabel('Application'), 'app-2');
    await type(byLabel('First password'), 'Welcome2026');
    await click(button('Create user'));
    expect(usersApi.createUser).toHaveBeenCalledWith(expect.objectContaining({
      roles: [{ role: 'SupportAgent', application_id: 'app-2' }],
      extra_permissions: ['api_keys']
    }));
  });

  it('T-PERM-21 a DPO adds users with a plain role: they see what it can do, but cannot give extras', async () => {
    signInAs({ id: 'dpo', name: 'Dee', email: 'dpo@example.com', roles: [{ role: 'DPO', application_id: null }] });
    await render();
    await click(button('Add user'));
    const options = [...byLabel('Role').options].map((o) => o.value);
    expect(options).not.toContain('OrgAdmin');
    expect(options).not.toContain('DPO');
    await type(byLabel('Role'), 'SupportAgent');
    expect(canDo().dsar).toBe('role');
    expect(button('Give extra permissions')).toBeUndefined();
    // …and no Edit access on the rows.
    await click(button('Cancel'));
    expect(button('Edit access')).toBeUndefined();
  });

  it('T-PERM-22 Edit access: change the role and the extras of one person; the row shows the extra', async () => {
    await render();
    expect(rowFor('orgadmin@example.com').textContent).not.toContain('Edit access');   // not yourself
    await click([...rowFor('ravi@example.com').querySelectorAll('button')].find((b) => b.textContent.trim() === 'Edit access'));
    expect(byLabel('Role').value).toBe('AppAdmin');
    expect(byLabel('Application').value).toBe('app-1');
    await click(button('Give extra permissions'));
    await click(tick('consent_record'));
    await click(button('Save access'));
    expect(usersApi.changeUserRoles).toHaveBeenCalledWith('u2', {
      roles: [{ role: 'AppAdmin', application_id: 'app-1' }],
      extra_permissions: ['consent_record']
    });
    const row = rowFor('ravi@example.com');
    expect(row.textContent).toContain('+1 extra');
    expect(row.querySelector('[data-extras]').title).toBe('Record or withdraw a consent by hand');

    // Opened again, the extras are already showing and ticked.
    await click([...row.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Edit access'));
    expect(tick('consent_record').checked).toBe(true);
    expect(canDo().consent_record).toBe('extra');
  });

  it('T-PERM-23 a custom role is named in the list and, when given, is scoped per user', async () => {
    await render();
    expect(rowFor('kiran@example.com').textContent).toContain('Key keeper');
    await click(button('Add user'));
    await type(byLabel('Role'), 'custom:role-1');
    // Its permissions come with it.
    expect(document.querySelector('[data-overlay="dialog"]').textContent).toContain('What "Key keeper" can do');
    expect(canDo()).toEqual({ api_keys: 'role', audit_log: 'role' });
    const scope = byLabel('Applies to');
    expect([...scope.options].map((o) => o.textContent)).toEqual(['Whole organization', 'Electronics market', 'apnaMarket']);
    await type(scope, 'app-2');

    await type(byLabel('Full name'), 'Kim');
    await type(byLabel('User ID (email)'), 'kim@example.com');
    await type(byLabel('First password'), 'Welcome2026');
    await click(button('Create user'));
    expect(usersApi.createUser.mock.calls[0][0].roles).toEqual([{ role: 'Custom', custom_role_id: 'role-1', application_id: 'app-2' }]);
  });
});

describe('Settings → Users & roles — custom roles', () => {
  it('T-PERM-24 New role: a name and ticked permissions; locked ones are not offered', async () => {
    await render();
    const card = rolesCard();
    expect(roleRow('Key keeper').textContent).toContain('Can: SDK / API keys, Audit log');
    expect(roleRow('Key keeper').textContent).toContain('1 person');
    await click(button('New role'));
    await type(byLabel('Role name'), 'Consent desk');
    expect(tick('org_settings')).toBeNull();
    expect(tick('final_approval')).not.toBeNull();
    await click(tick('consent_record'));
    await click(tick('dsar'));
    await click(button('Create role'));
    expect(rolesApi.createRole).toHaveBeenCalledWith({ name: 'Consent desk', permissions: ['consent_record', 'dsar'] });
    expect(card.textContent).toContain('Consent desk');
  });

  it('T-PERM-25 deleting a role that people still have shows why it was refused', async () => {
    await render();
    const row = roleRow('Key keeper');
    await click([...row.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Delete'));
    await click(button('Delete role'));
    expect(document.querySelector('[data-overlay="dialog"] [role="alert"]').textContent).toBe('1 user has this role. Give them another role first.');
  });

  it('T-PERM-26 only someone who may change roles sees New role, Edit and Delete', async () => {
    signInAs({ id: 'dpo', name: 'Dee', email: 'dpo@example.com', roles: [{ role: 'DPO', application_id: null }] });
    await render();
    expect(button('New role')).toBeUndefined();
    expect(roleRow('Key keeper').querySelector('button')).toBeNull();
  });
});

describe('Buttons follow permissions (step tracker)', () => {
  const pending = { status: 'pending', requested_by: 'ravi', requested_by_name: 'Ravi Kumar', requested_at: '2026-11-12T09:00:00Z' };

  it('T-PERM-27 someone who asked never gets Approve on their own request; a Support Agent may ask for a notice', () => {
    const own = publishProgress({ flow: 'notice', permissions: ['content_edit', 'request_approval', 'final_approval'], myUserId: 'ravi', approval: pending });
    expect(own.action).toBeNull();
    expect(own.message.text).toBe('You asked for approval on 12 Nov, so someone else with final approval must approve it.');

    const other = publishProgress({ flow: 'notice', permissions: ['final_approval'], myUserId: 'dee', approval: pending });
    expect(other.action).toMatchObject({ kind: 'approve' });

    const agent = publishProgress({ flow: 'notice', permissions: ['request_approval'], approval: { status: 'none' } });
    expect(agent.action).toMatchObject({ kind: 'request', label: 'Request approval' });
  });
});
