import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Check, Info, Keyboard, LogOut, Menu, Monitor, Moon, Search, Settings, Sun, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils.js';
import { logout as logoutApi } from '@/api/auth.api.js';
import { clearSession } from '@/app/store.js';
import { initials, roleLabel } from '@/lib/userDisplay.js';
import { getDeploymentConfig } from '@/config/deploymentConfig.js';
import { modifierLabel } from '@/hooks/useKeyboardShortcut.js';
import { useTheme } from '@/components/theme/ThemeProvider.jsx';
import { useShellDialogs } from './shellDialogs.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Badge } from '@/components/primitives/badge.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/primitives/tooltip.jsx';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger
} from '@/components/primitives/dropdown-menu.jsx';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor }
];

function ThemeItems() {
  const { theme, setTheme } = useTheme();
  return THEME_OPTIONS.map((option) => {
    const Icon = option.icon;
    return (
      <DropdownMenuItem key={option.value} onSelect={() => setTheme(option.value)}>
        <Icon className="size-4" aria-hidden="true" />
        {option.label}
        {theme === option.value && <Check className="ml-auto size-4" aria-label="Selected" />}
      </DropdownMenuItem>
    );
  });
}

/** Light / dark / system, in the header and on the sign-in page. */
export function ThemeMenu({ align = 'end' }) {
  const { resolvedTheme } = useTheme();
  const CurrentIcon = resolvedTheme === 'dark' ? Moon : Sun;
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Theme">
              <CurrentIcon aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Theme</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align={align} className="w-40">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <ThemeItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const user = useSelector((state) => state.auth.user);
  const refreshToken = useSelector((state) => state.auth.refreshToken);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { openShortcuts } = useShellDialogs();

  // Unchanged from the old top bar: revoke the refresh token (errors ignored),
  // clear the session, go to sign-in.
  async function signOut() {
    try { await logoutApi({ refreshToken }); } catch { /* ignore */ }
    dispatch(clearSession());
    navigate('/login', { replace: true });
  }

  const displayName = user?.name || user?.email;
  const role = roleLabel(user?.roles);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="state-layer flex h-9 items-center gap-2 px-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        // The name starts with the visible name and role (WCAG 2.5.3 label in name).
        aria-label={`${displayName}, ${role} — account menu`}
      >
        {/* Decorative initials, drawn as generated content so they are not part of
            the button's text (its name is the person's name and role). */}
        <span
          data-shape="round"
          data-initials={initials(displayName)}
          className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium text-foreground before:content-[attr(data-initials)]"
          aria-hidden="true"
        />
        <span className="hidden min-w-0 leading-tight lg:block">
          <span className="block max-w-[160px] truncate text-sm font-medium">{displayName}</span>
          {/* A space between the lines, so the text reads as words ("Verma Organization"). */}
          {' '}
          <span className="block max-w-[160px] truncate text-xs text-muted-foreground">{role}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="grid gap-0.5">
          <span className="text-sm font-medium text-foreground">{displayName}</span>
          <span className="truncate">{user?.email}</span>
          <span>{roleLabel(user?.roles)}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/profile')}>
          <UserRound className="size-4" aria-hidden="true" /> My profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/settings')}>
          <Settings className="size-4" aria-hidden="true" /> Settings
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Sun className="size-4" aria-hidden="true" /> Theme
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40"><ThemeItems /></DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onSelect={openShortcuts}>
          <Keyboard className="size-4" aria-hidden="true" /> Keyboard shortcuts
          <DropdownMenuShortcut>?</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={signOut}>
          <LogOut className="size-4" aria-hidden="true" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Page title and one-line description (set by each page through
 * usePageMeta), the page-help button, search, theme and the user menu.
 */
export function Header({ title, description, compact = false, navOpen = false, onOpenNav }) {
  const { openSearch, openPageHelp } = useShellDialogs();
  const environmentLabel = getDeploymentConfig().environmentLabel;

  return (
    <header className={cn('flex h-14 shrink-0 items-center border-b border-border bg-background', compact ? 'gap-2 px-3' : 'gap-3 px-6')}>
      {/* Below 768px the navigation lives in a sheet opened from here (DESIGN.md §6). */}
      {onOpenNav && (
        <Button
          variant="ghost"
          size="icon"
          className="-ml-1 shrink-0"
          onClick={onOpenNav}
          aria-label="Open navigation"
          aria-expanded={navOpen}
          aria-haspopup="dialog"
        >
          <Menu aria-hidden="true" />
        </Button>
      )}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <h1 className={cn('truncate font-semibold text-foreground', compact ? 'text-base' : 'text-xl')}>{title}</h1>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={openPageHelp} aria-label="About this page">
              <Info aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>About this page</TooltipContent>
        </Tooltip>
        {/* Zero basis: the description only takes the room the title leaves, so
            the title is never the one cut short. */}
        {description && (
          <p className="hidden min-w-0 flex-1 basis-0 truncate text-sm text-muted-foreground md:block" title={description}>{description}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {/* On a phone the search field shrinks to an icon button that opens the same palette. */}
        {compact ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={openSearch}
                data-slot="search-trigger"
                aria-label="Search"
                aria-keyshortcuts="Control+K Meta+K"
              >
                <Search aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Search</TooltipContent>
          </Tooltip>
        ) : (
        <button
          type="button"
          onClick={openSearch}
          className="flex h-8 w-56 items-center gap-2 border border-input bg-card px-2 text-sm text-muted-foreground state-layer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          // Named by its visible text, "Search… Ctrl K" (WCAG 2.5.3 label in name).
          data-slot="search-trigger"
          aria-keyshortcuts="Control+K Meta+K"
        >
          <Search className="size-4" aria-hidden="true" />
          <span className="flex-1 text-left">Search…</span>
          <kbd className="font-mono text-xs">{modifierLabel('k')}</kbd>
        </button>
        )}
        {environmentLabel && <Badge variant="warning">{environmentLabel}</Badge>}
        <ThemeMenu />
        <UserMenu />
      </div>
    </header>
  );
}
