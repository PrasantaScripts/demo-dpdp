import { describe, it, expect } from 'vitest';
import {
  resolveDatePreset, matchesFilter, isFilterActive, applySearchAndFilters, buildSearchReaders,
  matchesSearch, countValues, getFilterOptions, describeFilterValue, getColumnValue, serverFilterValues, dateFilterDays
} from '../../src/components/data-table/filterFns.js';

// Wednesday 18 November 2026, 10:30 local time.
const NOW = new Date(2026, 10, 18, 10, 30);

const columns = [
  { accessorKey: 'id' },
  { accessorKey: 'title' },
  { accessorKey: 'severity', meta: { label: 'Severity', filter: { type: 'multi', options: [{ value: 'high', label: 'High' }, { value: 'low', label: 'Low' }, 'critical'] } } },
  { accessorKey: 'application', meta: { label: 'Application', filter: { type: 'single' } } },
  { accessorKey: 'records', meta: { label: 'Records', filter: { type: 'range', prefix: '' } } },
  { accessorKey: 'detected', meta: { label: 'Detected', filter: { type: 'date' } } },
  { accessorKey: 'archived', meta: { label: 'Archived', filter: { type: 'boolean' } } },
  { accessorKey: 'pii', meta: { label: 'PII', filter: { type: 'multi' } } }
];

const rows = [
  { id: 'INC-1', title: 'Aadhaar in logs', severity: 'high', application: 'Payments', records: 120, detected: '2026-11-17T09:00:00', archived: false, pii: ['aadhaar', 'phone'] },
  { id: 'INC-2', title: 'PAN shared', severity: 'high', application: 'Lending', records: 5, detected: '2026-10-25', archived: false, pii: ['pan'] },
  { id: 'INC-3', title: 'सुनीता का पता', severity: 'low', application: 'Payments', records: 40, detected: '2026-08-01', archived: true, pii: ['address'] },
  { id: 'INC-4', title: 'Old export', severity: 'critical', application: 'Payments', records: null, detected: 'not a date', archived: false, pii: [] },
  { id: 'INC-5', title: 'Phone in CRM', severity: 'high', application: 'Payments', records: 9000, detected: '2026-11-01', archived: false, pii: ['phone'] }
];

describe('filterFns: date presets relative to a fixed now', () => {
  it('today, last 7 / 30 / 90 days include today and start at midnight', () => {
    expect(resolveDatePreset('today', NOW)).toEqual({ from: new Date(2026, 10, 18), to: new Date(2026, 10, 18, 23, 59, 59, 999) });
    expect(resolveDatePreset('last7', NOW).from).toEqual(new Date(2026, 10, 12));
    expect(resolveDatePreset('last30', NOW).from).toEqual(new Date(2026, 9, 20));
    expect(resolveDatePreset('last90', NOW).from).toEqual(new Date(2026, 7, 21));
    expect(resolveDatePreset('last90', NOW).to).toEqual(new Date(2026, 10, 18, 23, 59, 59, 999));
  });

  it('this quarter covers October to December', () => {
    expect(resolveDatePreset('thisQuarter', NOW)).toEqual({ from: new Date(2026, 9, 1), to: new Date(2026, 11, 31, 23, 59, 59, 999) });
    expect(resolveDatePreset('nope', NOW)).toBeNull();
  });

  it('a date filter matches by preset and by custom range (inclusive), and never matches a non-date', () => {
    expect(matchesFilter('date', '2026-11-12T00:00:00', { preset: 'last7' }, { now: NOW })).toBe(true);
    expect(matchesFilter('date', '2026-11-11T23:59:59', { preset: 'last7' }, { now: NOW })).toBe(false);
    expect(matchesFilter('date', '2026-11-18T23:00:00', { preset: 'today' }, { now: NOW })).toBe(true);
    expect(matchesFilter('date', '2026-03-31T22:00:00', { from: '2026-01-01', to: '2026-03-31' }, { now: NOW })).toBe(true);
    expect(matchesFilter('date', '2026-04-01', { from: '2026-01-01', to: '2026-03-31' }, { now: NOW })).toBe(false);
    expect(matchesFilter('date', '2025-12-31', { from: '2026-01-01', to: null }, { now: NOW })).toBe(false);
    expect(matchesFilter('date', new Date(2026, 0, 5), { from: null, to: '2026-01-31' }, { now: NOW })).toBe(true);
    expect(matchesFilter('date', 'garbage', { preset: 'last90' }, { now: NOW })).toBe(false);
    expect(matchesFilter('date', null, { preset: 'last90' }, { now: NOW })).toBe(false);
  });
});

