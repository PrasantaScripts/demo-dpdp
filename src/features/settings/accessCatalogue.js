// Plain words for Settings → Users & roles (access control redesign,
// 2026-11-12). The permission list itself — keys, labels, locks, default
// roles — comes from the server (GET /roles).

// One sentence under the role picker.
export const ROLE_DESCRIPTIONS = {
  OrgAdmin: 'Full control of the organization and every application.',
  DPO: 'Looks after compliance in every application and gives final approval.',
  AppAdmin: 'Runs one application.',
  SecondaryAppAdmin: 'A second admin for one application, with the same access as its App Admin.',
  SupportAgent: 'Handles consents and requests for one application.'
};

// Shown when hovering a permission.
export const PERMISSION_DESCRIPTIONS = {
  users_manage: 'Add people and reset their passwords.',
  api_keys: 'Create and revoke the keys apps use to connect.',
  content_edit: 'Design consent screens and write notices, then publish them once approved.',
  request_approval: 'Send a consent screen or notice to an approver.',
  final_approval: 'Approve a consent screen or notice so it can go live. Never one they asked for themselves.',
  consent_record: 'Record or withdraw someone’s consent by hand.',
  dsar: 'Work on data requests from people.',
  vendors_manage: 'Add and edit vendors and their contracts.',
  vendor_documents: 'Upload and remove vendor documents.',
  audit_log: 'See who did what, and when.'
};

// "a Support Agent", "an Application Admin".
export function withArticle(name) {
  return /^[aeiou]/i.test(name) ? `an ${name}` : `a ${name}`;
}
