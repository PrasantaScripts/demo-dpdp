import { useCallback, useMemo } from 'react';
import { applySearchAndFilters, buildSearchReaders, countValues, getFilterOptions } from './filterFns.js';

function applyView(records, view) {
  if (!view || typeof view.filter !== 'function') return records;
  return records.filter((record) => view.filter(record));
}

/**
 * The rows the table shows, step by step: search and filters (client mode
 * only; in "server-filters" mode the server already did it), then the active
 * segmented view. Also the live count of every view and, per filter, the
 * options with how many rows hold each.
 */
export function useTableRows({ data, columns, views, activeView, search, filters, searchFields, mode, now }) {
  const isServerFiltered = mode === 'server-filters';
  const searchFieldsKey = Array.isArray(searchFields) ? searchFields.join('|') : '';

  const searchReaders = useMemo(
    () => buildSearchReaders(columns, searchFields),
    // searchFields is compared by content so an inline array is fine.
    [columns, searchFieldsKey]
  );
  const searchColumnIds = useMemo(() => new Set(searchReaders.map((reader) => reader.id)), [searchReaders]);

  const matchingRecords = useMemo(() => {
    if (isServerFiltered) return data;
    return applySearchAndFilters(data, { search, filters, columns, searchReaders, now });
  }, [isServerFiltered, data, search, filters, columns, searchReaders, now]);

  const viewCounts = useMemo(() => {
    const counts = {};
    for (const view of views || []) counts[view.id] = applyView(matchingRecords, view).length;
    return counts;
  }, [views, matchingRecords]);

  const visibleRecords = useMemo(() => applyView(matchingRecords, activeView), [matchingRecords, activeView]);

  // Counts for one filter leave that filter out, so they show what choosing
  // each option would give (standard faceting).
  const getOptions = useCallback((columnId) => {
    const column = columns.find((candidate) => candidate.id === columnId);
    if (!column) return [];
    // A server filter's rows are already filtered by it, so counts would
    // mislead: its options are listed without them.
    if (column.meta?.filter?.server) return getFilterOptions(column, data);
    const inView = applyView(data, activeView);
    const base = isServerFiltered
      ? inView
      : applySearchAndFilters(inView, { search, filters, columns, searchReaders, skipColumnId: columnId, now });
    const counts = countValues(base, column);
    const options = getFilterOptions(column, data);
    return options.map((option) => ({ ...option, count: counts.get(option.value) || 0 }));
  }, [columns, data, activeView, isServerFiltered, search, filters, searchReaders, now]);

  return { searchColumnIds, matchingRecords, visibleRecords, viewCounts, getOptions };
}
