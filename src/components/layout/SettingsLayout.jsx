import React, { useId, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input } from '@/components/primitives/input.jsx';
import { cn } from '@/lib/utils.js';
import { SubNavToggle, useSubNavFold } from './SubNavFold.jsx';

/**
 * Settings frame (docs/DESIGN.md §8, docs/ARCHITECTURE.md §5): a searchable
 * sub-navigation on the left and the section content on the right. Each side
 * scrolls on its own. Section pages compose `SettingsSection` blocks and, when
 * they edit something, end with a `SaveBar`.
 *
 *   const SECTIONS = [
 *     { path: '/settings/profile', label: 'Profile', group: 'Account', description: 'Name and password', icon: UserRound },
 *     { path: '/settings/users', label: 'Users', group: 'Organization', description: 'Invite and manage people', icon: Users }
 *   ];
 *   <SettingsLayout sections={SECTIONS}><Outlet /></SettingsLayout>
 *
 * A section may set `end: true` when its path is a prefix of other sections'
 * paths (e.g. '/settings'), so it is only marked current on its exact path.
 */

function matchesSearch(section, normalisedQuery) {
  if (!normalisedQuery) return true;
  const label = (section.label || '').toLowerCase();
  const description = (section.description || '').toLowerCase();
  return label.includes(normalisedQuery) || description.includes(normalisedQuery);
}

/** Groups the matching sections, keeping the order in which groups first appear. */
function groupSections(sections, normalisedQuery) {
  const groups = [];
  const groupsByName = new Map();
  for (const section of sections) {
    if (!matchesSearch(section, normalisedQuery)) continue;
    const groupName = section.group || '';
    let group = groupsByName.get(groupName);
    if (!group) {
      group = { name: groupName, sections: [] };
      groupsByName.set(groupName, group);
      groups.push(group);
    }
    group.sections.push(section);
  }
  return groups;
}

/** The section the current path is in: the longest matching section path. */
function currentSection(sections, pathname) {
  let best = null;
  for (const section of sections) {
    const isExact = pathname === section.path;
    const isInside = !section.end && pathname.startsWith(`${section.path}/`);
    if ((isExact || isInside) && (!best || section.path.length > best.path.length)) best = section;
  }
  return best;
}

function SettingsNavGroup({ group }) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={group.name ? labelId : undefined} className="pt-3 first:pt-0">
      {group.name && (
        <div id={labelId} className="px-2 pb-1 text-xs font-medium text-muted-foreground">
          {group.name}
        </div>
      )}
      <ul className="flex flex-col gap-px">
        {group.sections.map((section) => {
          const Icon = section.icon;
          return (
            <li key={section.path}>
              <NavLink
                to={section.path}
                end={section.end}
                className={({ isActive }) => cn(
                  'state-layer flex h-8 items-center gap-2.5 px-2 text-sm text-foreground',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  isActive && 'font-medium'
                )}
              >
                {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                <span className="min-w-0 flex-1 truncate">{section.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SettingsLayout({ sections, searchPlaceholder = 'Search settings', children, className }) {
  const [query, setQuery] = useState('');
  const groups = groupSections(sections, query.trim().toLowerCase());
  const { pathname } = useLocation();
  const fold = useSubNavFold();
  const navId = useId();

  return (
    <div className={cn('flex h-full min-h-0 min-w-0 flex-1', fold.isPhone && 'flex-col', className)} data-slot="settings-layout">
      {fold.isPhone && (
        <SubNavToggle fold={fold} label="Settings" currentLabel={currentSection(sections, pathname)?.label || 'Sections'} controlsId={navId} />
      )}
      <nav
        id={navId}
        aria-label="Settings"
        className={cn(
          'flex shrink-0 flex-col',
          fold.isPhone ? 'max-h-[60%] w-full border-b border-border' : 'w-60 border-r border-border',
          fold.isPhone && !fold.open && 'hidden'
        )}
      >
        <div className="relative shrink-0 p-3">
          <Search
            className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search settings"
            className="h-8 pl-8 text-sm"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3" data-scroll-region="settings-nav">
          {groups.length === 0 ? (
            <p className="px-2 py-2 text-sm text-muted-foreground" role="status">No settings match</p>
          ) : (
            groups.map((group) => <SettingsNavGroup key={group.name || 'ungrouped'} group={group} />)
          )}
        </div>
      </nav>
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto" data-scroll-region="settings-content">
        <div className={cn('w-full max-w-[880px]', fold.isPhone ? 'px-4 py-4' : 'px-8 py-6')}>{children}</div>
      </div>
    </div>
  );
}

/**
 * One block of settings: a title, a line on what it controls, then the
 * fields. Consecutive sections are 24px apart.
 */
export function SettingsSection({ title, description, children, className }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={cn('mt-6 flex flex-col gap-4 first:mt-0', className)}>
      <div className="flex flex-col gap-1">
        <h2 id={titleId} className="text-lg font-semibold text-foreground">{title}</h2>
        {description && <p className="text-base text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
