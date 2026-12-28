import React from 'react';
import { Activity, BookOpen, Briefcase, ClipboardList, Clock, FileText, Inbox, Search, SlidersHorizontal } from 'lucide-react';
import { CommandGroup, CommandItem, CommandSeparator, CommandShortcut } from '@/components/primitives/command.jsx';
import { RECORD_GROUPS } from './searchSources.js';
import { RECORD_VALUE_PREFIX } from './PaletteDialog.jsx';

const GROUP_ICONS = {
  violations: Activity,
  requests: Inbox,
  vendors: Briefcase,
  ropa: ClipboardList,
  clauses: BookOpen,
  screens: SlidersHorizontal,
  notices: FileText
};

function groupLabel(groupId) {
  return RECORD_GROUPS.find((group) => group.id === groupId)?.label || '';
}

function RecordItem({ record, onOpen, valuePrefix = RECORD_VALUE_PREFIX }) {
  const Icon = GROUP_ICONS[record.group] || Search;
  return (
    <CommandItem
      value={`${valuePrefix}${record.key}`}
      keywords={[record.id, record.title, record.subtitle || '']}
      onSelect={() => onOpen(record)}
      data-record-id={record.id || undefined}
    >
      <Icon aria-hidden="true" />
      <span className="flex min-w-0 flex-1 items-baseline gap-2">
        <span className="truncate">{record.title}</span>
        {record.subtitle && <span className="truncate text-xs text-muted-foreground">{record.subtitle}</span>}
      </span>
      {record.id && <CommandShortcut>{record.id}</CommandShortcut>}
    </CommandItem>
  );
}

/**
 * Matching records, one group per record type (Violations, Requests, …).
 * @param {{ results: { group: { id: string, label: string }, records: Object[] }[], onOpen: (record: Object) => void }} props
 */
export function RecordResults({ results, onOpen }) {
  if (results.length === 0) return null;
  return (
    <>
      {results.map(({ group, records }) => (
        <CommandGroup key={group.id} heading={group.label} data-record-group={group.id}>
          {records.map((record) => <RecordItem key={record.key} record={record} onOpen={onOpen} />)}
        </CommandGroup>
      ))}
      <CommandSeparator />
    </>
  );
}

/**
 * With nothing typed: the records opened last and the searches that found
 * them (at most eight each, per user).
 * @param {{ recent: { items: Object[], searches: string[] }, onOpen: Function, onSearch: (query: string) => void }} props
 */
export function RecentResults({ recent, onOpen, onSearch }) {
  if (recent.items.length === 0 && recent.searches.length === 0) return null;
  return (
    <>
      {recent.items.length > 0 && (
        <CommandGroup heading="Recent">
          {recent.items.map((item) => (
            <RecordItem
              key={item.key}
              record={{ ...item, subtitle: groupLabel(item.group) }}
              onOpen={onOpen}
              valuePrefix="recent:"
            />
          ))}
        </CommandGroup>
      )}
      {recent.searches.length > 0 && (
        <CommandGroup heading="Recent searches">
          {recent.searches.map((query) => (
            <CommandItem key={query} value={`recent-search:${query}`} onSelect={() => onSearch(query)}>
              <Clock aria-hidden="true" />
              <span className="truncate">{query}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      <CommandSeparator />
    </>
  );
}
