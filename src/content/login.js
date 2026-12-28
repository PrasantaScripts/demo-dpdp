// Static content for the sign-in page (docs/DESIGN.md §9.1, SCREEN_SPECS §12).
//
// Everything here is bundled product information: no organization data, no
// counts and no records. The "DPDP moment" uses a fictional caller. Edit the
// words here; the layout lives in features/auth/LoginPage.jsx and
// features/auth/story/LoginStory.jsx.

export const SIGN_IN_COPY = Object.freeze({
  productName: 'DPDP Service Desk',
  title: 'Sign in to DPDP Service Desk',
  deployedFor: (organisationName) => `Deployed for ${organisationName}`,
  forgotPassword: 'Forgot your password? Contact your administrator.',
  accessPrompt: 'Need access or a locked module?',
  accessAction: 'Contact Humaineeti',
  selfHosted: 'Self-hosted in your environment',
  capsLockOn: 'Caps Lock is on',
  genericError: 'Email or password is incorrect'
});

export const STORY_HEADLINE = 'Run DPDP compliance from one desk.';
export const STORY_VALUE_LINE = 'Find personal data, answer requests on time, and prove it.';

/**
 * "A DPDP moment": one data-access request from first call to response, in
 * four steps. Each step names the UI fragment the story panel draws for it.
 * The caller is fictional.
 */
export const DPDP_MOMENT = Object.freeze({
  title: 'A DPDP moment',
  label: 'Example',
  caller: {
    name: 'सुनीता शर्मा',
    language: 'hi',
    requestId: 'DSAR-2026-126',
    requestType: 'Access request',
    channel: 'Phone',
    // What she says, and the desk's English rendering of it.
    transcript: 'मेरे बारे में आपके पास कौन सा डेटा है?',
    translation: 'What data do you hold about me?'
  },
  // Three systems the lineage graph finds her data in.
  lineage: [
    { system: 'Customer CRM', detail: 'Name, phone' },
    { system: 'Orders database', detail: 'Address, order history' },
    { system: 'SMS gateway', detail: 'Phone, delivery logs' }
  ],
  respondedOnDay: 6,
  windowDays: 90,
  steps: [
    { id: 'ask', label: 'Caller asks', text: 'A caller asks in Hindi what data you hold about her.' },
    { id: 'verify', label: 'Transcribed', text: 'The desk transcribes the call and verifies her identity.' },
    { id: 'find', label: 'Data found', text: 'The lineage graph finds her data across three systems.' },
    { id: 'respond', label: 'Responded', text: 'You respond well inside the 90-day window.' }
  ]
});

/** How long each moment step stays on screen. */
export const MOMENT_STEP_MS = 4000;

export const GETTING_STARTED = Object.freeze([
  'Connect sources',
  'Build the lineage graph',
  'Review your RoPA',
  'Fix violations',
  'Run requests and consent'
]);

export const DPDP_ESSENTIALS = Object.freeze([
  { topic: 'Notice', line: 'Tell people what you collect and why, before you collect it.', clause: 'S.5' },
  { topic: 'Consent', line: 'Free, specific and informed, and as easy to withdraw as to give.', clause: 'S.6' },
  { topic: 'Principal rights', line: 'Access, correction, erasure, grievance and nomination.', clause: 'S.11–14' },
  { topic: 'Processors', line: 'Engage processors only under a valid contract.', clause: 'S.8(2)' },
  { topic: 'Breach duty', line: 'Report a personal data breach to the Board and each person affected.', clause: 'S.8(6)' }
]);