describe('filterFns: each filter type', () => {
  it('multi matches any chosen value, including inside array cells', () => {
    expect(matchesFilter('multi', 'high', ['high', 'critical'])).toBe(true);
    expect(matchesFilter('multi', 'low', ['high'])).toBe(false);
    expect(matchesFilter('multi', ['phone', 'pan'], ['pan'])).toBe(true);
    expect(matchesFilter('multi', [], ['pan'])).toBe(false);
    expect(matchesFilter('multi', 3, ['3'])).toBe(true);
  });

  it('single matches one value exactly', () => {
    expect(matchesFilter('single', 'Payments', 'Payments')).toBe(true);
    expect(matchesFilter('single', 'Payments ', 'Payments')).toBe(false);
  });

  it('range respects open ends and skips empty cells', () => {
    expect(matchesFilter('range', 10, { min: 1, max: 10 })).toBe(true);
    expect(matchesFilter('range', 11, { min: 1, max: 10 })).toBe(false);
    expect(matchesFilter('range', '7', { min: 5, max: null })).toBe(true);
    expect(matchesFilter('range', 0, { min: null, max: 0 })).toBe(true);
    expect(matchesFilter('range', null, { min: null, max: 100 })).toBe(false);
    expect(matchesFilter('range', 'abc', { min: 0, max: null })).toBe(false);
  });

  it('boolean compares truthiness of true / "true" / 1', () => {
    expect(matchesFilter('boolean', true, true)).toBe(true);
    expect(matchesFilter('boolean', 'true', true)).toBe(true);
    expect(matchesFilter('boolean', undefined, false)).toBe(true);
    expect(matchesFilter('boolean', true, false)).toBe(false);
  });

  it('an inactive filter matches everything', () => {
    expect(isFilterActive('multi', [])).toBe(false);
    expect(isFilterActive('range', { min: null, max: null })).toBe(false);
    expect(isFilterActive('date', {})).toBe(false);
    expect(isFilterActive('boolean', false)).toBe(true);
    expect(matchesFilter('multi', 'anything', [])).toBe(true);
  });
});

describe('filterFns: search', () => {
  it('matches case-insensitively over the chosen fields, including Hindi as typed', () => {
    const readers = buildSearchReaders(columns, ['id', 'title']);
    expect(matchesSearch(rows[0], 'aadhaar', readers)).toBe(true);
    expect(matchesSearch(rows[0], 'inc-1', readers)).toBe(true);
    expect(matchesSearch(rows[2], 'सुनीता', readers)).toBe(true);
    // application is not a search field here
    expect(matchesSearch(rows[0], 'payments', readers)).toBe(false);
    expect(matchesSearch(rows[0], '   ', readers)).toBe(true);
  });

  it('searches every accessor column, including array values, when no fields are given', () => {
    const readers = buildSearchReaders(columns, undefined);
    expect(matchesSearch(rows[0], 'phone', readers)).toBe(true);
    expect(matchesSearch(rows[0], 'payments', readers)).toBe(true);
  });

  it('reads meta.filterValue and dotted paths', () => {
    expect(getColumnValue({ owner: { name: 'Priya' } }, { accessorKey: 'owner.name' })).toBe('Priya');
    expect(getColumnValue({ due: 3 }, { accessorKey: 'due', meta: { filterValue: (row) => row.due > 2 } })).toBe(true);
    const readers = buildSearchReaders([{ accessorKey: 'owner.name' }], ['owner.name']);
    expect(matchesSearch({ owner: { name: 'Priya' } }, 'pri', readers)).toBe(true);
  });
});

