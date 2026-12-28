import { describe, it, expect } from 'vitest';
import {
  emptyTableState, parseTableState, serializeTableState, writeTableState, hasTableState,
  encodeFilterValue, decodeFilterValue, getColumnId
} from '../../src/lib/tableUrlState.js';

const columns = [
  { accessorKey: 'id', meta: { label: 'ID' } },
  { accessorKey: 'severity', meta: { filter: { type: 'multi' } } },
  { accessorKey: 'status', meta: { filter: { type: 'single' } } },
  { accessorKey: 'records', meta: { filter: { type: 'range' } } },
  { accessorKey: 'detected', meta: { filter: { type: 'date' } } },
  { accessorKey: 'archived', meta: { filter: { type: 'boolean' } } },
  { accessorKey: 'notes', meta: { sortable: false } },
  { accessorKey: 'owner.name', meta: { filter: { type: 'single' } } }
];

function roundTrip(state, options = {}) {
  const params = serializeTableState(state, { columns, ...options });
  // Through a real URL string, as a copied link would travel.
  const reparsed = new URLSearchParams(params.toString());
  return parseTableState(reparsed, columns, options);
}

describe('TC-UNIT-03 table URL state: serialise and parse', () => {
  it('TC-UNIT-03 round-trips a multi-select filter, including values with | and %', () => {
    const state = { ...emptyTableState(), filters: { severity: ['high', 'a|b', '50%'] } };
    expect(roundTrip(state)).toEqual(state);
    expect(serializeTableState({ filters: { severity: ['high', 'critical'] } }, { columns }).get('f.severity')).toBe('in:high|critical');
  });

  it('TC-UNIT-03 round-trips single, range, date (range and preset) and boolean filters', () => {
    const cases = [
      { status: 'open' },
      { records: { min: 1, max: 10 } },
      { records: { min: 5, max: null } },
      { records: { min: null, max: 2.5 } },
      { detected: { from: '2026-01-01', to: '2026-03-31' } },
      { detected: { from: '2026-01-01', to: null } },
      { detected: { preset: 'last30' } },
      { archived: true },
      { archived: false }
    ];
    for (const filters of cases) {
      const state = { ...emptyTableState(), filters };
      expect(roundTrip(state)).toEqual(state);
    }
  });

  it('TC-UNIT-03 writes the documented formats', () => {
    expect(encodeFilterValue('single', 'open')).toBe('eq:open');
    expect(encodeFilterValue('range', { min: 1, max: 10 })).toBe('between:1|10');
    expect(encodeFilterValue('date', { from: '2026-01-01', to: '2026-03-31' })).toBe('between:2026-01-01|2026-03-31');
    expect(encodeFilterValue('date', { preset: 'last30' })).toBe('preset:last30');
    expect(encodeFilterValue('boolean', true)).toBe('eq:true');
    expect(encodeFilterValue('multi', [])).toBeNull();
  });

  it('TC-UNIT-03 round-trips search, view, sort, selection, page and size', () => {
    const state = {
      search: 'aadhaar कार्ड',
      view: 'open',
      sort: [{ id: 'severity', desc: true }, { id: 'detected', desc: false }],
      filters: { severity: ['high'], detected: { preset: 'last7' } },
      selectedId: 'INC-2026-004',
      page: 3,
      pageSize: 50
    };
    expect(roundTrip(state, { viewIds: ['open', 'closed'] })).toEqual(state);
    expect(serializeTableState(state, { columns }).get('sort')).toBe('-severity,detected');
  });

  it('TC-UNIT-03 leaves defaults out of the URL', () => {
    expect(serializeTableState(emptyTableState(), { columns }).toString()).toBe('');
  });

  it('TC-UNIT-03 namespaces every key when a namespace is given', () => {
    const state = { ...emptyTableState(), search: 'x', filters: { status: 'open' }, sort: [{ id: 'id', desc: false }] };
    const params = serializeTableState(state, { columns, namespace: 'rca.incidents' });
    expect([...params.keys()].sort()).toEqual(['rca.incidents.f.status', 'rca.incidents.q', 'rca.incidents.sort']);
    expect(parseTableState(params, columns, { namespace: 'rca.incidents' })).toEqual(state);
    // Un-namespaced parsing does not see the namespaced keys.
    expect(parseTableState(params, columns)).toEqual(emptyTableState());
  });

  it('TC-UNIT-03 ignores unknown fields and drops malformed values', () => {
    const params = new URLSearchParams([
      ['f.unknown', 'in:a'],
      ['f.id', 'eq:x'], // column without a filter
      ['f.severity', 'eq:high'], // wrong operator for multi
      ['f.status', 'eq:'],
      ['f.records', 'between:10|1'], // min > max
      ['f.detected', 'between:2026-02-30|2026-03-01'], // not a real date
      ['f.archived', 'eq:maybe'],
      ['sort', '-nope,notes,severity,severity'],
      ['page', '-2'],
      ['size', '33'],
      ['view', 'ghost'],
      ['utm_source', 'mail']
    ]);
    const state = parseTableState(params, columns, { viewIds: ['open'] });
    expect(state.filters).toEqual({});
    expect(state.sort).toEqual([{ id: 'severity', desc: false }]);
    expect(state.page).toBe(1);
    expect(state.pageSize).toBeNull();
    expect(state.view).toBeNull();
  });

  it('TC-UNIT-03 rejects unknown date presets and garbage operators', () => {
    expect(decodeFilterValue('date', 'preset:yesterday')).toBeNull();
    expect(decodeFilterValue('range', 'between:abc|')).toBeNull();
    expect(decodeFilterValue('range', 'between:|')).toBeNull();
    expect(decodeFilterValue('multi', 'in:%E0%A4')).toBeNull(); // broken percent-encoding
    expect(decodeFilterValue('multi', 'nonsense')).toBeNull();
  });

  it('TC-UNIT-03 keeps other parameters on the page when writing', () => {
    const current = new URLSearchParams('screen=SCR-1&step=2&q=old&f.status=eq:closed');
    const next = writeTableState(current, { ...emptyTableState(), search: 'new' }, { columns });
    expect(next.get('screen')).toBe('SCR-1');
    expect(next.get('step')).toBe('2');
    expect(next.get('q')).toBe('new');
    expect(next.has('f.status')).toBe(false);
  });

  it('TC-UNIT-03 detects whether the URL holds table state', () => {
    expect(hasTableState(new URLSearchParams('screen=1'))).toBe(false);
    expect(hasTableState(new URLSearchParams('f.status=eq:open'))).toBe(true);
    expect(hasTableState(new URLSearchParams('t.q=x'), { namespace: 't' })).toBe(true);
  });

  it('uses TanStack column ids for nested accessors', () => {
    expect(getColumnId({ accessorKey: 'owner.name' })).toBe('owner_name');
    const state = { ...emptyTableState(), filters: { owner_name: 'Priya' } };
    expect(roundTrip(state)).toEqual(state);
  });
});
