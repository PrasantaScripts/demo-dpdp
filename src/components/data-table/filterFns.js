// Pure matching logic for the DataTable kit: search, the five filter types,
// segmented views, option counts and chip labels. No React here, so every rule
// is unit tested (web/tests/unit/filterFns.test.js).
import { endOfDay, endOfQuarter, format, isValid, parseISO, startOfDay, startOfQuarter, subDays } from 'date-fns';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { getColumnId } from '@/lib/tableUrlState.js';

export const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'last30', label: 'Last 30 days' },
  { id: 'last90', label: 'Last 90 days' },
  { id: 'thisQuarter', label: 'This quarter' }
];

/**
 * The window a preset covers, relative to `now`. "Last 7 days" includes today.
 * @returns {{ from: Date, to: Date } | null}
 */
export function resolveDatePreset(presetId, now = new Date()) {
  const endOfToday = endOfDay(now);
  switch (presetId) {
    case 'today': return { from: startOfDay(now), to: endOfToday };
    case 'last7': return { from: startOfDay(subDays(now, 6)), to: endOfToday };
    case 'last30': return { from: startOfDay(subDays(now, 29)), to: endOfToday };
    case 'last90': return { from: startOfDay(subDays(now, 89)), to: endOfToday };
    case 'thisQuarter': return { from: startOfQuarter(now), to: endOfQuarter(now) };
    default: return null;
  }
}

/** A Date from a Date, an ISO string or a timestamp; null when it is not a date. */
export function toDate(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') return null;
  let date = null;
  if (rawValue instanceof Date) date = rawValue;
  else if (typeof rawValue === 'number') date = new Date(rawValue);
  else if (typeof rawValue === 'string') date = parseISO(rawValue);
  return date && isValid(date) ? date : null;
}

/** The from/to window of a date filter value ({ preset } or { from, to }). */
export function resolveDateFilter(filterValue, now = new Date()) {
  if (!filterValue) return null;
  if (filterValue.preset) return resolveDatePreset(filterValue.preset, now);
  const from = filterValue.from ? startOfDay(parseISO(filterValue.from)) : null;
  const to = filterValue.to ? endOfDay(parseISO(filterValue.to)) : null;
  if (!from && !to) return null;
  return { from, to };
}

/**
 * The active filters of the columns the server filters (meta.filter.server),
 * by column id: what a table sends with its request.
 * @returns {Object<string, any>}
 */
export function serverFilterValues(columns, filters) {
  const values = {};
  for (const column of columns) {
    const filter = column.meta?.filter;
    if (!filter?.server) continue;
    const columnId = getColumnId(column);
    if (isFilterActive(filter.type, filters[columnId])) values[columnId] = filters[columnId];
  }
  return values;
}

/**
 * A date filter as the days a server takes ("2026-11-01"): a preset becomes
 * its window, a custom range is passed as picked. Either end may be null.
 * @returns {{ from: string|null, to: string|null }}
 */
export function dateFilterDays(filterValue, now = new Date()) {
  if (!filterValue) return { from: null, to: null };
  if (!filterValue.preset) return { from: filterValue.from || null, to: filterValue.to || null };
  const presetWindow = resolveDatePreset(filterValue.preset, now);
  if (!presetWindow) return { from: null, to: null };
  return { from: format(presetWindow.from, 'yyyy-MM-dd'), to: format(presetWindow.to, 'yyyy-MM-dd') };
}

/** False for a filter value that would match everything (empty list, no bounds). */
export function isFilterActive(type, value) {
  if (value === null || value === undefined) return false;
  switch (type) {
    case 'multi': return Array.isArray(value) && value.length > 0;
    case 'single': return typeof value === 'string' && value !== '';
    case 'range': return Number.isFinite(value.min) || Number.isFinite(value.max);
    case 'date': return Boolean(value.preset || value.from || value.to);
    case 'boolean': return typeof value === 'boolean';
    default: return false;
  }
}

function asList(cellValue) {
  if (Array.isArray(cellValue)) return cellValue;
  if (cellValue === null || cellValue === undefined) return [];
  return [cellValue];
}

/**
 * Does one cell value pass one filter? Array cell values (PII types, tags)
 * pass a multi or single filter when any of their items does.
 */
