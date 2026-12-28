// Recent items and recent searches of the command palette, per user, in
// localStorage['dpdp.search.recent.<userId>'] (docs/ARCHITECTURE.md §6).
// Pure functions; storage is passed in so tests can use their own.
import { normalizeForSearch } from './searchSources.js';

export const MAX_RECENT = 8;

export function recentStorageKey(userId) {
  return `dpdp.search.recent.${userId || 'anonymous'}`;
}

function cleanRecentItem(item) {
  if (!item || typeof item !== 'object') return null;
  if (typeof item.key !== 'string' || typeof item.href !== 'string' || !item.href.startsWith('/')) return null;
  return {
    key: item.key,
    group: typeof item.group === 'string' ? item.group : '',
    id: typeof item.id === 'string' ? item.id : '',
    title: typeof item.title === 'string' ? item.title : '',
    href: item.href
  };
}

/** { items, searches }, newest first; corrupt or missing storage gives empty lists. */
export function readRecent(userId, storage = globalThis.localStorage) {
  const empty = { items: [], searches: [] };
  let parsed;
  try {
    parsed = JSON.parse(storage.getItem(recentStorageKey(userId)) || 'null');
  } catch {
    return empty;
  }
  if (!parsed || typeof parsed !== 'object') return empty;
  const items = [];
  for (const raw of Array.isArray(parsed.items) ? parsed.items : []) {
    const item = cleanRecentItem(raw);
    if (item && items.length < MAX_RECENT) items.push(item);
  }
  const searches = [];
  for (const raw of Array.isArray(parsed.searches) ? parsed.searches : []) {
    if (typeof raw === 'string' && raw.trim() && searches.length < MAX_RECENT) searches.push(raw.trim());
  }
  return { items, searches };
}

function writeRecent(userId, recent, storage) {
  try {
    storage.setItem(recentStorageKey(userId), JSON.stringify(recent));
  } catch {
    // Storage full or blocked: recents are a convenience, nothing breaks.
  }
}

/**
 * Remembers an opened record (and the query that found it), newest first,
 * without duplicates, at most MAX_RECENT of each. Returns the new lists.
 */
export function rememberRecent(userId, record, query, storage = globalThis.localStorage) {
  const current = readRecent(userId, storage);
  const item = cleanRecentItem(record);
  const items = item ? [item, ...current.items.filter((existing) => existing.key !== item.key)].slice(0, MAX_RECENT) : current.items;
  const trimmed = String(query ?? '').trim();
  let searches = current.searches;
  if (trimmed) {
    const needle = normalizeForSearch(trimmed);
    searches = [trimmed, ...current.searches.filter((existing) => normalizeForSearch(existing) !== needle)].slice(0, MAX_RECENT);
  }
  const next = { items, searches };
  writeRecent(userId, next, storage);
  return next;
}
