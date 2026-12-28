// Setup, sign-in, profile, organization, applications, users and roles.
//
// Sign-in: the login form always enters the app as the demo user. Nothing
// typed there is stored or sent anywhere. The only thing remembered is a
// "signed in" flag in this tab's sessionStorage, so a page refresh keeps you
// signed in and "Sign out" returns to the login screen.
import { route, ok, created, noContent, fail, notFound } from '../router.js';
import { db, newId } from '../../db.js';
import { DEMO_USER } from '../../data/company.js';
import { PERMISSION_CATALOGUE } from '../../data/settings.js';

const SIGNED_IN_FLAG = 'demo.signedIn';

function rememberSignedIn(signedIn) {
  try {
    if (signedIn) window.sessionStorage.setItem(SIGNED_IN_FLAG, '1');
    else window.sessionStorage.removeItem(SIGNED_IN_FLAG);
  } catch {
    // Storage blocked: a refresh will simply show the login screen again.
  }
}

function isSignedIn() {
  try {
    return window.sessionStorage.getItem(SIGNED_IN_FLAG) === '1';
  } catch {
    return false;
  }
}

function demoUser() {
  return db.users.find((user) => user.id === DEMO_USER.id);
}

// Tokens are placeholders: nothing checks them.
const DEMO_TOKENS = { access_token: 'demo-session', refresh_token: 'demo-session' };

// --- Setup and sign-in --------------------------------------------------------

route('GET', '/setup/status', () => ok({ registered: true }));

route('POST', '/setup/register', () => fail(403, 'FORBIDDEN', 'This app is already registered'));

route('POST', '/auth/login', () => {
  rememberSignedIn(true);
  return ok({ ...DEMO_TOKENS, user: { ...demoUser() } });
});

route('POST', '/auth/refresh', () => {
  if (!isSignedIn()) return fail(401, 'UNAUTHENTICATED', 'Not signed in');
  return ok({ ...DEMO_TOKENS });
});

route('GET', '/auth/me', () => {
  const user = demoUser();
  return ok({ user: { ...user }, roles: user.roles, permissions: user.permissions, organization: { ...db.organization } });
});

route('POST', '/auth/logout', () => {
  rememberSignedIn(false);
  return noContent();
});

route('PATCH', '/auth/me', ({ body }) => {
  const user = demoUser();
  const name = String(body.name || '').trim();
  if (!name) return fail(400, 'VALIDATION_ERROR', 'Name is required', [{ field: 'name', message: 'Enter your name' }]);
  user.name = name;
  const { permissions, ...withoutPermissions } = user;
  return ok({ user: withoutPermissions });
});

route('POST', '/auth/change-password', () => ok({ ...DEMO_TOKENS }));

// --- Organization -------------------------------------------------------------

route('GET', '/organization', () => ok({ ...db.organization }));

route('PATCH', '/organization', ({ body }) => {
  const organization = db.organization;
  if (typeof body.name === 'string' && body.name.trim()) organization.name = body.name.trim();
  if (typeof body.fiduciary_name === 'string' && body.fiduciary_name.trim()) organization.fiduciary_name = body.fiduciary_name.trim();
  if (body.grievance_contact) {
    organization.grievance_contact = { ...organization.grievance_contact, ...body.grievance_contact };
  }
  return ok({ ...organization });
});

// --- Applications -------------------------------------------------------------

route('GET', '/applications', ({ query }) => {
  const limit = Number(query.limit || 20);
  const applications = db.applications.slice(0, limit);
  return ok(applications.map((application) => ({ ...application })), {
    meta: { page: 1, limit, total: db.applications.length }
  });
});

route('POST', '/applications', ({ body }) => {
  const key = String(body.key || '').trim();
  if (db.applications.some((application) => application.key === key)) {
    return fail(409, 'CONFLICT', `An application with the key "${key}" already exists`);
  }
  const application = {
    id: newId('app'),
    name: String(body.name || 'New application').trim(),
    key,
    external_ref: body.external_ref || null,
    description: body.description || '',
    status: 'active',
    branding: body.branding || { accent: 'teal', logo_url: null, font: null }
  };
  db.applications.push(application);
  return created({ ...application });
});

route('PATCH', '/applications/:id', ({ params, body }) => {
  const application = db.applications.find((candidate) => candidate.id === params.id);
  if (!application) return notFound('Application');
  Object.assign(application, body);
  return ok({ ...application });
});