export function matchesFilter(type, cellValue, filterValue, { now = new Date() } = {}) {
  if (!isFilterActive(type, filterValue)) return true;

  if (type === 'multi') {
    const wanted = filterValue.map(String);
    for (const item of asList(cellValue)) {
      if (wanted.includes(String(item))) return true;
    }
    return false;
  }

  if (type === 'single') {
    for (const item of asList(cellValue)) {
      if (String(item) === filterValue) return true;
    }
    return false;
  }

  if (type === 'range') {
    if (cellValue === null || cellValue === undefined || cellValue === '') return false;
    const number = Number(cellValue);
    if (!Number.isFinite(number)) return false;
    if (Number.isFinite(filterValue.min) && number < filterValue.min) return false;
    if (Number.isFinite(filterValue.max) && number > filterValue.max) return false;
    return true;
  }

  if (type === 'date') {
    const date = toDate(cellValue);
    const dateWindow = resolveDateFilter(filterValue, now);
    if (!date || !dateWindow) return false;
    if (dateWindow.from && date < dateWindow.from) return false;
    if (dateWindow.to && date > dateWindow.to) return false;
    return true;
  }

  if (type === 'boolean') {
    const truthy = cellValue === true || cellValue === 'true' || cellValue === 1;
    return truthy === filterValue;
  }

  return true;
}

// Reads a dotted path ('owner.name') from a record.
function readPath(record, path) {
  let current = record;
  for (const part of String(path).split('.')) {
    if (current === null || current === undefined) return undefined;
    current = current[part];
  }
  return current;
}

/**
 * The value a column filters and searches on: `meta.filterValue(row)` when the
 * column gives one, else its accessor.
 */
export function getColumnValue(record, column) {
  if (typeof column.meta?.filterValue === 'function') return column.meta.filterValue(record);
  if (typeof column.accessorFn === 'function') return column.accessorFn(record, 0);
  if (column.accessorKey) return readPath(record, column.accessorKey);
  return undefined;
}

/** The column's readable name: meta.label, else a string header, else its id. */
export function getColumnLabel(column) {
  if (column.meta?.label) return column.meta.label;
  if (typeof column.header === 'string') return column.header;
  return formatIdentifierLabel(getColumnId(column));
}

function normaliseText(value) {
  return String(value).normalize('NFC').toLocaleLowerCase();
}

function searchableText(value) {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(searchableText).join(' ');
  if (typeof value === 'object' && !(value instanceof Date)) return '';
  return String(value);
}

/**
 * Builds the list of value readers the search box looks at. `searchFields`
 * holds column ids or record paths; without it every accessor column is
 * searched unless it sets `meta.searchable: false`.
 * @returns {{ id: string, read: (record: Object) => any }[]}
 */
export function buildSearchReaders(columns, searchFields) {
  const columnsById = new Map();
  for (const column of columns) columnsById.set(getColumnId(column), column);

  const readers = [];
  if (Array.isArray(searchFields)) {
    for (const field of searchFields) {
      const column = columnsById.get(String(field).replace(/\./g, '_'));
      if (column) readers.push({ id: getColumnId(column), read: (record) => getColumnValue(record, column) });
      else readers.push({ id: String(field), read: (record) => readPath(record, field) });
    }
    return readers;
  }

  for (const column of columns) {
    const hasAccessor = column.accessorKey || typeof column.accessorFn === 'function';
    if (!hasAccessor || column.meta?.searchable === false) continue;
    readers.push({ id: getColumnId(column), read: (record) => getColumnValue(record, column) });
  }
  return readers;
}

/** Case-insensitive substring match over the readers. Hindi and Bengali match as typed. */
export function matchesSearch(record, query, readers) {
  const needle = normaliseText(query || '').trim();
  if (!needle) return true;
  for (const reader of readers) {
    const text = searchableText(reader.read(record));
    if (text && normaliseText(text).includes(needle)) return true;
  }
  return false;
}

/**
 * Rows that pass the search and every filter (an intersection).
 * @param {Object[]} records
 * @param {{ search?: string, filters?: Object, columns: Array, searchReaders?: Array, skipColumnId?: string, now?: Date }} options
 *   `skipColumnId` leaves one filter out, for that filter's own option counts.
 */
