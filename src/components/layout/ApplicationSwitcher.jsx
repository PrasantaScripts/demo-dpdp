import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { useCurrentApp } from '@/hooks/useCurrentApp.js';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/primitives/dropdown-menu.jsx';
import { cn } from '@/lib/utils.js';

function initialOf(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

function LetterTile({ name, className }) {
  return (
    // The letter is generated content, so it is not part of the switcher's
    // text: its accessible name contains all the text it shows (WCAG 2.5.3).
    <span
      aria-hidden="true"
      data-initials={initialOf(name)}
      className={cn('grid size-6 shrink-0 place-items-center bg-foreground text-xs font-semibold text-background before:content-[attr(data-initials)]', className)}
    />
  );
}

/**
 * The selected application, and the menu to switch it (reference 1's
 * workspace switcher). Selecting an app is the same Redux action as before;
 * every scoped request then carries it as ?application_id.
 */
export function ApplicationSwitcher({ collapsed }) {
  const [currentApp, selectApp, appList] = useCurrentApp();
  const navigate = useNavigate();

  if (!currentApp && appList.length === 0) {
    return (
      <button
        type="button"
        onClick={() => navigate('/settings/applications')}
        className="state-layer flex h-9 w-full min-w-0 items-center gap-2 px-2 text-left text-sm"
        title="No application yet — add one"
      >
        <LetterTile name="?" />
        {!collapsed && <span className="truncate text-muted-foreground">No application yet</span>}
        {!collapsed && <Plus className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />}
      </button>
    );
  }

  const shownApp = currentApp || appList[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="state-layer flex h-9 w-full min-w-0 items-center gap-2 px-2 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Application: ${shownApp.name}. Switch application`}
      >
        <LetterTile name={shownApp.name} />
        {!collapsed && <span className="min-w-0 flex-1 truncate">{shownApp.name}</span>}
        {!collapsed && <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Applications</DropdownMenuLabel>
        {appList.map((app) => (
          <DropdownMenuItem key={app.id} onSelect={() => selectApp(app.id)}>
            <LetterTile name={app.name} className="size-5" />
            <span className="min-w-0 flex-1 truncate">{app.name}</span>
            <span className="font-mono text-xs text-muted-foreground">{app.key}</span>
            {app.id === shownApp.id && <Check className="size-4 text-primary" aria-label="Selected" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/settings/applications')}>
          <Plus className="size-4" aria-hidden="true" /> New application…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
