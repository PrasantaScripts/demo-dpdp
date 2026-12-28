import {
  LayoutGrid, Inbox, SlidersHorizontal, Vault, Briefcase, FileText, BookOpen, ClipboardList, Activity
} from 'lucide-react';

/**
 * @typedef {Object} ModuleDefinition
 * @property {string} id           stable id used by deploymentConfig.enabledModules
 * @property {string} path         route (unchanged from before the redesign)
 * @property {string} label        sidebar and ⌘K label
 * @property {string} summary      one line for the login panel and the locked state
 * @property {'overview'|'requests'|'governance'|'investigate'} group  sidebar group
 * @property {import('react').ComponentType} icon
 * @property {string} [countKey]   key in GET /ui/shell → counts for the sidebar badge
 * @property {string} [urgentCountKey] count that turns the badge critical (none today)
 */

/**
 * The modules, in sidebar order (docs/DESIGN.md §6, brief §10.1). Consent
 * vault was added 2026-12-22 (docs/SCREEN_SPECS.md §16): the vault Monitor
 * shows as a card, on its own full-width screen.
 */
export const MODULES = Object.freeze([
  {
    id: 'monitor', path: '/monitor', label: 'Monitor', group: 'overview', icon: LayoutGrid,
    summary: 'Live compliance posture: score, open violations, requests and consent at a glance.'
  },
  {
    id: 'dsar', path: '/dsar', label: 'DSAR desk', group: 'requests', icon: Inbox, countKey: 'dsar',
    summary: 'Answer data-principal requests, in any language, inside the 90-day window.'
  },
  {
    id: 'consent', path: '/consent', label: 'Consent manager', group: 'requests', icon: SlidersHorizontal, countKey: 'screens',
    summary: 'Design, translate and publish consent screens with one toggle per purpose.'
  },
  {
    id: 'vault', path: '/vault', label: 'Consent vault', group: 'requests', icon: Vault,
    summary: 'Every consent people have given or withdrawn, by purpose and PII type, with each person\'s history and receipt.'
  },
  {
    id: 'vendors', path: '/vendors', label: 'Vendor desk', group: 'governance', icon: Briefcase, countKey: 'vendors',
    summary: 'Track processors, contracts and the personal data each one receives.'
  },
  {
    id: 'notices', path: '/notices', label: 'Notice design', group: 'governance', icon: FileText, countKey: 'notices',
    summary: 'Write, translate and publish privacy notices that cover what S.5 requires.'
  },
  {
    id: 'ropa', path: '/ropa', label: 'RoPA register', group: 'governance', icon: ClipboardList,
    summary: 'The record of processing activities, built from your lineage graph.'
  },
  {
    id: 'clauses', path: '/clauses', label: 'Clause ↔ Control', group: 'governance', icon: BookOpen,
    summary: 'Every DPDP clause mapped to the controls that meet it.'
  },
  {
    id: 'rca', path: '/rca', label: 'Root cause', group: 'investigate', icon: Activity, countKey: 'rca',
    summary: 'Trace each violation through the lineage graph to the step where it broke.'
  }
]);

export const MODULE_GROUPS = Object.freeze([
  { id: 'overview', label: 'Overview' },
  { id: 'requests', label: 'Requests' },
  { id: 'governance', label: 'Governance' },
  { id: 'investigate', label: 'Investigate' }
]);

export const MODULE_IDS = Object.freeze(MODULES.map((module) => module.id));

/** The module that owns a pathname, or null (settings, profile …). */
export function moduleForPath(pathname) {
  for (const module of MODULES) {
    if (pathname === module.path || pathname.startsWith(`${module.path}/`)) return module;
  }
  // The hidden consent-screens page belongs to Consent manager.
  if (pathname === '/screens' || pathname.startsWith('/screens/')) return MODULES.find((module) => module.id === 'consent');
  return null;
}
