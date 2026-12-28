import { Activity, Building2, Code2, Info, KeyRound, LayoutGrid, Palette, ScrollText, Sparkles, Timer, Users, Webhook } from 'lucide-react';

/**
 * Settings sections that exist today (routes unchanged). Used by the Settings
 * navigation and by the command palette. `visibleTo` limits a section to
 * certain roles; the server enforces the same. Appearance and About
 * (docs/SCREEN_SPECS.md §15) live in this browser and make no request.
 */
export const SETTINGS_SECTIONS = Object.freeze([
  { path: '/settings/appearance', label: 'Appearance', group: 'Account', icon: Palette, description: 'Theme, row density and motion in this browser.' },
  { path: '/settings/organization', label: 'Organization', group: 'Organization', icon: Building2, description: 'Legal name, data fiduciary and the DPO or grievance contact.' },
  { path: '/settings/applications', label: 'Applications', group: 'Organization', icon: LayoutGrid, description: 'The products this deployment covers.' },
  { path: '/settings/about', label: 'About', group: 'Organization', icon: Info, description: 'Version, licence and Humaineeti support.' },
  { path: '/settings/users', label: 'Users & roles', group: 'Access', icon: Users, description: 'Add people and choose what they can do.' },
  { path: '/settings/api-keys', label: 'API keys', group: 'Access', icon: KeyRound, description: 'Keys for the consent SDK and for analysis uploads.' },
  { path: '/settings/analysis-runs', label: 'Analysis runs', group: 'Data sources', icon: Activity, description: 'Scans of your systems and the lineage graph they built.' },
  { path: '/settings/webhooks', label: 'Webhooks', group: 'Developers', icon: Webhook, description: 'Where request events are delivered.' },
  { path: '/settings/sdk-guide', label: 'SDK guide', group: 'Developers', icon: Code2, description: 'Add consent screens to your app (JavaScript and PHP).' },
  { path: '/settings/audit', label: 'Audit log', group: 'Records', icon: ScrollText, description: 'Every change, who made it, and what it changed.' },
  { path: '/settings/retention', label: 'Retention', group: 'Records', icon: Timer, description: 'Records kept past their retention date.' },
  { path: '/settings/ai-usage', label: 'AI usage', group: 'Records', icon: Sparkles, description: 'What the AI writer and translation have cost.', visibleTo: ['OrgAdmin', 'DPO'] }
]);

/** Sections this person may see. */
export function settingsSectionsFor(user) {
  const roles = (user?.roles || []).map((assignment) => assignment.role);
  return SETTINGS_SECTIONS.filter((section) => !section.visibleTo || section.visibleTo.some((role) => roles.includes(role)));
}
