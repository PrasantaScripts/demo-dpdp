// Per-deployment settings for DPDP Service Desk. Each organisation's
// deployment edits this file (or mounts its own copy at /deployment-config.js);
// no rebuild is needed. Every key is optional: leave one out to keep the
// default. Only same-origin paths are allowed for the logo, because nothing in
// this product loads from another server.
//
// window.__DPDP_DEPLOYMENT__ = {
//   organisationName: 'Example Retail Pvt Ltd',   // shown on the sign-in page as "Deployed for …"
//   organisationLogo: '/branding/logo.svg',        // a file served by this deployment
//   supportContact: { email: 'hello@humaineeti.ai', url: null, phone: null },
//   enabledModules: ['monitor', 'dsar', 'consent', 'vendors', 'notices', 'ropa', 'clauses', 'rca'],
//   environmentLabel: 'Staging',                   // a small badge in the header
//   externalLinks: [{ label: 'Internal DPDP wiki', href: 'https://wiki.example.in/dpdp' }],
//   privacyUrl: null,
//   termsUrl: null
// };
window.__DPDP_DEPLOYMENT__ = {};
