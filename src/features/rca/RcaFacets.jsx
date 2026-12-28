import React, { useMemo, useState } from 'react';
import { DATE_PRESETS, useDataTableState } from '@/components/data-table';
import {
  applySearchAndFilters, buildSearchReaders, countValues, getColumnLabel, getFilterOptions, isFilterActive, matchesFilter
} from '@/components/data-table/filterFns.js';
import { OptionRow } from '@/components/data-table/filter-editors/OptionRow.jsx';
import { Checkbox } from '@/components/primitives/checkbox.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { RadioGroup, RadioGroupItem } from '@/components/primitives/radio-group.jsx';

// The logs-explorer facet column (SCREEN_SPECS §3): every filterable column
// with its values and live counts. It reads and writes the same URL state as
// the incident table, so facets, the "Add filter" menu and the chips agree.

const FACET_ORDER = ['application', 'issue', 'clause', 'pii', 'severity', 'status', 'triage'];
// Facets whose values have a natural order (critical → low; open → dismissed).
const ORDERED_FACETS = ['severity', 'triage'];
const COLLAPSED_OPTION_COUNT = 6;
const ANY_TIME = 'any';

function FacetSection({ title, active, onClear, children }) {
  return (
    <section className="border-b border-border py-3">
      <div className="flex h-6 items-center justify-between gap-2 px-4">
        <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
        {active && (
          <Button variant="link" size="sm" className="text-xs" onClick={onClear}>Clear</Button>
        )}
      </div>
      <div className="mt-1 px-2">{children}</div>
    </section>
  );
}

function MultiFacet({ column, options, selected, onToggle, onClear, keepOrder = false }) {
  const [expanded, setExpanded] = useState(false);
  const label = getColumnLabel(column);
  // Severity and triage keep their natural order; other values show the most common first.
  const sorted = keepOrder
    ? options
    : [...options].sort((left, right) => (right.count - left.count) || left.label.localeCompare(right.label));
  const visible = expanded ? sorted : sorted.slice(0, COLLAPSED_OPTION_COUNT);

  return (
    <FacetSection title={label} active={selected.length > 0} onClear={onClear}>
      <div role="group" aria-label={label}>
        {visible.map((option) => (
          <OptionRow
            key={option.value}
            option={option}
            count={option.count}
            control={(
              <Checkbox
                checked={selected.includes(option.value)}
                onCheckedChange={(checked) => onToggle(option.value, checked === true)}
                aria-label={`${label}: ${option.label}`}
              />
            )}
          />
        ))}
        {options.length === 0 && <p className="px-2 py-1 text-sm text-muted-foreground">No values</p>}
      </div>
      {sorted.length > COLLAPSED_OPTION_COUNT && (
        <Button variant="ghost" size="sm" className="mt-1 w-full justify-start text-muted-foreground" onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Show fewer' : `Show all ${sorted.length}`}
        </Button>
      )}
    </FacetSection>
  );
}

function DateFacet({ column, rows, otherMatches, value, onChange, now }) {
  const label = getColumnLabel(column);
  const isCustomRange = Boolean(value && !value.preset && (value.from || value.to));
  const presetCounts = {};
  for (const preset of DATE_PRESETS) {
    let count = 0;
    for (const record of otherMatches) {
      if (matchesFilter('date', record.detectedOn, { preset: preset.id }, { now })) count += 1;
    }
    presetCounts[preset.id] = count;
  }

  const choices = [{ id: ANY_TIME, label: 'Any time', count: otherMatches.length }];
  for (const preset of DATE_PRESETS) choices.push({ id: preset.id, label: preset.label, count: presetCounts[preset.id] });

  return (
    <FacetSection title={label} active={isFilterActive('date', value)} onClear={() => onChange(null)}>
      <RadioGroup
        aria-label={label}
        className="gap-0"
        // A custom range from Add filter matches none of the choices.
        value={isCustomRange ? '' : value?.preset || ANY_TIME}
        onValueChange={(choiceId) => onChange(choiceId === ANY_TIME ? null : { preset: choiceId })}
      >
        {choices.map((choice) => (
          <OptionRow
            key={choice.id}
            option={choice}
            count={choice.count}
            control={<RadioGroupItem value={choice.id} aria-label={`${label}: ${choice.label}`} />}
          />
        ))}
      </RadioGroup>
      {isCustomRange && (
        <p className="px-2 py-1 text-xs text-muted-foreground">Custom range set in Add filter</p>
      )}
      {rows.every((record) => !record.detectedOn) && (
        <p className="px-2 py-1 text-xs text-muted-foreground">No detection dates in this run.</p>
      )}
    </FacetSection>
  );
}

/**
 * @param {{ columns: Array, rows: Object[], searchFields: string[], now?: Date }} props
 */
export function RcaFacets({ columns, rows, searchFields, now }) {
  const { state, setState } = useDataTableState({ columns });
  const readers = useMemo(() => buildSearchReaders(columns, searchFields), [columns, searchFields]);

  // Rows that pass the search and every filter except `columnId` (standard faceting).
  function matchesWithout(columnId) {
    return applySearchAndFilters(rows, { search: state.search, filters: state.filters, columns, searchReaders: readers, skipColumnId: columnId, now });
  }

  function setFilter(columnId, value) {
    setState((current) => {
      const filters = { ...current.filters };
      if (value === null || (Array.isArray(value) && value.length === 0)) delete filters[columnId];
      else filters[columnId] = value;
      return { filters, page: 1 };
    });
  }

  const sections = [];
  for (const columnId of FACET_ORDER) {
    const column = columns.find((candidate) => candidate.id === columnId);
    if (!column) continue;
    const counts = countValues(matchesWithout(columnId), column);
    const options = getFilterOptions(column, rows).map((option) => ({ ...option, count: counts.get(option.value) || 0 }));
    const selected = Array.isArray(state.filters[columnId]) ? state.filters[columnId] : [];
    sections.push(
      <MultiFacet
        key={columnId}
        column={column}
        options={options}
        selected={selected}
        keepOrder={ORDERED_FACETS.includes(columnId)}
        onClear={() => setFilter(columnId, null)}
        onToggle={(optionValue, checked) => {
          const next = checked ? [...selected, optionValue] : selected.filter((item) => item !== optionValue);
          setFilter(columnId, next);
        }}
      />
    );
  }

  const detectedColumn = columns.find((candidate) => candidate.id === 'detected');

  return (
    <aside aria-label="Filters" className="flex w-[216px] shrink-0 flex-col overflow-y-auto border-r border-border bg-card" data-scroll-region="facets">
      {sections}
      {detectedColumn && (
        <DateFacet
          column={detectedColumn}
          rows={rows}
          otherMatches={matchesWithout('detected')}
          value={state.filters.detected || null}
          onChange={(value) => setFilter('detected', value)}
          now={now}
        />
      )}
    </aside>
  );
}
