// What the signed-in person may do, for showing or hiding buttons
// (access control redesign, 2026-11-12). The server decides; this only keeps
// the page from offering a button that would be refused.
//
// GET /auth/me returns `permissions`: the role's defaults, plus any extra
// permissions given to this person, plus their custom role's. When a user
// record has no `permissions` (an older session), they are worked out from
// the role, using the same defaults as server/src/middleware/permissions.js.

const APP_ADMIN = ['api_keys', 'content_edit', 'request_approval', 'dsar', 'vendors_manage', 'vendor_documents', 'audit_log'];

const ROLE_DEFAULTS = {
  OrgAdmin: [
    'org_settings', 'applications_manage', 'users_manage', 'roles_manage', 'api_keys', 'content_edit',
    'final_approval', 'dsar', 'vendors_manage', 'vendor_documents', 'audit_log'
  ],
  DPO: ['users_manage', 'api_keys', 'content_edit', 'final_approval', 'consent_record', 'dsar', 'vendors_manage', 'vendor_documents', 'audit_log'],
  AppAdmin: APP_ADMIN,
  SecondaryAppAdmin: APP_ADMIN,
  SupportAgent: ['request_approval', 'consent_record', 'dsar', 'audit_log']
};

export function defaultPermissionsOfRole(role) {
  return ROLE_DEFAULTS[role] || [];
}

/** Every permission key the user has. */
export function permissionsOf(user) {
  if (!user) return [];
  if (Array.isArray(user.permissions)) return user.permissions;
  const keys = new Set(user.extra_permissions || []);
  for (const assignment of user.roles || []) {
    for (const key of defaultPermissionsOfRole(assignment.role)) keys.add(key);
  }
  return [...keys];
}

export function hasPermission(user, key) {
  return permissionsOf(user).includes(key);
}
