// Saved table views: a name plus the search, filters, sort, segmented view,
// columns and density at the time of saving (docs/ARCHITECTURE.md §7).
//
// Stored per table and per user in localStorage['dpdp.views.<tableId>.<userId>']
// as { views: SavedView[], defaultViewId: string|null }. Storage that is
// corrupt, blocked or full never throws: reads fall back to "no views" and
// writes report false.

/**
 * @typedef {Object} SavedView
 * @property {string} id
 * @property {string} name
 * @property {Object} state   { search, filters, sort, view, columns, density }
 * @property {string} createdAt  ISO timestamp
 */

const MAX_NAME_LENGTH = 80;

/** The storage key for one table and one user. */
export function savedViewsKey(tableId, userId) {
  return `dpdp.views.${tableId}.${userId || 'anonymous'}`;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Keeps only well-formed entries, so one bad record does not hide the rest.
function sanitiseView(candidate) {
  if (!isPlainObject(candidate)) return null;
  if (typeof candidate.id !== 'string' || candidate.id === '') return null;
  if (typeof candidate.name !== 'string' || candidate.name.trim() === '') return null;
  return {
    id: candidate.id,
    name: candidate.name.trim().slice(0, MAX_NAME_LENGTH),
    state: isPlainObject(candidate.state) ? candidate.state : {},
    createdAt: typeof candidate.createdAt === 'string' ? candidate.createdAt : ''
  };
}

function readStore(key) {
  let parsed = null;
  try {
    const raw = window.localStorage.getItem(key);
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  if (!isPlainObject(parsed)) return { views: [], defaultViewId: null };

  const views = [];
  const rawViews = Array.isArray(parsed.views) ? parsed.views : [];
  for (const candidate of rawViews) {
    const view = sanitiseView(candidate);
    if (view && !views.some((existing) => existing.id === view.id)) views.push(view);
  }
  const defaultViewId = views.some((view) => view.id === parsed.defaultViewId) ? parsed.defaultViewId : null;
  return { views, defaultViewId };
}

function writeStore(key, store) {
  try {
    window.localStorage.setItem(key, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

function newViewId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `view-${crypto.randomUUID()}`;
  return `view-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function cleanName(name) {
  if (typeof name !== 'string') return '';
  return name.trim().slice(0, MAX_NAME_LENGTH);
}

/** @returns {SavedView[]} */
export function listSavedViews(tableId, userId) {
  return readStore(savedViewsKey(tableId, userId)).views;
}

/** @returns {string|null} */
export function getDefaultViewId(tableId, userId) {
  return readStore(savedViewsKey(tableId, userId)).defaultViewId;
}

/** @returns {SavedView|null} */
export function getDefaultSavedView(tableId, userId) {
  const store = readStore(savedViewsKey(tableId, userId));
  return store.views.find((view) => view.id === store.defaultViewId) || null;
}

/**
 * Saves a new view. Returns it, or null when the name is empty or storage failed.
 * @returns {SavedView|null}
 */
export function createSavedView(tableId, userId, { name, state }) {
  const trimmed = cleanName(name);
  if (!trimmed) return null;
  const key = savedViewsKey(tableId, userId);
  const store = readStore(key);
  const view = {
    id: newViewId(),
    name: trimmed,
    state: isPlainObject(state) ? state : {},
    createdAt: new Date().toISOString()
  };
  store.views.push(view);
  return writeStore(key, store) ? view : null;
}

/** @returns {SavedView|null} the renamed view, or null */
export function renameSavedView(tableId, userId, viewId, name) {
  const trimmed = cleanName(name);
  if (!trimmed) return null;
  const key = savedViewsKey(tableId, userId);
  const store = readStore(key);
  const view = store.views.find((candidate) => candidate.id === viewId);
  if (!view) return null;
  view.name = trimmed;
  return writeStore(key, store) ? view : null;
}

/** Replaces a view's saved state with the current one. @returns {SavedView|null} */
export function updateSavedViewState(tableId, userId, viewId, state) {
  const key = savedViewsKey(tableId, userId);
  const store = readStore(key);
  const view = store.views.find((candidate) => candidate.id === viewId);
  if (!view) return null;
  view.state = isPlainObject(state) ? state : {};
  return writeStore(key, store) ? view : null;
}

/** Deletes a view; it stops being the default if it was. @returns {boolean} */
export function deleteSavedView(tableId, userId, viewId) {
  const key = savedViewsKey(tableId, userId);
  const store = readStore(key);
  const remaining = store.views.filter((view) => view.id !== viewId);
  if (remaining.length === store.views.length) return false;
  const defaultViewId = store.defaultViewId === viewId ? null : store.defaultViewId;
  return writeStore(key, { views: remaining, defaultViewId });
}

/**
 * Makes a view the one applied when the table opens without state in the URL.
 * Pass null to clear the default. @returns {boolean}
 */
export function setDefaultSavedView(tableId, userId, viewId) {
  const key = savedViewsKey(tableId, userId);
  const store = readStore(key);
  if (viewId !== null && !store.views.some((view) => view.id === viewId)) return false;
  return writeStore(key, { views: store.views, defaultViewId: viewId });
}
