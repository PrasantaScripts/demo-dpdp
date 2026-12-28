// Help centre guides, one or more per module (docs/SCREEN_SPECS.md §14).
// Each guide is a short, ordered walk through one job. English first; a Hindi
// list can sit beside it under `hi` later.
//
// `forPaths` ties a guide to the pages it explains: "About this page" links to
// it as "Open full guide", and the Help menu's "Guide for this page" uses the
// same page help.

/**
 * @typedef {Object} GuideSection
 * @property {string} heading
 * @property {string[]} [paragraphs]
 * @property {string[]} [steps]        numbered steps
 *
 * @typedef {Object} Guide
 * @property {string} id               /help/guides/<id>
 * @property {string} title
 * @property {string} summary          one line for lists and search results
 * @property {string} moduleId         config/modules.js id, or 'settings'
 * @property {string[]} forPaths       routes this guide explains
 * @property {string[]} clauses        DPDP clauses involved
 * @property {GuideSection[]} sections
 */

/** @type {Record<string, Guide[]>} */
const GUIDES_BY_LOCALE = {
  en: [
    {
      id: 'read-monitor',
      title: 'How to read Monitor',
      summary: 'Your compliance posture on one screen, and where to start each morning.',
      moduleId: 'monitor',
      forPaths: ['/monitor'],
      clauses: ['S.5', 'S.6', 'S.8(5)', 'S.8(6)'],
      sections: [
        {
          heading: 'What the numbers mean',
          paragraphs: [
            'The compliance score is the share of automated checks that pass in the latest analysis run. When an earlier run exists, each headline number shows how it changed.',
            'Every number opens the screen behind it, already filtered, so you can act on it straight away.'
          ]
        },
        {
          heading: 'A daily routine',
          steps: [
            'Read the four headline metrics.',
            'Work the "Needs attention" list from the top; it is sorted by severity, then age.',
            'Open a violation to see the clause it breaks and the step in the lineage where it happens.',
            'Check request deadlines and vendor contracts in the panels on the right.'
          ]
        }
      ]
    },
    {
      id: 'handle-a-dsar',
      title: 'How to handle a DSAR end to end',
      summary: 'From a data principal\'s request to a sent response, inside the legal window.',
      moduleId: 'dsar',
      forPaths: ['/dsar'],
      clauses: ['S.11', 'S.12', 'S.13', 'S.14', 'S.8(10)'],
      sections: [
        {
          heading: 'Before you start',
          paragraphs: [
            'A data principal can ask to access, correct, complete, update or erase their personal data, nominate someone, or raise a grievance. Each request is answered in the language it was made in.',
            'Requests that arrive by email, phone or voice are logged here, so every request has one owner and one deadline.'
          ]
        },
        {
          heading: 'Log and verify',
          steps: [
            'Use "Log new request" for a request that arrived outside the app. Choose the type, the channel and the language, and add the principal\'s name and email.',
            'Open the request from the queue. Overdue and due-soon requests are marked.',
            'Verify the requester\'s identity before you act on anything. A request you cannot verify is rejected with a reason.'
          ]
        },
        {
          heading: 'Find the data',
          steps: [
            'Select "Start work" to take the request.',
            'Read "Personal data located": what the lineage graph found about this person, system by system.',
            'For an erasure, check each location and the vendors that receive the data; erasure must reach processors too.'
          ]
        },
        {
          heading: 'Respond and close',
          steps: [
            'Read the assisted response draft, in the principal\'s language and in English, and edit it until it is right.',
            'Select "Send & close request". The request moves to Responded and the audit log records who sent it.',
            'If the principal is not satisfied, they can complain to the grievance officer and then to the Data Protection Board.'
          ]
        }
      ]
    },
    {
      id: 'design-a-consent-screen',
      title: 'How to design a consent screen',
      summary: 'One toggle per purpose, translated, checked and published to your application.',
      moduleId: 'consent',
      forPaths: ['/consent', '/screens'],
      clauses: ['S.5(1)', 'S.6(1)', 'S.6(3)', 'S.6(4)'],
      sections: [
        {
          heading: 'Before you start',
          paragraphs: [
            'Every purpose on a screen needs a published notice. Write and publish those first in Notice design.',
            'Set the DPO or grievance contact in Settings → Organization; a screen cannot be published without an email or phone there.'
          ]
        },
        {
          heading: 'Build the screen',
          steps: [
            'In Consent manager, start a new screen from a starting point, a copy of an existing screen, or blank.',
            'Every screen is a consent banner and its preference centre: the banner asks on the first visit, the preference centre is where people change their mind.',
            'Add the purposes you need consent for. Each one is its own toggle, and none is ticked in advance.',
            'Set the brand accent and the launcher (the round button that opens the preference centre), and check the live preview. The preview draws the screen exactly as the SDK will.'
          ]
        },
        {
          heading: 'Translate and check',
          steps: [
            'Pick the languages your users read and translate them. Check the preview in each language.',
            'Fix every failed check. The checks cover the rights line (withdraw, grievance, Board), both buttons, the View notice link and the data each purpose asks for.'
          ]
        },
        {
          heading: 'Approve and publish',
          steps: [
            'Request approval. An Organization Admin or DPO approves, or approves and publishes in one step.',
            'Publishing freezes a version. Editing it later starts the next version; people keep seeing the published one until you publish again.',
            'Add the screen to your app with the SDK guide in Settings. The launcher gives people the preference centre, where they can withdraw, on every page.'
          ]
        }
      ]
    },
    {
      id: 'look-up-consent',
      title: 'How to look up who consented',
      summary: 'Find who agreed to a purpose, what data it covers, and prove it with a signed receipt.',
      moduleId: 'vault',
      forPaths: ['/vault'],
      clauses: ['S.6(1)', 'S.6(4)', 'S.6(10)'],
      sections: [
        {
          heading: 'What the vault holds',
          paragraphs: [
            'Every answer people give on a published consent screen is written to the vault: who agreed to which purpose, on which screen version, in which language. A withdrawal does not delete the record; it is added to it.',
            'A consent is one person and one purpose. A PII type counts it once for every purpose that collects that data.'
          ]
        },
        {
          heading: 'Find the people',
          steps: [
            'Read the figures at the top: active consents, withdrawals and the withdrawal rate for the application you have selected.',
            'Use "By purpose" to see each purpose, or "By PII type" to see which purposes collect a kind of data.',
            'Select a row to see who holds it now, newest first, 50 at a time.',
            'Search by name, email or ID to find one person directly.'
          ]
        },
        {
          heading: 'Prove it',
          steps: [
            'Open a person to see every action they took, newest first, with the screen and version they answered.',
            'Download their receipt: a signed copy of what they agreed to, which shows if anyone changes it.',
            'If they gave or withdrew consent by phone or on paper, record it with "Record a decision" and say why in the note. You need the "Record consent" permission.'
          ]
        }
      ]
    },
    {
      id: 'review-a-vendor',
      title: 'How to review a vendor contract',
      summary: 'Check what each processor receives and whether its contract covers it.',
      moduleId: 'vendors',
      forPaths: ['/vendors'],
      clauses: ['S.8(2)', 'S.16'],
      sections: [
        {
          heading: 'Steps',
          steps: [
            'Use the views to find vendors that need attention, such as contracts that are missing or expiring.',
            'Open a vendor to see the personal data it receives and the activities that send it.',
            'Work through the contract checklist. A processor may only process data under a valid contract.',
            'Mark the contract active when it is signed and in place.'
          ]
        }
      ]
    },
    {
      id: 'write-a-notice',
      title: 'How to write a privacy notice',
      summary: 'Cover everything S.5 requires, translate it and publish it.',
      moduleId: 'notices',
      forPaths: ['/notices'],
      clauses: ['S.5(1)', 'S.5(2)', 'S.5(3)'],
      sections: [
        {
          heading: 'Steps',
          steps: [
            'Start with purposes that have no notice, then notices that need rework.',
            'Generate a draft or write your own. It must name the data collected, the purpose, how to withdraw, how to complain and how to reach the Board.',
            'Translate it into every language you offer, and fix any failed checks.',
            'Request approval, or approve and publish if you may.'
          ]
        }
      ]
    },
    {
      id: 'keep-ropa-current',
      title: 'How to keep your RoPA current',
      summary: 'Review the record of processing activities after every analysis run.',
      moduleId: 'ropa',
      forPaths: ['/ropa'],
      clauses: ['S.8', 'S.9', 'S.16'],
      sections: [
        {
          heading: 'Steps',
          steps: [
            'Search by activity, data type or data store.',
            'Filter for gaps: missing notices, cross-border transfers and children\'s data.',
            'Open a record and review it section by section.',
            'Push a new analysis run after your systems change, so the register follows them.'
          ]
        }
      ]
    },
    {
      id: 'map-clauses',
      title: 'How to use Clause ↔ Control',
      summary: 'See what each clause requires and the controls that meet it.',
      moduleId: 'clauses',
      forPaths: ['/clauses'],
      clauses: [],
      sections: [
        {
          heading: 'Steps',
          steps: [
            'Jump to a chapter, or search by clause or control.',
            'Filter for unmapped clauses to find the gaps.',
            'Hover a control to preview it; open it for the full detail.'
          ]
        }
      ]
    },
    {
      id: 'trace-a-violation',
      title: 'How to trace a violation to its root cause',
      summary: 'Follow personal data through the lineage graph to the step that went wrong.',
      moduleId: 'rca',
      forPaths: ['/rca'],
      clauses: ['S.6', 'S.8(5)', 'S.8(6)'],
      sections: [
        {
          heading: 'Steps',
          steps: [
            'Narrow the list with the facets or the search box.',
            'Select a violation. Its detail stays in view while you move through the list with ↑ and ↓.',
            'Open the Lineage tab to see the broken step, marked in red.',
            'Use "Show related" to find other violations on the same data store or lineage.'
          ]
        }
      ]
    },
    {
      id: 'set-up-your-organisation',
      title: 'How to set up your organization',
      summary: 'Names, the grievance contact, applications, people and keys.',
      moduleId: 'settings',
      forPaths: ['/settings', '/settings/organization', '/settings/applications', '/settings/users', '/settings/api-keys'],
      clauses: ['S.6(3)', 'S.8(10)'],
      sections: [
        {
          heading: 'Steps',
          steps: [
            'In Organization, set the legal name and the DPO or grievance contact.',
            'In Applications, add each product this deployment covers.',
            'In Users & roles, add people and choose what each one can do.',
            'In API keys, create an SDK key for each application and an analysis key for uploads.'
          ]
        }
      ]
    }
  ]
};

/** The guides in `locale`, falling back to English. */
export function helpGuides(locale = 'en') {
  return GUIDES_BY_LOCALE[locale] || GUIDES_BY_LOCALE.en;
}

export const GUIDES = helpGuides('en');

/** One guide by id, or null. */
export function guideById(guideId) {
  return GUIDES.find((guide) => guide.id === guideId) || null;
}

/** The guide that explains this exact route, or null. */
export function guideForPath(pathname) {
  return GUIDES.find((guide) => guide.forPaths.includes(pathname)) || null;
}
