// The consent vault: people who used a consent screen, and every decision
// they made. A person's current state for a purpose is their latest event.
// The vault totals on Monitor are counted from these events.
//
// Each event is written as one row:
//   [purpose key, 'accepted' | 'withdrawn', days ago, screen id, screen version, channel, language]
// Channels: web, app, api, admin, ivr, assisted. Admin events have no screen.
//
// No one has a "Festive offers" consent: its screen was never
// published (story 1), yet the campaign still sends their data out.
import { APP_STORE, APP_REWARDS, APP_SELLER } from './company.js';

export const PRINCIPALS = [
  // --- Store -------------------------------------------------------------
  {
    id: 'principal-shruti', application_id: APP_STORE, name: 'Shruti Deshpande', external_user_id: 'cust-10482', masked_email: 'sh•••@example.com',
    events: [
      ['account_signup', 'accepted', 310, 'SCR-001', 1, 'web', 'en'],
      ['order_delivery', 'accepted', 66, 'SCR-002', 1, 'web', 'en'],
      ['payments', 'accepted', 66, 'SCR-002', 1, 'web', 'en']
    ]
  },
  {
    id: 'principal-ramesh', application_id: APP_STORE, name: 'Ramesh Yadav', external_user_id: 'cust-11027', masked_email: 'ra•••@example.com',
    events: [
      ['account_signup', 'accepted', 140, 'SCR-001', 1, 'app', 'hi'],
      ['order_delivery', 'accepted', 60, 'SCR-002', 1, 'app', 'hi'],
      ['payments', 'accepted', 60, 'SCR-002', 1, 'app', 'hi']
    ]
  },
  {
    id: 'principal-sourav', application_id: APP_STORE, name: 'Sourav Banerjee', external_user_id: 'cust-11305', masked_email: 'so•••@example.com',
    events: [
      ['account_signup', 'accepted', 90, 'SCR-001', 2, 'web', 'bn'],
      ['order_delivery', 'accepted', 55, 'SCR-002', 1, 'web', 'bn'],
      ['payments', 'accepted', 55, 'SCR-002', 1, 'web', 'bn']
    ]
  },
  {
    id: 'principal-imran', application_id: APP_STORE, name: 'Imran Qureshi', external_user_id: 'cust-09876', masked_email: 'im•••@example.com',
    events: [
      ['account_signup', 'accepted', 400, 'SCR-001', 1, 'web', 'en'],
      ['order_delivery', 'accepted', 64, 'SCR-002', 1, 'web', 'en'],
      ['payments', 'accepted', 64, 'SCR-002', 1, 'web', 'en'],
      ['payments', 'withdrawn', 36, 'SCR-002', 1, 'web', 'en']
    ]
  },
  {
    id: 'principal-kavita', application_id: APP_STORE, name: 'Kavita Reddy', external_user_id: 'cust-12210', masked_email: 'ka•••@example.com',
    events: [
      ['account_signup', 'accepted', 45, 'SCR-001', 2, 'app', 'en'],
      ['order_delivery', 'accepted', 44, 'SCR-002', 1, 'app', 'en']
    ]
  },
  {
    id: 'principal-rahul', application_id: APP_STORE, name: 'Rahul Gupta', external_user_id: 'cust-12544', masked_email: 'ra•••@example.com',
    events: [
      ['account_signup', 'accepted', 30, 'SCR-001', 2, 'web', 'en'],
      ['order_delivery', 'accepted', 29, 'SCR-002', 1, 'web', 'en'],
      ['payments', 'accepted', 29, 'SCR-002', 1, 'web', 'en']
    ]
  },
  {
    id: 'principal-sunita', application_id: APP_STORE, name: 'Sunita Das', external_user_id: 'cust-12690', masked_email: 'su•••@example.com',
    events: [
      ['account_signup', 'accepted', 21, 'SCR-001', 2, 'web', 'bn'],
      ['order_delivery', 'accepted', 21, 'SCR-002', 1, 'web', 'bn'],
      ['order_delivery', 'withdrawn', 6, 'SCR-002', 1, 'web', 'bn']
    ]
  },
  {
    id: 'principal-manoj', application_id: APP_STORE, name: 'Manoj Patil', external_user_id: 'cust-12811', masked_email: 'ma•••@example.com',
    events: [
      ['account_signup', 'accepted', 14, 'SCR-001', 2, 'app', 'en'],
      ['payments', 'accepted', 13, 'SCR-002', 1, 'app', 'en']
    ]
  },
  {
    id: 'principal-fatima', application_id: APP_STORE, name: 'Fatima Khan', external_user_id: 'cust-12902', masked_email: 'fa•••@example.com',
    events: [
      ['account_signup', 'accepted', 8, 'SCR-001', 2, 'web', 'hi'],
      ['order_delivery', 'accepted', 8, 'SCR-002', 1, 'web', 'hi'],
      ['payments', 'accepted', 8, 'SCR-002', 1, 'web', 'hi']
    ]
  },
  {
    id: 'principal-suresh', application_id: APP_STORE, name: 'Suresh Kumar', external_user_id: 'cust-13015', masked_email: 'su•••@example.com',
    events: [
      ['account_signup', 'accepted', 3, null, null, 'assisted', 'en'],
      ['account_signup', 'withdrawn', 1, null, null, 'admin', 'en']
    ]
  },

  // --- Rewards -----------------------------------------------------------
  {
    id: 'principal-arjun', application_id: APP_REWARDS, name: 'Arjun Nair', external_user_id: 'member-3301', masked_email: 'ar•••@example.com',
    events: [
      ['loyalty_points', 'accepted', 120, 'SCR-004', 1, 'app', 'en'],
      ['loyalty_points', 'withdrawn', 52, 'SCR-004', 1, 'app', 'en']
    ]
  },
  {
    id: 'principal-divya', application_id: APP_REWARDS, name: 'Divya Nair', external_user_id: 'member-3418', masked_email: 'di•••@example.com',
    events: [['loyalty_points', 'accepted', 47, 'SCR-004', 1, 'app', 'en']]
  },
  {
    id: 'principal-gaurav', application_id: APP_REWARDS, name: 'Gaurav Mishra', external_user_id: 'member-3522', masked_email: 'ga•••@example.com',
    events: [['loyalty_points', 'accepted', 33, 'SCR-004', 1, 'app', 'hi']]
  },
  {
    id: 'principal-ritu', application_id: APP_REWARDS, name: 'Ritu Saxena', external_user_id: 'member-3610', masked_email: 'ri•••@example.com',
    events: [['loyalty_points', 'accepted', 12, 'SCR-004', 1, 'web', 'hi']]
  },

  // --- Seller Hub --------------------------------------------------------
  {
    id: 'principal-pooja', application_id: APP_SELLER, name: 'Pooja Agarwal', external_user_id: 'seller-0871', masked_email: 'po•••@example.com',
    events: [
      ['seller_verification', 'accepted', 75, 'SCR-005', 1, 'web', 'en'],
      ['seller_payouts', 'accepted', 75, 'SCR-005', 1, 'web', 'en']
    ]
  },
  {
    id: 'principal-harish', application_id: APP_SELLER, name: 'Harish Chandra', external_user_id: 'seller-0902', masked_email: 'ha•••@example.com',
    events: [
      ['seller_verification', 'accepted', 40, 'SCR-005', 1, 'web', 'en'],
      ['seller_payouts', 'accepted', 40, 'SCR-005', 1, 'web', 'en']
    ]
  },
  {
    id: 'principal-meenakshi', application_id: APP_SELLER, name: 'Meenakshi Sundaram', external_user_id: 'seller-0955', masked_email: 'me•••@example.com',
    events: [['seller_verification', 'accepted', 9, 'SCR-005', 1, 'web', 'en']]
  }
];
