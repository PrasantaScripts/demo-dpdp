// The getting-started roadmap: the same five steps as the sign-in screen
// (docs/SCREEN_SPECS.md §12, §14), shown as a checklist in the Help centre.
// English first; a Hindi list can sit beside it under `hi` later.
//
// `detect` names the signal that can mark a step done from real data the app
// already holds (see features/help/useGettingStarted.js). Steps without one
// are ticked by hand and remembered in this browser.

/**
 * @typedef {Object} GettingStartedStep
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string} path            where the work happens
 * @property {string} actionLabel     the link to that place
 * @property {'analysisRun'|'lineageGraph'|'ropaRecords'|null} detect
 */

/** @type {Record<string, GettingStartedStep[]>} */
const STEPS_BY_LOCALE = {
  en: [
    {
      id: 'connect-sources',
      title: 'Connect sources',
      description: 'Create an analysis key, then let the analysis agents upload your first analysis run.',
      path: '/settings/analysis-runs',
      actionLabel: 'Open Analysis runs',
      detect: 'analysisRun'
    },
    {
      id: 'build-lineage-graph',
      title: 'Build the lineage graph',
      description: 'The run maps where personal data is collected, stored and sent. Check that the graph has nodes.',
      path: '/settings/analysis-runs',
      actionLabel: 'Open Analysis runs',
      detect: 'lineageGraph'
    },
    {
      id: 'review-ropa',
      title: 'Review your RoPA',
      description: 'Read the record of processing activities built from the graph and note any gaps.',
      path: '/ropa',
      actionLabel: 'Open RoPA register',
      detect: 'ropaRecords'
    },
    {
      id: 'fix-violations',
      title: 'Fix violations',
      description: 'Work the open violations from the top, tracing each one to the step where it broke.',
      path: '/rca',
      actionLabel: 'Open Root cause',
      detect: null
    },
    {
      id: 'run-requests-and-consent',
      title: 'Run requests and consent',
      description: 'Publish your notices and consent screens, then answer data-principal requests as they arrive.',
      path: '/consent',
      actionLabel: 'Open Consent manager',
      detect: null
    }
  ]
};

/** The steps in `locale`, falling back to English. */
export function gettingStartedSteps(locale = 'en') {
  return STEPS_BY_LOCALE[locale] || STEPS_BY_LOCALE.en;
}

export const GETTING_STARTED_STEPS = gettingStartedSteps('en');
