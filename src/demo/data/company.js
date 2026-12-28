// The invented company the demo is about: one organization, its three
// applications and the people who use the service desk.
import { COMPANY } from '../config.js';

export const ORGANIZATION = {
  id: 'org-bazaarika',
  name: COMPANY.shortName,
  slug: COMPANY.slug,
  fiduciary_name: COMPANY.legalName,
  status: 'active',
  grievance_contact: {
    name: 'Aparna Kulkarni',
    email: COMPANY.grievanceEmail,
    phone: '+91 98XXX XX210'
  }
};

// The ids are used everywhere (records carry `application_id`), so keep them
// stable. The first application is the one selected after sign-in.
export const APP_STORE = 'app-store';
export const APP_REWARDS = 'app-rewards';
export const APP_SELLER = 'app-seller';

export const APPLICATIONS = [
  {
    id: APP_STORE,
    name: `${COMPANY.shortName} Store`,
    key: 'store',
    external_ref: 'application-store',
    description: 'Web and mobile shop: accounts, orders, payments and delivery',
    status: 'active',
    branding: { accent: 'teal', logo_url: null, font: null }
  },
  {
    id: APP_REWARDS,
    name: `${COMPANY.shortName} Rewards`,
    key: 'rewards',
    external_ref: 'application-rewards',
    description: 'Loyalty points, referrals and member offers',
    status: 'active',
    branding: { accent: 'amber', logo_url: null, font: null }
  },
  {
    id: APP_SELLER,
    name: `${COMPANY.shortName} Seller Hub`,
    key: 'seller-hub',
    external_ref: 'application-seller-hub',
    description: 'Seller onboarding, KYC and payouts',
    status: 'active',
    branding: { accent: 'indigo', logo_url: null, font: null }
  }
];

export function applicationName(applicationId) {
  const application = APPLICATIONS.find((candidate) => candidate.id === applicationId);
  return application ? application.name : '';
}

// The 13 permission keys, in the catalogue order the server uses.
export const ALL_PERMISSIONS = [
  'org_settings', 'applications_manage', 'users_manage', 'roles_manage', 'api_keys',
  'content_edit', 'request_approval', 'final_approval', 'consent_record', 'dsar',
  'vendors_manage', 'vendor_documents', 'audit_log'
];

// The signed-in demo user. Organization Admin + DPO sees every module, every
// action and every settings tab (including AI usage).
export const DEMO_USER = {
  id: 'user-meera',
  email: 'meera.kapoor@example.com',
  name: 'Meera Kapoor',
  status: 'active',
  must_change_password: false,
  roles: [
    { role: 'OrgAdmin', application_id: null },
    { role: 'DPO', application_id: null }
  ],
  extra_permissions: [],
  permissions: [...ALL_PERMISSIONS]
};

export const CUSTOM_ROLE_CONSENT_DESK = 'role-consent-desk';

// Everyone on Settings → Users (the demo user first).
export const USERS = [
  DEMO_USER,
  {
    id: 'user-aparna', email: 'aparna.kulkarni@example.com', name: 'Aparna Kulkarni', status: 'active',
    must_change_password: false, roles: [{ role: 'DPO', application_id: null }], extra_permissions: []
  },
  {
    id: 'user-rohan', email: 'rohan.mehta@example.com', name: 'Rohan Mehta', status: 'active',
    must_change_password: false, roles: [{ role: 'AppAdmin', application_id: APP_STORE }], extra_permissions: []
  },
  {
    id: 'user-farhan', email: 'farhan.sheikh@example.com', name: 'Farhan Sheikh', status: 'active',
    must_change_password: false, roles: [{ role: 'AppAdmin', application_id: APP_REWARDS }], extra_permissions: []
  },
  {
    id: 'user-revathi', email: 'revathi.srinivasan@example.com', name: 'Revathi Srinivasan', status: 'active',
    must_change_password: false, roles: [{ role: 'SecondaryAppAdmin', application_id: APP_SELLER }], extra_permissions: []
  },
  {
    id: 'user-deepak', email: 'deepak.verma@example.com', name: 'Deepak Verma', status: 'active',
    must_change_password: false, roles: [{ role: 'SupportAgent', application_id: APP_STORE }], extra_permissions: ['consent_record']
  },
  {
    id: 'user-sneha', email: 'sneha.ghosh@example.com', name: 'Sneha Ghosh', status: 'invited',
    must_change_password: true,
    roles: [{ role: 'Custom', application_id: null, custom_role_id: CUSTOM_ROLE_CONSENT_DESK, custom_role_name: 'Consent desk' }],
    extra_permissions: []
  }
];

export function userName(userId) {
  const user = USERS.find((candidate) => candidate.id === userId);
  return user ? user.name : '';
}
