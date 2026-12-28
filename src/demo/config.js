// Everything a presenter might want to rename lives here. The data files read
// these values, so changing the company name here changes it on every screen.
//
// All names in this demo are invented. They do not describe a real company,
// person or product.

export const COMPANY = {
  shortName: 'Bazaarika',
  legalName: 'Bazaarika Retail Private Limited',
  slug: 'bazaarika',
  // The grievance contact must be a real-looking address: the notice checks
  // (lib/noticeLint.js, rule N5) treat @example.com/.org/.net as an unfilled
  // template. ".example" is a reserved, never-routable domain (RFC 2606).
  grievanceEmail: 'grievance@bazaarika.example'
};

// The person the login screen is filled in with. Nothing typed on the login
// screen is stored or sent anywhere; the sign-in button always enters the app.
export const DEMO_LOGIN = {
  email: 'meera.kapoor@example.com',
  password: 'demo-password'
};

// How long every mocked request takes, so loading states look natural.
export const RESPONSE_DELAY_MS = { min: 200, max: 400 };
