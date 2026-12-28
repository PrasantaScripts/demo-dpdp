import { getColumnValue } from './filterFns.js';

/**
 * The list the grid renders: rows, or (with `groupBy`) a header item before
 * each group followed by its rows unless the group is collapsed. Groups keep
 * the order in which the sorted rows first mention them, except the group of
 * rows with no value, which always comes last ("No clause").
 * @param {Array} rows        TanStack rows, already sorted
 * @param {string|Function|null} groupBy  a column id / record path, or (record) => key
 * @param {Array} columns     prepared columns, to read a column's value
 * @param {Set<string>} collapsedKeys
 * @param {string} [emptyGroupLabel]  the label of the group of rows with no value
 * @returns {({ kind: 'row', row: Object } | { kind: 'group', key: string, label: string, count: number, collapsed: boolean, records: Object[] })[]}
 */
export function buildDisplayItems(rows, groupBy, columns, collapsedKeys, emptyGroupLabel = 'None') {
  if (!groupBy) return rows.map((row) => ({ kind: 'row', row }));

  const column = typeof groupBy === 'string'
    ? columns.find((candidate) => candidate.id === groupBy) || { accessorKey: groupBy }
    : null;

  const groups = new Map();
  let emptyGroupRows = null;
  for (const row of rows) {
    const rawKey = column ? getColumnValue(row.original, column) : groupBy(row.original);
    const key = Array.isArray(rawKey) ? rawKey.join(', ') : String(rawKey ?? '');
    if (key === '') {
      if (!emptyGroupRows) emptyGroupRows = [];
      emptyGroupRows.push(row);
      continue;
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  if (emptyGroupRows) groups.set('', emptyGroupRows);

  const items = [];
  for (const [key, groupRows] of groups) {
    const collapsed = collapsedKeys.has(key);
    items.push({
      kind: 'group',
      key,
      label: key || emptyGroupLabel,
      count: groupRows.length,
      collapsed,
      records: groupRows.map((row) => row.original)
    });
    if (!collapsed) {
      for (const row of groupRows) items.push({ kind: 'row', row });
    }
  }
  return items;
}
