import { useCallback, useMemo } from 'react';
import { usePersistentState } from '@/hooks/usePersistentState.js';
import { PAGE_SIZES } from '@/lib/tableUrlState.js';

/**
 * Per-viewer table preferences, remembered per table and per user in
 * localStorage['dpdp.table.<tableId>.<userId>'] (docs/ARCHITECTURE.md §7).
 * @typedef {Object} TablePrefs
 * @property {'comfortable'|'compact'} density   row height 44px / 36px
 * @property {number} pageSize                   25, 50 or 100
 * @property {Object<string, boolean>} columnVisibility
 * @property {string[]} columnOrder              data column ids, in display order
 * @property {Object<string, number>} columnSizing  column id → width in px
 * @property {boolean} pinFirstColumn            keep the first column in view on wide tables
 */

/** @type {TablePrefs} */
export const DEFAULT_PREFS = {
  density: 'comfortable',
  pageSize: 25,
  columnVisibility: {},
  columnOrder: [],
  columnSizing: {},
  pinFirstColumn: true
};

export const DENSITIES = ['comfortable', 'compact'];

/**
 * The default density, set in Settings → Appearance (docs/SCREEN_SPECS.md
 * §15). A table uses it until someone picks a density on that table; from
 * then on the table keeps its own. Local to this browser; no request.
 */
export const DEFAULT_DENSITY_STORAGE_KEY = 'dpdp.density';

export function readDefaultDensity() {
  try {
    return window.localStorage.getItem(DEFAULT_DENSITY_STORAGE_KEY) === 'compact' ? 'compact' : 'comfortable';
  } catch {
    return 'comfortable';
  }
}

export function writeDefaultDensity(density) {
  if (!DENSITIES.includes(density)) return;
  try { window.localStorage.setItem(DEFAULT_DENSITY_STORAGE_KEY, density); } catch { /* not remembered */ }
}

export function tablePrefsKey(tableId, userId) {
  return `dpdp.table.${tableId}.${userId || 'anonymous'}`;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Whether these stored prefs carry a density chosen on the table itself. */
function hasOwnDensity(stored) {
  return isPlainObject(stored) && DENSITIES.includes(stored.density);
}

// Stored values come from an older build or a hand edit: keep only valid ones.
// A table with no density of its own takes `defaultDensity`.
export function sanitisePrefs(stored, defaultDensity = DEFAULT_PREFS.density) {
  const source = isPlainObject(stored) ? stored : {};
  let density = DENSITIES.includes(defaultDensity) ? defaultDensity : DEFAULT_PREFS.density;
  if (hasOwnDensity(source)) density = source.density;
  return {
    density,
    pageSize: PAGE_SIZES.includes(source.pageSize) ? source.pageSize : DEFAULT_PREFS.pageSize,
    columnVisibility: isPlainObject(source.columnVisibility) ? source.columnVisibility : {},
    columnOrder: Array.isArray(source.columnOrder) ? source.columnOrder.filter((id) => typeof id === 'string') : [],
    columnSizing: isPlainObject(source.columnSizing) ? source.columnSizing : {},
    pinFirstColumn: source.pinFirstColumn !== false
  };
}

/**
 * Applies a patch to stored prefs. The density is written only when the
 * patch sets it or the table already had one, so saving a column width does
 * not freeze today's default density into the table.
 */
export function applyPrefsPatch(stored, patch, defaultDensity) {
  const clean = sanitisePrefs(stored, defaultDensity);
  const changes = (typeof patch === 'function' ? patch(clean) : patch) || {};
  const next = { ...clean, ...changes };
  const patchSetsDensity = Object.prototype.hasOwnProperty.call(changes, 'density');
  if (!hasOwnDensity(stored) && !patchSetsDensity) delete next.density;
  return next;
}

/** @returns {[TablePrefs, (patch: Partial<TablePrefs> | ((current: TablePrefs) => Partial<TablePrefs>)) => void]} */
export function useTablePrefs(tableId, userId) {
  // Nothing stored yet means no density of its own, so the default applies.
  const [stored, setStored] = usePersistentState(tablePrefsKey(tableId, userId), null);
  const defaultDensity = readDefaultDensity();
  const prefs = useMemo(() => sanitisePrefs(stored, defaultDensity), [stored, defaultDensity]);

  const updatePrefs = useCallback((patch) => {
    setStored((current) => applyPrefsPatch(current, patch, readDefaultDensity()));
  }, [setStored]);

  return [prefs, updatePrefs];
}
