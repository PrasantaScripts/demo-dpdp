// Policy documents (Notice design → Policies & legal), one set per
// application: privacy policy, terms & conditions, cookie policy, and the
// list of uses without consent. Consent screens show the ones that are
// switched on under "More information" and "Uses without consent".
//
//   enabled       shown on the consent screens
//   languages     the languages the text is ready in ('en' always)
//   cookie_rows   the cookies the cookie policy describes
//   blanks        values filled into the [[BLANKS]] of the terms template
//   version       0 = a draft that was never published
//   published     days ago
//
// The texts themselves are written by demo/policyWriter.js from the purposes,
// vendors and cookies, so they always agree with the rest of the demo. A
// document left out here is switched off and empty.
import { COMPANY } from '../config.js';
import { APP_STORE, APP_REWARDS, APP_SELLER } from './company.js';

const STORE_COOKIES = [
  { name: 'bz_session', provider: COMPANY.shortName, purpose: 'Keeps you signed in', duration: 'Until you close the browser' },
  { name: 'bz_cart', provider: COMPANY.shortName, purpose: 'Remembers what is in your cart', duration: '30 days' },
  { name: 'bz_lang', provider: COMPANY.shortName, purpose: 'Remembers your language', duration: '1 year' },
  { name: 'bz_consent', provider: COMPANY.shortName, purpose: 'Remembers your consent choices', duration: '1 year' },
  { name: 'ganit_vid', provider: 'Ganit Analytics', purpose: 'Counts visits and product views', duration: '1 year' }
];

const REWARDS_COOKIES = [
  { name: 'rw_session', provider: COMPANY.shortName, purpose: 'Keeps you signed in', duration: 'Until you close the browser' },
  { name: 'rw_ref', provider: COMPANY.shortName, purpose: 'Remembers who invited you', duration: '30 days' }
];

export const POLICIES = [
  // --- Store: everything published, in the languages of its screens --------
  { application_id: APP_STORE, kind: 'privacy', enabled: true, languages: ['en', 'hi', 'bn'], version: 2, published: 28, published_by: 'user-aparna' },
  {
    application_id: APP_STORE, kind: 'terms', enabled: true, languages: ['en', 'hi', 'bn'], version: 1, published: 60, published_by: 'user-meera',
    blanks: { 'RETURN PERIOD IN DAYS': '10', 'REFUND PERIOD IN DAYS': '7', 'NOTICE PERIOD IN DAYS': '30', CITY: 'Bengaluru' }
  },
  { application_id: APP_STORE, kind: 'cookies', enabled: true, languages: ['en', 'hi', 'bn'], cookie_rows: STORE_COOKIES, version: 1, published: 28, published_by: 'user-aparna' },
  { application_id: APP_STORE, kind: 'legitimate_uses', enabled: true, version: 1, published: 28, published_by: 'user-aparna' },

  // --- Rewards: the cookie policy is still a draft, the terms are not written
  { application_id: APP_REWARDS, kind: 'privacy', enabled: true, languages: ['en', 'hi'], version: 1, published: 75, published_by: 'user-aparna' },
  { application_id: APP_REWARDS, kind: 'cookies', enabled: true, languages: ['en'], cookie_rows: REWARDS_COOKIES, version: 0 },
  { application_id: APP_REWARDS, kind: 'legitimate_uses', enabled: true, version: 1, published: 75, published_by: 'user-aparna' },

  // --- Seller Hub: the terms still have blanks to fill in ------------------
  { application_id: APP_SELLER, kind: 'privacy', enabled: true, languages: ['en'], version: 1, published: 70, published_by: 'user-meera' },
  { application_id: APP_SELLER, kind: 'terms', enabled: true, languages: ['en'], version: 0 },
  { application_id: APP_SELLER, kind: 'legitimate_uses', enabled: true, version: 1, published: 70, published_by: 'user-meera' }
];