describe('TC-FILTER-02 combined filters', () => {
  it('TC-FILTER-02 severity = high + application = Payments + detected = last 30 days is the intersection', () => {
    const result = applySearchAndFilters(rows, {
      columns,
      filters: { severity: ['high'], application: 'Payments', detected: { preset: 'last30' } },
      now: NOW
    });
    expect(result.map((row) => row.id)).toEqual(['INC-1', 'INC-5']);
  });

  it('TC-FILTER-02 search and filters combine, and a skipped column is left out (for its own counts)', () => {
    const filters = { severity: ['high'], archived: false };
    expect(applySearchAndFilters(rows, { columns, filters, search: 'phone', now: NOW }).map((row) => row.id)).toEqual(['INC-1', 'INC-5']);
    expect(applySearchAndFilters(rows, { columns, filters, skipColumnId: 'severity', now: NOW }).map((row) => row.id)).toEqual(['INC-1', 'INC-2', 'INC-4', 'INC-5']);
  });
});

describe('filterFns: options, counts and chip labels', () => {
  it('counts values, once per array item', () => {
    const counts = countValues(rows, columns[7]);
    expect(counts.get('phone')).toBe(2);
    expect(counts.get('pan')).toBe(1);
  });

  it('uses declared options, else distinct values with readable labels', () => {
    expect(getFilterOptions(columns[2], rows).map((option) => option.label)).toEqual(['High', 'Low', 'Critical']);
    expect(getFilterOptions(columns[7], rows).map((option) => option.label)).toEqual(['Aadhaar', 'Address', 'PAN', 'Phone']);
  });

  it('describes each filter type for its chip', () => {
    expect(describeFilterValue(columns[2], ['high', 'critical'])).toBe('High, Critical');
    expect(describeFilterValue(columns[2], ['high', 'critical', 'low'])).toBe('High, Critical +1');
    expect(describeFilterValue(columns[4], { min: 1000, max: 250000 })).toBe('1,000–2,50,000');
    expect(describeFilterValue(columns[4], { min: 5, max: null })).toBe('at least 5');
    expect(describeFilterValue(columns[5], { preset: 'last30' })).toBe('Last 30 days');
    expect(describeFilterValue(columns[5], { from: '2026-01-01', to: '2026-03-31' })).toBe('1 Jan 2026 – 31 Mar 2026');
    expect(describeFilterValue(columns[6], true)).toBe('Yes');
  });
});

describe('R-15 server filters (meta.filter.server)', () => {
  const serverColumns = [
    { accessorKey: 'id' },
    { accessorKey: 'application', meta: { label: 'Application', filter: { type: 'single', server: true } } },
    { accessorKey: 'detected', meta: { label: 'Detected', filter: { type: 'date', server: true } } },
    { accessorKey: 'severity', meta: { label: 'Severity', filter: { type: 'multi' } } }
  ];

  it('are not applied to the rows again: the server already did', () => {
    const filters = { application: 'Lending', severity: ['high'] };
    const ids = applySearchAndFilters(rows, { filters, columns: serverColumns, now: NOW }).map((row) => row.id);
    expect(ids).toEqual(['INC-1', 'INC-2', 'INC-5']);
  });

  it('serverFilterValues lists only the active server filters', () => {
    const filters = { application: 'Lending', detected: { preset: 'last7' }, severity: ['high'], id: 'x' };
    expect(serverFilterValues(serverColumns, filters)).toEqual({ application: 'Lending', detected: { preset: 'last7' } });
    expect(serverFilterValues(serverColumns, { application: '' })).toEqual({});
  });

  it('dateFilterDays gives the server YYYY-MM-DD days for a preset or a custom range', () => {
    expect(dateFilterDays({ preset: 'last30' }, NOW)).toEqual({ from: '2026-10-20', to: '2026-11-18' });
    expect(dateFilterDays({ preset: 'today' }, NOW)).toEqual({ from: '2026-11-18', to: '2026-11-18' });
    expect(dateFilterDays({ from: '2026-11-01', to: '2026-11-30' }, NOW)).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(dateFilterDays({ from: '2026-11-01', to: null }, NOW)).toEqual({ from: '2026-11-01', to: null });
    expect(dateFilterDays(undefined, NOW)).toEqual({ from: null, to: null });
  });
});
