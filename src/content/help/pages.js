// "About this page" content, one entry per route (docs/DESIGN.md §10).
// English first; structured so a Hindi version can sit beside it later.
// Clause references are plain strings ("S.6(1)") and link to Clause ↔ Control.

/**
 * @typedef {Object} PageHelp
 * @property {string} title
 * @property {string} purpose          what this page is for (two short lines)
 * @property {string[]} steps          how to use it, 3–6 steps
 * @property {string[]} clauses        DPDP clauses involved
 * @property {{ term: string, meaning: string }[]} terms
 */

/** @type {Record<string, PageHelp>} keyed by route path */
export const PAGE_HELP = {
  '/monitor': {
    title: 'Monitor',
    purpose: 'Your compliance posture on one screen: the score, open violations, requests and consent. Every number opens the screen behind it, already filtered.',
    steps: [
      'Read the four headline metrics first; each shows the change since the previous analysis run when history exists.',
      'Work the "Needs attention" list from the top: it is sorted by severity, then age.',
      'Open a violation to see the clause it breaks and where in the lineage it happens.',
      'Use the right-hand panels to check request deadlines, vendor contracts and the consent record vault.'
    ],
    clauses: ['S.5', 'S.6', 'S.8(5)', 'S.8(6)'],
    terms: [
      { term: 'Analysis run', meaning: 'One scan of your systems that builds the lineage graph and finds violations.' },
      { term: 'Compliance score', meaning: 'The share of automated checks that pass in the latest run.' }
    ]
  },
  '/dsar': {
    title: 'DSAR desk',
    purpose: 'Answer data-principal requests (access, correction, erasure, grievance) inside the legal window, in the language they were made in.',
    steps: [
      'Pick a request from the queue; overdue and due-soon requests are marked.',
      'Verify the requester\'s identity before you act on anything.',
      'Use "Personal data located" to see what the lineage graph found about them, system by system.',
      'Draft the response, check it, then send it and mark the request responded.'
    ],
    clauses: ['S.11', 'S.12', 'S.13', 'S.14'],
    terms: [
      { term: 'Data principal', meaning: 'The person the personal data is about.' },
      { term: 'DSAR', meaning: 'Data-subject access request: any request a principal makes about their data.' }
    ]
  },
  '/consent': {
    title: 'Consent manager',
    purpose: 'Design the screens that ask people for consent, one toggle per purpose, and publish them to your applications.',
    steps: [
      'Start a new screen from a starting point, a copy of an existing screen, or blank.',
      'Add the purposes you need consent for; each must already have a published notice.',
      'Choose languages and translate, then check the live preview in each language.',
      'Fix any failed checks, then request approval or approve and publish.'
    ],
    clauses: ['S.5(1)', 'S.6(1)', 'S.6(3)', 'S.6(4)'],
    terms: [
      { term: 'Purpose', meaning: 'Why you process the data. Consent is asked for each purpose separately.' },
      { term: 'Widget type', meaning: 'How the screen appears in your app: a consent banner on the first visit, and the preference centre where people change their mind.' },
      { term: 'Launcher', meaning: 'The round button in the corner of every page that opens the preference centre.' },
      { term: 'Preference centre', meaning: 'Where people see and withdraw the consents they gave.' }
    ]
  },
  '/vault': {
    title: 'Consent vault',
    purpose: 'Every consent people have given or withdrawn, by purpose or by PII type, with the people behind each one and their full history.',
    steps: [
      'Switch between "By purpose" and "By PII type" to see what people agreed to and what data it covers.',
      'Select a row to see who holds it now; page through them 50 at a time.',
      'Select a person, or search for one by name, email or ID, to see every action they took and download their signed receipt.',
      'With "Record consent", record a decision made by phone or on paper, with a note saying why.'
    ],
    clauses: ['S.6(1)', 'S.6(4)', 'S.6(10)'],
    terms: [
      { term: 'Consent', meaning: 'One person agreeing to one purpose. A PII type counts it once for each purpose that collects it.' },
      { term: 'Withdrawal', meaning: 'Consent taken back. It stays on the ledger, so the record shows it was once given.' },
      { term: 'Receipt', meaning: 'A signed copy of what the person agreed to, in the words on the screen, that you can hand to them or a regulator.' }
    ]
  },
  '/screens': {
    title: 'Consent screens',
    purpose: 'Every consent screen with its versions and checks, including archived ones.',
    steps: [
      'Select a screen to see its purposes and checks.',
      'Archive a screen you no longer use.',
      'Design and publish screens in Consent manager.'
    ],
    clauses: ['S.6(1)'],
    terms: []
  },
  '/vendors': {
    title: 'Vendor desk',
    purpose: 'Every processor that receives personal data, what it receives, and whether the contract covers what the law requires.',
    steps: [
      'Use the views to find vendors that need attention.',
      'Open a vendor to see the personal data it receives and the activities that send it.',
      'Work through the contract checklist and mark the contract active when it is in place.'
    ],
    clauses: ['S.8(2)', 'S.16'],
    terms: [
      { term: 'Data processor', meaning: 'A company that processes personal data on your behalf.' },
      { term: 'DPA', meaning: 'Data processing agreement: the contract that binds a processor.' }
    ]
  },
  '/notices': {
    title: 'Notice design',
    purpose: 'Write, translate and publish the privacy notices that tell people what you collect and why.',
    steps: [
      'Start with purposes that have no notice, then notices that need rework.',
      'Open one to see which required elements it covers and which it lacks.',
      'Generate or write the notice, translate it, and fix any failed checks.',
      'Request approval, or approve and publish.'
    ],
    clauses: ['S.5(1)', 'S.5(2)', 'S.5(3)'],
    terms: [
      { term: 'Notice', meaning: 'What you must tell people before or when you ask for their consent.' }
    ]
  },
  '/notices/policies': {
    title: 'Policies & legal',
    purpose: 'The privacy policy, terms and cookie policy of the selected application, and the uses of personal data that need no consent.',
    steps: [
      'Switch on each document you want on your consent screens, under "More information".',
      'Link to your own page, or write the text here — the AI can draft it from your notices, purposes and listed cookies.',
      'Fill in any [[blanks]], translate it into your screens\' languages, then publish.',
      'Mark purposes that are legitimate uses under Section 7. They are listed on the screens, never asked for.'
    ],
    clauses: ['S.5', 'S.7'],
    terms: [
      { term: 'Legitimate use', meaning: 'A use of personal data that Section 7 allows without consent, such as an employer\'s payroll or a medical emergency.' },
      { term: 'Public page', meaning: 'The address where a published document written here can be read by anyone.' }
    ]
  },
  '/ropa': {
    title: 'RoPA register',
    purpose: 'The record of processing activities: what personal data each activity uses, where it goes and on what basis.',
    steps: [
      'Search by activity, data type or data store.',
      'Filter for gaps: missing notices, cross-border transfers, children\'s data.',
      'Open a record to review it section by section.'
    ],
    clauses: ['S.8', 'S.9', 'S.16'],
    terms: [
      { term: 'RoPA', meaning: 'Record of processing activities.' }
    ]
  },
  '/clauses': {
    title: 'Clause ↔ Control',
    purpose: 'Each clause of the Act, what it requires, and the controls that meet it.',
    steps: [
      'Jump to a chapter, or search by clause or control.',
      'Filter for unmapped clauses to find gaps.',
      'Hover a control to preview it; open it for detail.'
    ],
    clauses: [],
    terms: [
      { term: 'Control', meaning: 'A measure you have in place that meets one or more clauses.' }
    ]
  },
  '/rca': {
    title: 'Root cause',
    purpose: 'Trace each violation through the lineage graph to the exact step where personal data went wrong.',
    steps: [
      'Narrow the list with the facets on the left or the search box.',
      'Select a violation; its detail stays in view while you move through the list with ↑ and ↓.',
      'Open the Lineage tab to see the broken step, marked in red.',
      'Use "Show related" to find other violations on the same data store or lineage.'
    ],
    clauses: ['S.6', 'S.8(5)', 'S.8(6)'],
    terms: [
      { term: 'Lineage', meaning: 'The path personal data takes from where it is collected to where it ends up.' }
    ]
  },
  '/profile': {
    title: 'Profile',
    purpose: 'Your name and password.',
    steps: ['Change your name and save.', 'Set a new password; other devices are signed out.'],
    clauses: [],
    terms: []
  },
  '/settings': {
    title: 'Settings',
    purpose: 'Your organization, applications, people, developer keys and records.',
    steps: [
      'Pick a section on the left, or search for a setting.',
      'Changes to a form are saved with the save bar at the bottom.'
    ],
    clauses: [],
    terms: []
  },
  '/settings/appearance': {
    title: 'Appearance',
    purpose: 'How the desk looks in this browser: the theme, how dense tables are, and whether things move.',
    steps: [
      'Pick Light, Dark or System. System follows your computer\'s setting.',
      'Choose comfortable or compact rows. Tables use it until you set a density on the table itself.',
      'Turn on reduced motion to remove movement, or let it follow your computer.',
      'Changes apply at once and are remembered in this browser only.'
    ],
    clauses: [],
    terms: []
  },
  '/settings/organization': {
    title: 'Organization',
    purpose: 'The names your notices and records use, and the DPO or grievance contact a data principal can reach.',
    steps: [
      'Check the legal name; notices give it as the data fiduciary.',
      'Set the DPO or grievance contact with an email or a phone. Consent screens cannot be published without one.',
      'Save with the save bar at the bottom.',
      'Below the form, see which modules this deployment has and how to reach Humaineeti.'
    ],
    clauses: ['S.6(3)', 'S.8(10)'],
    terms: [
      { term: 'Data fiduciary', meaning: 'The organization that decides why and how personal data is processed.' },
      { term: 'Grievance officer', meaning: 'The person a data principal contacts with a complaint.' }
    ]
  },
  '/settings/applications': {
    title: 'Applications',
    purpose: 'The products this deployment covers. Screens, notices and requests belong to one application.',
    steps: [
      'Add an application for each product that collects personal data.',
      'Switch between applications from the switcher at the top of the sidebar.',
      'Archive an application you no longer run; its records stay.'
    ],
    clauses: [],
    terms: []
  },
  '/settings/users': {
    title: 'Users & roles',
    purpose: 'The people who use this desk and what each of them may do.',
    steps: [
      'Add a person with their email and a role.',
      'Change what someone can do, or reset their password.',
      'Create a custom role when the built-in ones do not fit.'
    ],
    clauses: [],
    terms: [
      { term: 'DPO', meaning: 'Data Protection Officer: answers for the organization\'s data protection and approves screens and notices.' }
    ]
  },
  '/settings/api-keys': {
    title: 'API keys',
    purpose: 'Keys for the consent SDK in your applications and for analysis uploads.',
    steps: [
      'Create an SDK key for each application that shows consent screens.',
      'Create an analysis key for the analysis agents that upload runs.',
      'Copy a new key at once; it is shown only one time.',
      'Rotate or revoke a key that may have leaked.'
    ],
    clauses: [],
    terms: []
  },
  '/settings/analysis-runs': {
    title: 'Analysis runs',
    purpose: 'Each scan of your systems and the lineage graph it built. Monitor, RoPA and Root cause read the latest run.',
    steps: [
      'Let the analysis agents upload a run with an analysis key.',
      'Open a run to see what it found and how big the graph is.',
      'Push a new run after your systems change.'
    ],
    clauses: [],
    terms: [
      { term: 'Lineage', meaning: 'The path personal data takes from where it is collected to where it ends up.' }
    ]
  },
  '/settings/webhooks': {
    title: 'Webhooks',
    purpose: 'Where request and consent events are delivered in your own systems.',
    steps: [
      'Add an endpoint and choose the events it receives.',
      'Copy the signing secret and check every delivery with it.',
      'Open the deliveries to see what was sent and how your endpoint answered.'
    ],
    clauses: [],
    terms: []
  },
  '/settings/sdk-guide': {
    title: 'SDK guide',
    purpose: 'How to add consent screens and the preference centre to your application, in JavaScript or PHP.',
    steps: [
      'Create an SDK key in API keys.',
      'Load the SDK and call init with the key.',
      'Identify the signed-in user, then show the screen by its ID.',
      'The launcher opens the preference centre on every page; add a "My consents" link of your own if you prefer.'
    ],
    clauses: ['S.6(4)'],
    terms: []
  },
  '/settings/audit': {
    title: 'Audit log',
    purpose: 'Every change made in this desk: who made it, when, and what it changed.',
    steps: [
      'Filter by person, action or date.',
      'Open an entry to see the values before and after.'
    ],
    clauses: [],
    terms: []
  },
  '/settings/retention': {
    title: 'Retention',
    purpose: 'Records kept past the retention date their purpose allows.',
    steps: [
      'Review each record past its date.',
      'Erase it, or record why it must be kept longer.'
    ],
    clauses: ['S.8(7)'],
    terms: []
  },
  '/settings/ai-usage': {
    title: 'AI usage',
    purpose: 'What the AI writer and translation have cost, by month and by feature.',
    steps: [
      'Pick a period to see its total.',
      'Compare features to see where the cost comes from.'
    ],
    clauses: [],
    terms: []
  },
  '/settings/about': {
    title: 'About',
    purpose: 'Which version of DPDP Service Desk runs here, its licence, and how to reach Humaineeti.',
    steps: [
      'Give the version and build when you contact support.',
      'See the open-source packages the desk is built with and their licences.'
    ],
    clauses: [],
    terms: []
  },
  '/help': {
    title: 'Help centre',
    purpose: 'Guides for each module, a DPDP glossary, keyboard shortcuts and what changed in each release.',
    steps: [
      'Search for a word such as "withdraw" or "DSAR".',
      'Follow the getting-started checklist if you are new.',
      'Open a guide for the job you are doing.'
    ],
    clauses: [],
    terms: []
  },
  '/help/getting-started': {
    title: 'Getting started',
    purpose: 'Five steps from connecting your systems to answering requests.',
    steps: [
      'Work through the steps in order.',
      'Steps the desk can see in your data are ticked for you.',
      'Tick the others yourself when they are done; the ticks are remembered in this browser.'
    ],
    clauses: [],
    terms: []
  },
  '/help/glossary': {
    title: 'Glossary',
    purpose: 'The DPDP words this desk uses, in plain language, with the clause each comes from.',
    steps: ['Search or scroll to a term.', 'Select a clause to see it in Clause ↔ Control.'],
    clauses: [],
    terms: []
  },
  '/help/shortcuts': {
    title: 'Keyboard shortcuts',
    purpose: 'Every keyboard shortcut in the desk.',
    steps: ['Press ? anywhere outside a text field to see them in a dialog.'],
    clauses: [],
    terms: []
  },
  '/help/whats-new': {
    title: 'What\'s new',
    purpose: 'What changed in each release, newest first.',
    steps: ['Read the latest release at the top.'],
    clauses: [],
    terms: []
  },
  '/help/about': {
    title: 'About DPDP Service Desk',
    purpose: 'The version that runs here, its licence and how to reach Humaineeti.',
    steps: ['Give the version and build when you contact support.'],
    clauses: [],
    terms: []
  }
};

/** Help for a pathname: exact route first, then its section (/settings/users → /settings). */
export function helpForPath(pathname) {
  if (PAGE_HELP[pathname]) return PAGE_HELP[pathname];
  const section = `/${pathname.split('/')[1] || ''}`;
  return PAGE_HELP[section] || null;
}
