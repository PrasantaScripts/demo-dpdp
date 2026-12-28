import React from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';

// The two halves of Notice design (2026-12-22): the per-purpose notices, and
// the application's policy documents and uses without consent.
const TABS = [
  { to: '/notices', label: 'Notices', end: true },
  { to: '/notices/policies', label: 'Policies & legal', end: false }
];

export function NoticeDesignTabs() {
  return (
    <nav aria-label="Notice design" className="flex h-8 shrink-0 border border-input">
      {TABS.map((tab, index) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => cn(
            'state-layer inline-flex items-center px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
            index > 0 && 'border-l border-input',
            isActive ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground'
          )}
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
