import { BookOpen, BookText, Compass, Info, Keyboard, LifeBuoy, Settings, Sparkles } from 'lucide-react';
import { MODULES } from '@/config/modules.js';
import { GUIDES } from '@/content/help/guides.js';

// The Help centre's navigation (docs/SCREEN_SPECS.md §14). `description` is
// the header crumb when the page is open.

/** @typedef {{ path: string, label: string, description: string, icon: import('react').ComponentType, end?: boolean }} HelpNavItem */

/** @type {HelpNavItem[]} */
export const HELP_PAGES = [
  { path: '/help', label: 'Overview', description: 'Guides, glossary and shortcuts for the service desk', icon: LifeBuoy, end: true },
  { path: '/help/getting-started', label: 'Getting started', description: 'Five steps from your systems to answered requests', icon: Compass },
  { path: '/help/glossary', label: 'Glossary', description: 'DPDP words in plain language', icon: BookText },
  { path: '/help/shortcuts', label: 'Keyboard shortcuts', description: 'Every shortcut in the desk', icon: Keyboard },
  { path: '/help/whats-new', label: 'What\'s new', description: 'What changed in each release', icon: Sparkles },
  { path: '/help/about', label: 'About', description: 'Version, licence and support', icon: Info }
];

/** The icon of the module a guide belongs to. */
export function guideIcon(guide) {
  if (guide.moduleId === 'settings') return Settings;
  const module = MODULES.find((candidate) => candidate.id === guide.moduleId);
  return module ? module.icon : BookOpen;
}

/** @type {HelpNavItem[]} */
export const GUIDE_PAGES = GUIDES.map((guide) => ({
  path: `/help/guides/${guide.id}`,
  label: guide.title.replace(/^How to /, '').replace(/^./, (first) => first.toUpperCase()),
  description: guide.summary,
  icon: guideIcon(guide)
}));

/** The nav item for a pathname, for the header crumb. */
export function helpNavItemFor(pathname) {
  const all = [...HELP_PAGES, ...GUIDE_PAGES];
  const exact = all.find((item) => item.path === pathname);
  return exact || HELP_PAGES[0];
}
