// What the signed-in person may do that is decided by role alone, not by the
// configurable permission catalogue (lib/permissions.js). These rules mirror
// BASE_PERMISSIONS and the role checks in server/src/middleware/permissions.js
// and server/src/services/dsarRequests.js. The server decides; this only keeps
// the page from offering a button that would be refused.

// incidents.U and retention_violations.U (2026-11-28): Organization Admin,
// Application Admin (their applications) and DPO. A SecondaryAppAdmin is
// checked as an AppAdmin, as on the server.
const TRIAGE_ROLES = new Set(['OrgAdmin', 'AppAdmin', 'SecondaryAppAdmin', 'DPO']);

function rolesOf(user) {
  const roles = [];
  for (const assignment of user?.roles || []) roles.push(assignment.role);
  return roles;
}

/** Root cause: triage an incident (PUT /incidents/:ref/triage, POST /incidents/bulk/triage). */
export function canTriageIncidents(user) {
  return rolesOf(user).some((role) => TRIAGE_ROLES.has(role));
}

/** Settings → Retention: resolve a violation (single or bulk). */
export function canResolveRetention(user) {
  return rolesOf(user).some((role) => TRIAGE_ROLES.has(role));
}

/**
 * DSAR desk: move a request to "rejected". Someone who is only a Support
 * Agent may not (the server answers FORBIDDEN), so the action is not offered.
 */
export function canRejectDsar(user) {
  const roles = rolesOf(user);
  if (roles.length === 0) return false;
  return roles.some((role) => role !== 'SupportAgent');
}
