// STATIC FIXTURE — swap to the API layer (src/api/notices.api.js) when dynamic data lands.
// Values transcribed from /references screenshots (Notice design).

export const NOTICES = {
  crumb: 'Consent-notice coverage & quality · S.5(1) · S.5(2) · S.5(3)',
  intro: 'Notice coverage and design quality under S.5(1) elements, S.5(2) legacy consent, and S.5(3) languages.',
  needs_design: [
    {
      key: 'ConsentNoticeAndRecording', ropa: 'ROPA-001', app: 'apnaMarket', pii_line: '2 PII types',
      status: 'no notice', ref: 'S.5(1)',
      about: 'This processing activity collects personal data but is not linked to any privacy notice in the graph. Under S.5(1) every consent request must be preceded or accompanied by a notice — consents recorded for this activity are exposed until one exists.',
      covers: {
        pii: ['DeviceIdentifier', 'IPAddress'],
        purpose: 'Serves the active privacy notice and purpose catalog, and records every consent decision (with IP + user-agent as audit evidence) through the single write path POST /api/consents/decisions.',
        datastores: 'AnalyticsEvent; ConsentEvent',
        recipients: 'None identified'
      },
      lacks: [
        { ok: false, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: false, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
        { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
        { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
      ],
      draft: `PRIVACY NOTICE — DRAFT · ConsentNoticeAndRecording
Data Fiduciary: Reddington-Demo (apnaMarket)

1. What we collect and why  [S.5(1)(i)]
   Personal data: DeviceIdentifier, IPAddress
   Purpose: Serves the active privacy notice and purpose catalog, and records every consent decision (with IP + user-agent as audit evidence) through the single write path POST /api/consents/decisions.

2. Who receives it
   None identified

3. Your rights  [S.11–S.14]
   Access a summary of your data; correct or erase it; withdraw consent at any time, as easily as you gave it.  [S.5(1)(ii)]

4. Grievance & complaints
   Grievance Officer: grievance@reddington.example
   If unsatisfied, complain to the Data Protection Board of India (DPBI).  [S.5(1)(iii)]

5. Languages
   This notice is available in English and the 22 languages of the Eighth Schedule.  [S.5(3)]`
    },
    {
      key: 'CustomerAccountRegistration', ropa: 'ROPA-002', app: 'apnaMarket', pii_line: '4 PII types',
      status: 'no notice', ref: 'S.5(1)',
      about: 'This processing activity collects personal data but is not linked to any privacy notice in the graph. Under S.5(1) every consent request must be preceded or accompanied by a notice.',
      covers: {
        pii: ['EmailAddress', 'Name', 'Password', 'PhoneNumber'],
        purpose: 'Collects name, email, phone and password at sign-up, hashes the password, creates the User row, and enrolls the new customer into a third-party CRM.',
        datastores: 'EmailLog; Order; User',
        recipients: 'CRM_Segment_Klaviyo (crm)'
      },
      lacks: [
        { ok: false, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: false, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
        { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
        { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
      ],
      draft: `PRIVACY NOTICE — DRAFT · CustomerAccountRegistration
Data Fiduciary: Reddington-Demo (apnaMarket)

1. What we collect and why  [S.5(1)(i)]
   Personal data: EmailAddress, Name, Password, PhoneNumber
   Purpose: Collects name, email, phone and password at sign-up, hashes the password, creates the User row, and enrolls the new customer into a third-party CRM.

2. Who receives it
   CRM_Segment_Klaviyo (crm)

3. Your rights  [S.11–S.14]
   Access a summary of your data; correct or erase it; withdraw consent at any time, as easily as you gave it.  [S.5(1)(ii)]

4. Grievance & complaints
   Grievance Officer: grievance@reddington.example
   If unsatisfied, complain to the Data Protection Board of India (DPBI).  [S.5(1)(iii)]`
    },
    {
      key: 'ProfileManagement', ropa: 'ROPA-008', app: 'apnaMarket', pii_line: '4 PII types',
      status: 'no notice', ref: 'S.5(1)',
      about: 'This processing activity collects personal data but is not linked to any privacy notice in the graph. Under S.5(1) every consent request must be preceded or accompanied by a notice.',
      covers: {
        pii: ['EmailAddress', 'Name', 'PhoneNumber', 'PostalAddress'],
        purpose: 'Lets the principal view and edit profile fields (name, phone, addresses); every change is written to the User and Address rows.',
        datastores: 'Address; EmailLog; Order; User',
        recipients: 'None identified'
      },
      lacks: [
        { ok: false, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: false, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
        { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
        { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
      ],
      draft: `PRIVACY NOTICE — DRAFT · ProfileManagement
Data Fiduciary: Reddington-Demo (apnaMarket)

1. What we collect and why  [S.5(1)(i)]
   Personal data: EmailAddress, Name, PhoneNumber, PostalAddress
   Purpose: Lets the principal view and edit profile fields; every change is written to the User and Address rows.

2. Who receives it
   None identified

3. Your rights  [S.11–S.14]  [S.5(1)(ii)]
4. Grievance & complaints  [S.5(1)(iii)]`
    },
    {
      key: 'TransactionalOrderCommunication', ropa: 'ROPA-010', app: 'apnaMarket', pii_line: '2 PII types',
      status: 'no notice', ref: 'S.5(1)',
      about: 'This processing activity collects personal data but is not linked to any privacy notice in the graph. Under S.5(1) every consent request must be preceded or accompanied by a notice.',
      covers: {
        pii: ['EmailAddress', 'Name'],
        purpose: 'Sends order confirmation and delivery-status emails for each placed order.',
        datastores: 'EmailLog; Order; User',
        recipients: 'AWS SES (email delivery)'
      },
      lacks: [
        { ok: false, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: false, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
        { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
        { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
      ],
      draft: `PRIVACY NOTICE — DRAFT · TransactionalOrderCommunication
Data Fiduciary: Reddington-Demo (apnaMarket)

1. What we collect and why  [S.5(1)(i)]
   Personal data: EmailAddress, Name
   Purpose: Sends order confirmation and delivery-status emails for each placed order.

2. Who receives it
   AWS SES (email delivery)

3. Your rights  [S.11–S.14]  [S.5(1)(ii)]
4. Grievance & complaints  [S.5(1)(iii)]`
    },
    {
      key: 'UserAuthentication', ropa: 'ROPA-011', app: 'apnaMarket', pii_line: '2 PII types',
      status: 'no notice', ref: 'S.5(1)',
      about: 'This processing activity collects personal data but is not linked to any privacy notice in the graph. Under S.5(1) every consent request must be preceded or accompanied by a notice.',
      covers: {
        pii: ['EmailAddress', 'Password'],
        purpose: 'Verifies credentials on login and records the auth event in the email log.',
        datastores: 'EmailLog; User',
        recipients: 'None identified'
      },
      lacks: [
        { ok: false, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: false, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
        { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
        { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
      ],
      draft: `PRIVACY NOTICE — DRAFT · UserAuthentication
Data Fiduciary: Reddington-Demo (apnaMarket)

1. What we collect and why  [S.5(1)(i)]
   Personal data: EmailAddress, Password
   Purpose: Verifies credentials on login and records the auth event in the email log.

2. Who receives it
   None identified

3. Your rights  [S.11–S.14]  [S.5(1)(ii)]
4. Grievance & complaints  [S.5(1)(iii)]`
    }
  ],
  needs_rework: [
    {
      key: 'Account creation & profile management', lang: 'हिन्दी', app: 'apnaMarket',
      line: 'published · 4 PII types · retention: Until account closure + 90 days',
      issues: '2 issues', status: 'rework',
      about: 'Published notice fails 2 design checks: purpose bundling flagged (S.6(1)) and DPBI complaint route missing (S.5(1)(iii)).',
      covers: {
        pii: ['EmailAddress', 'Name', 'Password', 'PhoneNumber'],
        purpose: 'Account creation & profile management for apnaMarket customers.',
        datastores: 'EmailLog; Order; User',
        recipients: 'CRM_Segment_Klaviyo (crm)'
      },
      lacks: [
        { ok: true, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: true, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
        { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
        { ok: false, text: 'Purposes unbundled — one consent per purpose', ref: 'S.6(1)' }
      ],
      draft: null
    },
    {
      key: 'Order placement, payment & delivery', lang: 'हिन्दी', app: 'apnaMarket',
      line: 'published · 6 PII types · retention: 7 years (tax/statutory) from date of transaction',
      issues: '2 issues', status: 'rework',
      about: 'Published notice fails 2 design checks: purpose bundling flagged (S.6(1)) and language coverage below S.5(3).',
      covers: {
        pii: ['EmailAddress', 'GeoLocation', 'Name', 'PaymentCardInfo', 'PhoneNumber', 'PostalAddress'],
        purpose: 'Order placement, payment & delivery for apnaMarket customers.',
        datastores: 'Address; EmailLog; Order; User; ViewEvent',
        recipients: 'Facebook_Pixel; Google_Analytics; LogisticsPartner_Delhivery; PaymentGateway_Razorpay'
      },
      lacks: [
        { ok: true, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: true, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
        { ok: false, text: 'Purposes unbundled — one consent per purpose', ref: 'S.6(1)' },
        { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
      ],
      draft: null
    },
    {
      key: 'Personalisation, marketing & promotional notifications', lang: 'English', app: 'apnaMarket',
      line: 'published · 3 PII types · retention: Until consent withdrawn or account closure',
      issues: '3 issues', status: 'rework',
      about: 'Published notice fails 3 design checks: purpose bundling (S.6(1)), DPBI route (S.5(1)(iii)) and language coverage (S.5(3)).',
      covers: {
        pii: ['BehavioralData', 'EmailAddress', 'Name'],
        purpose: 'Personalisation, marketing & promotional notifications.',
        datastores: 'EmailLog; Order; User; ViewEvent',
        recipients: 'CRM_Segment_Klaviyo (crm)'
      },
      lacks: [
        { ok: true, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
        { ok: false, text: 'Purposes unbundled — one consent per purpose', ref: 'S.6(1)' },
        { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
      ],
      draft: null
    },
    {
      key: 'Device analytics & consent audit', lang: 'English', app: 'apnaMarket',
      line: 'published · 3 PII types · retention: 18 months rolling from last analytics event',
      issues: '3 issues', status: 'rework',
      about: 'Published notice fails 3 design checks: purpose bundling (S.6(1)), grievance path clarity (S.5(1)(ii)) and language coverage (S.5(3)).',
      covers: {
        pii: ['DeviceIdentifier', 'DeviceInfo', 'IPAddress'],
        purpose: 'Device analytics & consent audit evidence.',
        datastores: 'AnalyticsEvent; ConsentEvent',
        recipients: 'Google_Analytics (analytics)'
      },
      lacks: [
        { ok: true, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
        { ok: false, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
        { ok: false, text: 'Purposes unbundled — one consent per purpose', ref: 'S.6(1)' },
        { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
      ],
      draft: null
    }
  ]
};
