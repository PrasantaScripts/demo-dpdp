// "What's new" in the Help centre: a bundled changelog, newest first.
// Add an entry with every release. English first; a Hindi list can sit beside
// it under `hi` later.

/**
 * @typedef {Object} ChangelogEntry
 * @property {string} version
 * @property {string} date      YYYY-MM-DD
 * @property {string} title
 * @property {string[]} changes plain sentences, one change each
 */

/** @type {Record<string, ChangelogEntry[]>} */
const CHANGELOG_BY_LOCALE = {
  en: [
    {
      version: '0.1.0',
      date: '2026-11-27',
      title: 'A calmer, faster service desk',
      changes: [
        'A new look across every screen, in light and dark themes, with one quiet sidebar grouped by the job you came to do.',
        'Search everything with ⌘K or Ctrl K: pages, settings, quick actions and help articles.',
        'Tables remember their columns, density and page size, and you can save views of your own.',
        'Settings has one searchable frame, with a save bar that appears only when something changed.',
        'Every page has "About this page", and the new Help centre has guides, a DPDP glossary and a getting-started checklist.',
        'Settings → Appearance sets the theme, the default row density and reduced motion for this browser.'
      ]
    }
  ]
};

/** The changelog in `locale`, falling back to English. */
export function changelogEntries(locale = 'en') {
  return CHANGELOG_BY_LOCALE[locale] || CHANGELOG_BY_LOCALE.en;
}

export const CHANGELOG = changelogEntries('en');