route('POST', '/applications/:id/archive', ({ params }) => {
  const application = db.applications.find((candidate) => candidate.id === params.id);
  if (!application) return notFound('Application');
  application.status = 'archived';
  return ok({ ...application });
});

route('POST', '/applications/:id/seed-consent-catalogue', () => created({
  created: { purposes: 0, notices: 0 }, skipped: { purposes: 0, notices: 0 }, catalogue_size: 10
}));

// --- Users --------------------------------------------------------------------

function publicUser(user) {
  const { permissions, ...rest } = user;
  return { ...rest, roles: rest.roles.map((role) => ({ ...role })), extra_permissions: [...(rest.extra_permissions || [])] };
}

route('GET', '/users', () => ok(db.users.map(publicUser), { meta: { page: 1, limit: 100, total: db.users.length } }));

function customRoleName(roleId) {
  const role = db.customRoles.find((candidate) => candidate.id === roleId);
  return role ? role.name : null;
}

function withRoleNames(roles) {
  return (roles || []).map((role) => {
    if (role.role !== 'Custom') return { role: role.role, application_id: role.application_id || null };
    return {
      role: 'Custom',
      application_id: role.application_id || null,
      custom_role_id: role.custom_role_id,
      custom_role_name: customRoleName(role.custom_role_id)
    };
  });
}

route('POST', '/users', ({ body }) => {
  const email = String(body.email || '').trim().toLowerCase();
  if (db.users.some((user) => user.email === email)) {
    return fail(409, 'CONFLICT', 'Someone with this email already has an account');
  }
  const user = {
    id: newId('user'),
    email,
    name: String(body.name || '').trim(),
    status: 'invited',
    must_change_password: body.require_password_change !== false,
    roles: withRoleNames(body.roles),
    extra_permissions: [...(body.extra_permissions || [])]
  };
  db.users.push(user);
  return created({ user: publicUser(user) });
});

route('POST', '/users/:id/reset-password', ({ params, body }) => {
  const user = db.users.find((candidate) => candidate.id === params.id);
  if (!user) return notFound('User');
  user.must_change_password = body.require_password_change !== false;
  return ok({ user: publicUser(user) });
});

route('PUT', '/users/:id/roles', ({ params, body }) => {
  const user = db.users.find((candidate) => candidate.id === params.id);
  if (!user) return notFound('User');
  user.roles = withRoleNames(body.roles);
  user.extra_permissions = [...(body.extra_permissions || [])];
  return ok(publicUser(user));
});

// --- Roles --------------------------------------------------------------------

function roleWithCount(role) {
  let usersCount = 0;
  for (const user of db.users) {
    if (user.roles.some((assignment) => assignment.custom_role_id === role.id)) usersCount += 1;
  }
  return { id: role.id, name: role.name, permissions: [...role.permissions], users_count: usersCount };
}

route('GET', '/roles', () => {
  return ok({ permissions: PERMISSION_CATALOGUE, roles: db.customRoles.map(roleWithCount) });
});

route('POST', '/roles', ({ body }) => {
  const role = { id: newId('role'), name: String(body.name || 'New role').trim(), permissions: [...(body.permissions || [])] };
  db.customRoles.push(role);
  return created(roleWithCount(role));
});

route('PATCH', '/roles/:id', ({ params, body }) => {
  const role = db.customRoles.find((candidate) => candidate.id === params.id);
  if (!role) return notFound('Role');
  if (typeof body.name === 'string') role.name = body.name.trim();
  if (Array.isArray(body.permissions)) role.permissions = [...body.permissions];
  for (const user of db.users) {
    for (const assignment of user.roles) {
      if (assignment.custom_role_id === role.id) assignment.custom_role_name = role.name;
    }
  }
  return ok(roleWithCount(role));
});

route('DELETE', '/roles/:id', ({ params }) => {
  const role = db.customRoles.find((candidate) => candidate.id === params.id);
  if (!role) return notFound('Role');
  const holders = roleWithCount(role).users_count;
  if (holders > 0) {
    const people = holders === 1 ? '1 user has' : `${holders} users have`;
    return fail(409, 'CONFLICT', `${people} this role. Give each of them another role first.`);
  }
  db.customRoles = db.customRoles.filter((candidate) => candidate.id !== role.id);
  return noContent();
});
