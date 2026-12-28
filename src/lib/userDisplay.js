// How a signed-in user is shown: in the top-right menu and on "My profile".

// Up to two capital letters for the round avatar: "Asha Verma" → "AV".
export function initials(name) {
  if (!name) return '?';
  return name.split(/\s+/).filter(Boolean).map((word) => word[0]).join('').slice(0, 2).toUpperCase();
}

const ROLE_NAMES = {
  OrgAdmin: 'Organization Admin',
  DPO: 'Data Protection Officer',
  AppAdmin: 'Application Admin',
  SecondaryAppAdmin: 'Secondary App Admin',
  SupportAgent: 'Support Agent'
};

// The readable name of one built-in role id. (The Vendor role was removed on
// 2026-11-12.)
export function roleName(role) {
  return ROLE_NAMES[role] || role;
}

// The readable name of one role assignment: a custom role ('Custom') is shown
// by the name an admin gave it.
export function assignmentName(assignment) {
  if (assignment?.role === 'Custom') return assignment.custom_role_name || 'Custom role';
  return roleName(assignment?.role);
}

// One label for the top bar: the most powerful role the user has.
const ROLES_BY_RANK = ['OrgAdmin', 'DPO', 'AppAdmin', 'SecondaryAppAdmin', 'SupportAgent', 'Custom'];

export function roleLabel(roles = []) {
  for (const role of ROLES_BY_RANK) {
    const assignment = roles.find((candidate) => candidate.role === role);
    if (assignment) return assignmentName(assignment);
  }
  return 'Member';
}
