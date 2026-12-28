// Table state in the URL, so a filtered, sorted list with a selected record
// can be shared as a link (docs/ARCHITECTURE.md §7).
//
//   ?q=aadhaar&view=open&sort=-severity,detected&f.severity=in:high|critical
//    &f.detected=preset:last30&sel=INC-2026-004&page=2&size=50
//
// With a namespace (two tables on one page) every key is prefixed:
// `rca.incidents.q`, `rca.incidents.f.severity`, …
//
// Filter values by type:
//   multi    in:a|b                    → ['a', 'b']
//   single   eq:a                      → 'a'
//   range    between:1|10 (open: 1| or |10) → { min: 1, max: 10 }
//   date     between:2026-01-01|2026-03-31 → { from: '2026-01-01', to: '2026-03-31' }
//            preset:last30             → { preset: 'last30' }
//   boolean  eq:true                   → true
//
// Parsing never throws: unknown keys and malformed values are dropped.

/** Page sizes the pagination footer offers. */
export const PAGE_SIZES = [25, 50, 100];

/** Relative date ranges a date filter can hold (labels live in filterFns.js). */
export const DATE_PRESET_IDS = ['today', 'last7', 'last30', 'last90', 'thisQuarter'];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @typedef {Object} TableUrlState
 * @property {string} search
 * @property {string|null} view         segmented view id; null = the default view
 * @property {{ id: string, desc: boolean }[]} sort
 * @property {Object<string, any>} filters  column id → value (shape per filter type, above)
 * @property {string|null} selectedId
 * @property {number} page              1-based
 * @property {number|null} pageSize     null = the remembered preference
 */

/** @returns {TableUrlState} */
export function emptyTableState() {
  return { search: '', view: null, sort: [], filters: {}, selectedId: null, page: 1, pageSize: null };
}

/**
 * The id TanStack Table gives a column: its `id`, else its `accessorKey` with
 * dots replaced by underscores (TanStack does the same for nested keys).
 */
export function getColumnId(column) {
  if (column.id) return String(column.id);
  if (column.accessorKey) return String(column.accessorKey).replace(/\./g, '_');
  if (typeof column.header === 'string') return column.header;
  return '';
}

/** `q` → `q`, or `rca.incidents.q` with a namespace. */
export function tableParamKey(name, namespace) {
  return namespace ? `${namespace}.${name}` : name;
}

// `|` separates values and `%` would be ambiguous, so both are escaped inside a value.
function encodePart(text) {
  return String(text).replace(/%/g, '%25').replace(/\|/g, '%7C');
}

function decodePart(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}

