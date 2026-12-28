import React from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/primitives/toggle-group.jsx';

// Root cause groups its incidents by their primary (first) clause by default
// (owner decision Q10, 2026-11-28): the clause is the signature of the
// screen, so the triage queue reads clause by clause. Incidents with no
// clause are the last group, "No clause". Application and Issue type are the
// other groupings (SCREEN_SPECS §1); "None" turns grouping off.
//
// The choice lives in the URL as ?group=: no parameter is the default
// (Clause), ?group=none turns it off.

export const GROUP_PARAM = 'group';
export const NO_CLAUSE_LABEL = 'No clause';

export const GROUP_OPTIONS = [
  { value: 'clause', label: 'Clause' },
  { value: 'application', label: 'Application' },
  { value: 'issue', label: 'Issue type' },
  { value: 'none', label: 'None' }
];

const DEFAULT_GROUPING = 'clause';

/** The grouping a ?group= value asks for; anything unknown is the default. */
export function groupingFromParam(param) {
  return GROUP_OPTIONS.some((option) => option.value === param) ? param : DEFAULT_GROUPING;
}

/** The URL value for a grouping: the default needs no parameter. */
export function groupingParam(grouping) {
  return grouping === DEFAULT_GROUPING ? null : grouping;
}

function primaryClauseOf(row) {
  return row.clauseLabels[0] || '';
}

/** The DataTable `groupBy` for a grouping (null for none). */
export function groupByFor(grouping) {
  if (grouping === 'clause') return primaryClauseOf;
  if (grouping === 'none') return null;
  return grouping;
}

/** "Group by" in the table's View popover. */
export function GroupByControl({ value, onChange }) {
  return (
    <div className="flex w-full flex-col gap-1.5 border-b border-border pb-2" data-group-by="">
      <span id="rca-group-by-label" className="text-xs font-medium text-muted-foreground">Group by</span>
      <ToggleGroup
        type="single"
        value={value}
        // A single toggle group can be emptied; a grouping is always chosen.
        onValueChange={(next) => { if (next) onChange(next); }}
        aria-labelledby="rca-group-by-label"
        className="h-8 justify-start gap-0 border border-input"
      >
        {GROUP_OPTIONS.map((option, index) => (
          <ToggleGroupItem key={option.value} value={option.value} size="sm" className={index > 0 ? 'h-full border-l border-input px-2.5' : 'h-full px-2.5'}>
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
