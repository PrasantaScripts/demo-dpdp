import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  savedViewsKey, listSavedViews, createSavedView, renameSavedView, deleteSavedView,
  setDefaultSavedView, getDefaultSavedView, getDefaultViewId, updateSavedViewState
} from '../../src/lib/savedViews.js';

const TABLE = 'rca.incidents';

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('TC-UNIT-04 saved views storage', () => {
  it('TC-UNIT-04 creates views under dpdp.views.<tableId>.<userId>', () => {
    const view = createSavedView(TABLE, 'u1', { name: '  High this month ', state: { search: 'x', filters: { severity: ['high'] } } });
    expect(view).toMatchObject({ name: 'High this month', state: { search: 'x' } });
    expect(view.id).toMatch(/^view-/);
    expect(savedViewsKey(TABLE, 'u1')).toBe('dpdp.views.rca.incidents.u1');
    expect(JSON.parse(window.localStorage.getItem('dpdp.views.rca.incidents.u1')).views).toHaveLength(1);
    expect(listSavedViews(TABLE, 'u1').map((saved) => saved.name)).toEqual(['High this month']);
  });

  it('TC-UNIT-04 refuses an empty name', () => {
    expect(createSavedView(TABLE, 'u1', { name: '   ', state: {} })).toBeNull();
    expect(listSavedViews(TABLE, 'u1')).toEqual([]);
  });

  it('TC-UNIT-04 renames, updates and deletes', () => {
    const first = createSavedView(TABLE, 'u1', { name: 'One', state: {} });
    const second = createSavedView(TABLE, 'u1', { name: 'Two', state: {} });
    expect(renameSavedView(TABLE, 'u1', first.id, 'First')).toMatchObject({ name: 'First' });
    expect(renameSavedView(TABLE, 'u1', first.id, '')).toBeNull();
    expect(renameSavedView(TABLE, 'u1', 'missing', 'X')).toBeNull();
    expect(updateSavedViewState(TABLE, 'u1', second.id, { search: 'new' })).toMatchObject({ state: { search: 'new' } });
    expect(deleteSavedView(TABLE, 'u1', second.id)).toBe(true);
    expect(deleteSavedView(TABLE, 'u1', second.id)).toBe(false);
    expect(listSavedViews(TABLE, 'u1').map((saved) => saved.name)).toEqual(['First']);
  });

  it('TC-UNIT-04 sets and clears the default; deleting the default clears it', () => {
    const view = createSavedView(TABLE, 'u1', { name: 'Mine', state: { view: 'open' } });
    expect(setDefaultSavedView(TABLE, 'u1', 'missing')).toBe(false);
    expect(setDefaultSavedView(TABLE, 'u1', view.id)).toBe(true);
    expect(getDefaultViewId(TABLE, 'u1')).toBe(view.id);
    expect(getDefaultSavedView(TABLE, 'u1')).toMatchObject({ name: 'Mine' });
    expect(setDefaultSavedView(TABLE, 'u1', null)).toBe(true);
    expect(getDefaultSavedView(TABLE, 'u1')).toBeNull();
    setDefaultSavedView(TABLE, 'u1', view.id);
    deleteSavedView(TABLE, 'u1', view.id);
    expect(getDefaultViewId(TABLE, 'u1')).toBeNull();
  });

  it('TC-UNIT-04 keeps views per user and per table', () => {
    createSavedView(TABLE, 'u1', { name: 'Priya view', state: {} });
    createSavedView(TABLE, 'u2', { name: 'Arjun view', state: {} });
    createSavedView('dsar.requests', 'u1', { name: 'DSAR view', state: {} });
    expect(listSavedViews(TABLE, 'u1').map((saved) => saved.name)).toEqual(['Priya view']);
    expect(listSavedViews(TABLE, 'u2').map((saved) => saved.name)).toEqual(['Arjun view']);
    expect(listSavedViews('dsar.requests', 'u1').map((saved) => saved.name)).toEqual(['DSAR view']);
  });

  it('TC-UNIT-04 survives corrupt storage', () => {
    const key = savedViewsKey(TABLE, 'u1');
    window.localStorage.setItem(key, '{not json');
    expect(listSavedViews(TABLE, 'u1')).toEqual([]);
    expect(getDefaultSavedView(TABLE, 'u1')).toBeNull();

    window.localStorage.setItem(key, JSON.stringify({ views: 'nope', defaultViewId: 7 }));
    expect(listSavedViews(TABLE, 'u1')).toEqual([]);

    // Bad entries are dropped, good ones kept; a default pointing nowhere is ignored.
    window.localStorage.setItem(key, JSON.stringify({
      views: [null, { id: 'a', name: 'Good', state: { q: 1 } }, { id: 'b' }, { id: 'a', name: 'Duplicate' }, { name: 'No id' }],
      defaultViewId: 'b'
    }));
    expect(listSavedViews(TABLE, 'u1').map((saved) => saved.name)).toEqual(['Good']);
    expect(getDefaultViewId(TABLE, 'u1')).toBeNull();

    // Creating over corrupt storage starts a fresh list.
    window.localStorage.setItem(key, '[1,2,3]');
    expect(createSavedView(TABLE, 'u1', { name: 'Fresh', state: {} })).not.toBeNull();
    expect(listSavedViews(TABLE, 'u1').map((saved) => saved.name)).toEqual(['Fresh']);
  });

  it('TC-UNIT-04 never throws when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    expect(listSavedViews(TABLE, 'u1')).toEqual([]);
    expect(createSavedView(TABLE, 'u1', { name: 'X', state: {} })).toBeNull();
    expect(setDefaultSavedView(TABLE, 'u1', null)).toBe(false);
  });
});