function isValidIsoDate(text) {
  if (!ISO_DATE.test(text)) return false;
  const [year, month, day] = text.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function parseNumber(text) {
  if (text === '') return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
}

/**
 * Turns one filter value into its URL form, or null when there is nothing to keep.
 * @param {'multi'|'single'|'range'|'date'|'boolean'} type
 */
export function encodeFilterValue(type, value) {
  if (value === null || value === undefined) return null;
  switch (type) {
    case 'multi': {
      if (!Array.isArray(value) || value.length === 0) return null;
      return `in:${value.map(encodePart).join('|')}`;
    }
    case 'single':
      return value === '' ? null : `eq:${encodePart(value)}`;
    case 'range': {
      const hasMin = typeof value.min === 'number' && Number.isFinite(value.min);
      const hasMax = typeof value.max === 'number' && Number.isFinite(value.max);
      if (!hasMin && !hasMax) return null;
      return `between:${hasMin ? value.min : ''}|${hasMax ? value.max : ''}`;
    }
    case 'date': {
      if (value.preset) return `preset:${value.preset}`;
      if (!value.from && !value.to) return null;
      return `between:${value.from || ''}|${value.to || ''}`;
    }
    case 'boolean':
      return typeof value === 'boolean' ? `eq:${value}` : null;
    default:
      return null;
  }
}

/**
 * Reads one filter value from its URL form. Returns null when it is malformed.
 * @param {'multi'|'single'|'range'|'date'|'boolean'} type
 * @param {string} raw
 */
export function decodeFilterValue(type, raw) {
  if (typeof raw !== 'string') return null;
  const colon = raw.indexOf(':');
  if (colon <= 0) return null;
  const operator = raw.slice(0, colon);
  const body = raw.slice(colon + 1);

  if (type === 'multi' && operator === 'in') {
    const values = [];
    for (const part of body.split('|')) {
      const decoded = decodePart(part);
      if (decoded && !values.includes(decoded)) values.push(decoded);
    }
    return values.length > 0 ? values : null;
  }

  if (type === 'single' && operator === 'eq') {
    const decoded = decodePart(body);
    return decoded ? decoded : null;
  }

  if (type === 'boolean' && operator === 'eq') {
    if (body === 'true') return true;
    if (body === 'false') return false;
    return null;
  }

  if (type === 'range' && operator === 'between') {
    const parts = body.split('|');
    if (parts.length !== 2) return null;
    const min = parseNumber(parts[0]);
    const max = parseNumber(parts[1]);
    if (min === undefined || max === undefined) return null;
    if (min === null && max === null) return null;
    if (min !== null && max !== null && min > max) return null;
    return { min, max };
  }

  if (type === 'date' && operator === 'preset') {
    return DATE_PRESET_IDS.includes(body) ? { preset: body } : null;
  }

  if (type === 'date' && operator === 'between') {
    const parts = body.split('|');
    if (parts.length !== 2) return null;
    const [from, to] = parts;
    if (from === '' && to === '') return null;
    if (from !== '' && !isValidIsoDate(from)) return null;
    if (to !== '' && !isValidIsoDate(to)) return null;
    if (from !== '' && to !== '' && from > to) return null;
    return { from: from || null, to: to || null };
  }

  return null;
}

function isSortable(column) {
  if (column.enableSorting === false) return false;
  return column.meta?.sortable !== false;
}

function parseSort(raw, columnsById) {
  if (!raw) return [];
  const sort = [];
  for (const token of raw.split(',')) {
    const desc = token.startsWith('-');
    const id = desc ? token.slice(1) : token;
    if (!id || sort.some((entry) => entry.id === id)) continue;
    const column = columnsById.get(id);
    if (!column || !isSortable(column)) continue;
    sort.push({ id, desc });
  }
  return sort;
}

function parsePositiveInteger(raw) {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const number = Number(raw);
  return number >= 1 ? number : null;
}

/**
 * Reads the table's state from the query string.
 * @param {URLSearchParams} searchParams
 * @param {Array} columns  column definitions (needed to type the filters and check sort keys)
 * @param {{ namespace?: string, viewIds?: string[] }} [options]
 * @returns {TableUrlState}
 */
export function parseTableState(searchParams, columns = [], { namespace, viewIds } = {}) {
  const state = emptyTableState();
  const key = (name) => tableParamKey(name, namespace);

  const columnsById = new Map();
  for (const column of columns) columnsById.set(getColumnId(column), column);

  state.search = searchParams.get(key('q')) || '';

  const view = searchParams.get(key('view'));
  if (view && (!viewIds || viewIds.includes(view))) state.view = view;

  state.sort = parseSort(searchParams.get(key('sort')), columnsById);

  const selectedId = searchParams.get(key('sel'));
  if (selectedId) state.selectedId = selectedId;

  state.page = parsePositiveInteger(searchParams.get(key('page'))) || 1;

  const size = parsePositiveInteger(searchParams.get(key('size')));
  if (size && PAGE_SIZES.includes(size)) state.pageSize = size;

  const filterPrefix = key('f.');
  for (const [paramName, rawValue] of searchParams.entries()) {
    if (!paramName.startsWith(filterPrefix)) continue;
    const columnId = paramName.slice(filterPrefix.length);
    const filterType = columnsById.get(columnId)?.meta?.filter?.type;
    if (!filterType) continue;
    const value = decodeFilterValue(filterType, rawValue);
    if (value !== null) state.filters[columnId] = value;
  }

  return state;
}

/**
 * The table's state as query parameters. Defaults are left out, so a table in
 * its starting state adds nothing to the URL.
 * @param {Partial<TableUrlState>} state
 * @param {{ namespace?: string, columns?: Array }} [options]  columns give each filter its type
 * @returns {URLSearchParams}
 */
export function serializeTableState(state, { namespace, columns = [] } = {}) {
  const params = new URLSearchParams();
  const key = (name) => tableParamKey(name, namespace);

  const typesById = new Map();
  for (const column of columns) typesById.set(getColumnId(column), column.meta?.filter?.type);

  if (state.search) params.set(key('q'), state.search);
  if (state.view) params.set(key('view'), state.view);

  if (Array.isArray(state.sort) && state.sort.length > 0) {
    const tokens = state.sort.map((entry) => (entry.desc ? `-${entry.id}` : entry.id));
    params.set(key('sort'), tokens.join(','));
  }

  const filters = state.filters || {};
  for (const columnId of Object.keys(filters)) {
    const type = typesById.get(columnId) || inferFilterType(filters[columnId]);
    const encoded = encodeFilterValue(type, filters[columnId]);
    if (encoded) params.set(key(`f.${columnId}`), encoded);
  }

  if (state.selectedId) params.set(key('sel'), state.selectedId);
  if (state.page && state.page > 1) params.set(key('page'), String(state.page));
  if (state.pageSize) params.set(key('size'), String(state.pageSize));

  return params;
}

// Without column definitions the value's shape still tells the type apart.
function inferFilterType(value) {
  if (Array.isArray(value)) return 'multi';
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'string') return 'single';
  if (value && (value.preset || 'from' in value || 'to' in value)) return 'date';
  if (value && ('min' in value || 'max' in value)) return 'range';
  return null;
}

/** True when the query string holds any of this table's keys. */
export function hasTableState(searchParams, { namespace } = {}) {
  for (const paramName of searchParams.keys()) {
    if (isTableParam(paramName, namespace)) return true;
  }
  return false;
}

const PLAIN_KEYS = ['q', 'view', 'sort', 'sel', 'page', 'size'];

function isTableParam(paramName, namespace) {
  for (const name of PLAIN_KEYS) {
    if (paramName === tableParamKey(name, namespace)) return true;
  }
  return paramName.startsWith(tableParamKey('f.', namespace));
}

/**
 * Replaces this table's keys in `currentParams` with `state`, keeping every
 * other parameter on the page (another table's, a designer step, …).
 * @returns {URLSearchParams}
 */
export function writeTableState(currentParams, state, { namespace, columns } = {}) {
  const next = new URLSearchParams();
  for (const [paramName, value] of currentParams.entries()) {
    if (!isTableParam(paramName, namespace)) next.append(paramName, value);
  }
  for (const [paramName, value] of serializeTableState(state, { namespace, columns }).entries()) {
    next.set(paramName, value);
  }
  return next;
}
