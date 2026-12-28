import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BookOpen, BookText, Inbox, Info, Keyboard, LifeBuoy, Lock, Monitor, Moon, SlidersHorizontal, Sun, UserRound } from 'lucide-react';
import {
  CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut
} from '@/components/primitives/command.jsx';
import { MODULES } from '@/config/modules.js';
import { isModuleEnabled, isPathEnabled } from '@/config/deploymentConfig.js';
import { SETTINGS_SECTIONS, settingsSectionsFor } from '@/config/settingsSections.js';
import { PAGE_HELP } from '@/content/help/pages.js';
import { GUIDES } from '@/content/help/guides.js';
import { GLOSSARY } from '@/content/help/glossary.js';
import { useTheme } from '@/components/theme/ThemeProvider.jsx';
import { useShellDialogs } from '@/components/layout/shellDialogs.jsx';
import { PaletteDialog } from './PaletteDialog.jsx';
import { RecentResults, RecordResults } from './RecordResults.jsx';
import { searchRecords } from './searchSources.js';
import { readRecent, rememberRecent } from './recentSearches.js';
import { useRecordSearch } from './useRecordSearch.js';

/**
 * "About this page" entries for the palette: every page this person can open,
 * except the Help centre's own pages (its guides are listed on their own).
 */
function pageHelpFor(visibleSettingsPaths) {
  const settingsPaths = SETTINGS_SECTIONS.map((section) => section.path);
  const entries = [];
  for (const [path, help] of Object.entries(PAGE_HELP)) {
    if (path === '/help' || path.startsWith('/help/')) continue;
    if (settingsPaths.includes(path) && !visibleSettingsPaths.includes(path)) continue;
    entries.push([path, help]);
  }
  return entries;
}

/**
 * The command palette (⌘K / Ctrl K): records (violations, requests, vendors,
 * RoPA activities, clauses and controls, consent screens, notices), pages,
 * settings, quick actions and help articles. Records come from the pages
 * already loaded, plus the enabled modules' /ui/<page> reads fetched when the
 * palette opens (useRecordSearch, decision D-12).
 */
export function GlobalSearch({ open, onOpenChange }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const { setTheme } = useTheme();
  const { openShortcuts, openPageHelp } = useShellDialogs();
  const visibleSettings = settingsSectionsFor(user);
  const pageHelpEntries = pageHelpFor(visibleSettings.map((section) => section.path));
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState({ items: [], searches: [] });
  const { records, loading } = useRecordSearch(open);
  const recordResults = useMemo(() => searchRecords(records, query), [records, query]);

  // Each opening starts empty, with this person's recent items and searches
  // (records of a module this deployment has since locked are left out).
  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const stored = readRecent(user?.id);
    setRecent({ ...stored, items: stored.items.filter((item) => isPathEnabled(item.href.split('?')[0])) });
  }, [open, user?.id]);

  function openRecord(record) {
    setRecent(rememberRecent(user?.id, record, query));
    run(() => navigate(record.href));
  }

  function run(action) {
    onOpenChange(false);
    action();
  }

  return (
    <PaletteDialog open={open} onOpenChange={onOpenChange} title="Search" description="Search records, pages, settings and actions">
      <CommandInput value={query} onValueChange={setQuery} placeholder="Search records, pages, settings and actions…" />
      <CommandList>
        <CommandEmpty>{loading ? 'Searching…' : 'No matches. Try a record ID such as "DSAR-2026-126" or a page name.'}</CommandEmpty>

        {query.trim() === ''
          ? <RecentResults recent={recent} onOpen={openRecord} onSearch={setQuery} />
          : <RecordResults results={recordResults} onOpen={openRecord} />}

        <CommandGroup heading="Pages">
          {MODULES.map((module) => {
            const Icon = module.icon;
            const locked = !isModuleEnabled(module.id);
            return (
              <CommandItem key={module.id} value={`page ${module.label}`} onSelect={() => run(() => navigate(module.path))}>
                <Icon aria-hidden="true" />
                <span>{module.label}</span>
                {locked && <CommandShortcut className="flex items-center gap-1"><Lock className="size-3" aria-hidden="true" />Request access</CommandShortcut>}
              </CommandItem>
            );
          })}
          <CommandItem value="page profile my profile" onSelect={() => run(() => navigate('/profile'))}>
            <UserRound aria-hidden="true" /><span>Profile</span>
          </CommandItem>
          <CommandItem value="page help centre guides glossary" onSelect={() => run(() => navigate('/help'))}>
            <LifeBuoy aria-hidden="true" /><span>Help centre</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup heading="Settings">
          {visibleSettings.map((section) => {
            const Icon = section.icon;
            return (
              <CommandItem key={section.path} value={`settings ${section.label} ${section.description}`} onSelect={() => run(() => navigate(section.path))}>
                <Icon aria-hidden="true" />
                <span>{section.label}</span>
                <CommandShortcut>Settings</CommandShortcut>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup heading="Quick actions">
          <CommandItem value="action new consent screen" onSelect={() => run(() => navigate('/consent'))}>
            <SlidersHorizontal aria-hidden="true" /><span>New consent screen</span>
          </CommandItem>
          <CommandItem value="action log new request dsar" onSelect={() => run(() => navigate('/dsar'))}>
            <Inbox aria-hidden="true" /><span>Log new request</span>
          </CommandItem>
          <CommandItem value="action theme light" onSelect={() => run(() => setTheme('light'))}>
            <Sun aria-hidden="true" /><span>Switch to light theme</span>
          </CommandItem>
          <CommandItem value="action theme dark" onSelect={() => run(() => setTheme('dark'))}>
            <Moon aria-hidden="true" /><span>Switch to dark theme</span>
          </CommandItem>
          <CommandItem value="action theme system" onSelect={() => run(() => setTheme('system'))}>
            <Monitor aria-hidden="true" /><span>Use the system theme</span>
          </CommandItem>
          <CommandItem value="action keyboard shortcuts" onSelect={() => run(openShortcuts)}>
            <Keyboard aria-hidden="true" /><span>Open keyboard shortcuts</span>
            <CommandShortcut>?</CommandShortcut>
          </CommandItem>
          <CommandItem value="action help for this page" onSelect={() => run(openPageHelp)}>
            <BookOpen aria-hidden="true" /><span>Open help for this page</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup heading="Help articles">
          {GUIDES.map((guide) => (
            <CommandItem key={guide.id} value={`help guide ${guide.title} ${guide.summary}`} onSelect={() => run(() => navigate(`/help/guides/${guide.id}`))}>
              <BookOpen aria-hidden="true" />
              <span>{guide.title}</span>
              <CommandShortcut>Guide</CommandShortcut>
            </CommandItem>
          ))}
          {GLOSSARY.map((term) => (
            <CommandItem
              key={term.id}
              value={`help glossary ${term.term} ${(term.also || []).join(' ')} ${term.meaning}`}
              onSelect={() => run(() => navigate(`/help/glossary#${term.id}`))}
            >
              <BookText aria-hidden="true" />
              <span>{term.term}</span>
              <CommandShortcut>Glossary</CommandShortcut>
            </CommandItem>
          ))}
          {pageHelpEntries.map(([path, help]) => (
            <CommandItem key={path} value={`help ${help.title} ${help.purpose}`} onSelect={() => run(() => { navigate(path); openPageHelp(); })}>
              <Info aria-hidden="true" />
              <span>About {help.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </PaletteDialog>
  );
}