export function applySearchAndFilters(records, { search = '', filters = {}, columns, searchReaders, skipColumnId, now = new Date() }) {
  const readers = searchReaders || buildSearchReaders(columns, undefined);
  const activeFilters = [];
  for (const column of columns) {
    const columnId = getColumnId(column);
    const type = column.meta?.filter?.type;
    if (!type || columnId === skipColumnId) continue;
    // A server filter (meta.filter.server) was applied by the server already.
    if (column.meta.filter.server) continue;
    if (isFilterActive(type, filters[columnId])) activeFilters.push({ column, type, value: filters[columnId] });
  }

  const matching = [];
  for (const record of records) {
    if (!matchesSearch(record, search, readers)) continue;
    let passes = true;
    for (const filter of activeFilters) {
      if (!matchesFilter(filter.type, getColumnValue(record, filter.column), filter.value, { now })) {
        passes = false;
        break;
      }
    }
    if (passes) matching.push(record);
  }
  return matching;
}

/** How many records hold each value of a column (arrays count once per item). */
export function countValues(records, column) {
  const counts = new Map();
  for (const record of records) {
    for (const item of asList(getColumnValue(record, column))) {
      if (item === null || item === undefined || item === '') continue;
      const key = String(item);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

/**
 * The choices a multi or single filter offers: `meta.filter.options` when
 * given (strings or { value, label, icon }), else the distinct values found in
 * the data, labelled with formatIdentifierLabel.
 * @returns {{ value: string, label: string, icon?: any }[]}
 */
export function getFilterOptions(column, records) {
  const declared = column.meta?.filter?.options;
  const options = [];
  if (Array.isArray(declared)) {
    for (const option of declared) {
      if (typeof option === 'string') options.push({ value: option, label: formatIdentifierLabel(option) });
      else if (option && option.value !== undefined) options.push({ value: String(option.value), label: option.label ?? String(option.value), icon: option.icon });
    }
    return options;
  }
  const distinct = [...countValues(records, column).keys()].sort((left, right) => left.localeCompare(right));
  for (const value of distinct) options.push({ value, label: formatIdentifierLabel(value) });
  return options;
}

// '1 Nov 2026', as date-fns format(date, 'd MMM yyyy') writes it. Spelled out
// here so every table screen does not download date-fns' formatter and its
// English locale for one chip label (docs/BUILD_REPORT.md §2).
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDay(isoDate) {
  const date = parseISO(isoDate);
  // date-fns format throws on an invalid date; keep that behaviour.
  if (!isValid(date)) throw new Error('Invalid time value');
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${String(date.getFullYear()).padStart(4, '0')}`;
}

function formatNumber(number) {
  return Number(number).toLocaleString('en-IN');
}

/** Chip text for an applied filter, e.g. "High, Critical" or "Last 30 days". */
export function describeFilterValue(column, value) {
  const filter = column.meta?.filter || {};
  switch (filter.type) {
    case 'multi':
    case 'single': {
      const options = getFilterOptions(column, []);
      const labels = [];
      for (const item of asList(value)) {
        const option = options.find((candidate) => candidate.value === String(item));
        labels.push(option ? option.label : formatIdentifierLabel(String(item)));
      }
      if (labels.length > 2) return `${labels.slice(0, 2).join(', ')} +${labels.length - 2}`;
      return labels.join(', ');
    }
    case 'range': {
      const prefix = filter.prefix || '';
      const hasMin = Number.isFinite(value.min);
      const hasMax = Number.isFinite(value.max);
      if (hasMin && hasMax) return `${prefix}${formatNumber(value.min)}–${prefix}${formatNumber(value.max)}`;
      if (hasMin) return `at least ${prefix}${formatNumber(value.min)}`;
      return `at most ${prefix}${formatNumber(value.max)}`;
    }
    case 'date': {
      if (value.preset) return DATE_PRESETS.find((preset) => preset.id === value.preset)?.label || value.preset;
      if (value.from && value.to) return `${formatDay(value.from)} – ${formatDay(value.to)}`;
      if (value.from) return `from ${formatDay(value.from)}`;
      return `until ${formatDay(value.to)}`;
    }
    case 'boolean':
      return value ? (filter.trueLabel || 'Yes') : (filter.falseLabel || 'No');
    default:
      return '';
  }
}
