import { describe, it, expect, beforeEach } from 'vitest';
import {
  RECORD_GROUPS, RECORD_PAGES, matchScore, normalizeForSearch, recordsFromPage, recordsFromScreens, searchRecords
} from '../../src/components/search/searchSources.js';
import { MAX_RECENT, readRecent, recentStorageKey, rememberRecent } from '../../src/components/search/recentSearches.js';
import { paletteFilter } from '../../src/components/search/PaletteDialog.jsx';
import { MONITOR } from '../../src/fixtures/monitor.js';
import { RCA } from '../../src/fixtures/rca.js';
import { DSAR } from '../../src/fixtures/dsar.js';
import { VENDORS } from '../../src/fixtures/vendors.js';
import { ROPA } from '../../src/fixtures/ropa.js';
import { CLAUSES, CONTROLS } from '../../src/fixtures/clauses.js';
import { NOTICES } from '../../src/fixtures/notices.js';

const PAGES = {
  monitor: MONITOR,
  rca: RCA,
  dsar: DSAR,
  vendors: VENDORS,
  ropa: ROPA,
  clauses: { clauses: CLAUSES, controls: CONTROLS },
  notices: NOTICES
};

function allRecords() {
  const records = [];
  for (const source of RECORD_PAGES) records.push(...recordsFromPage(source.page, PAGES[source.page]));
  return records;
}

describe('TC-SEARCH-01 record sources', () => {
  it('TC-SEARCH-01 each /ui page gives records that open their screen with ?sel=', () => {
    const records = allRecords();
    const byId = (id) => records.find((record) => record.id === id);
    expect(byId('V-2026-014')).toMatchObject({ group: 'violations', href: '/monitor?sel=V-2026-014' });
    expect(byId('INC-2026-001')).toMatchObject({ group: 'violations', href: '/rca?sel=INC-2026-001', title: 'Pre-consent CRM enrolment' });
    expect(byId('DSAR-2026-126')).toMatchObject({ group: 'requests', title: 'कमला बाई', href: '/dsar?view=all&sel=DSAR-2026-126' });
    expect(byId('VND-001')).toMatchObject({ group: 'vendors', title: 'Segment / Klaviyo', href: '/vendors?view=all&sel=VND-001' });
    expect(byId('ROPA-002')).toMatchObject({ group: 'ropa', href: '/ropa?sel=ROPA-002' });
    expect(byId('CTRL-001')).toMatchObject({ group: 'clauses', href: '/clauses?q=CTRL-001' });
    // R-14: a register clause sent as "6(1)" is found and shown as "S.6(1)".
    expect(byId('S.6(1)')).toMatchObject({ group: 'clauses', title: 'Consent', href: `/clauses?q=${encodeURIComponent('S.6(1)')}` });
    expect(byId('6(1)')).toBeUndefined();
    const gap = records.find((record) => record.group === 'notices');
    expect(gap.href).toBe(`/notices?sel=${encodeURIComponent('gap:graph:ConsentNoticeAndRecording')}`);
  });

  it('TC-SEARCH-01 every group is one of the known groups', () => {
    const groupIds = RECORD_GROUPS.map((group) => group.id);
    for (const record of allRecords()) expect(groupIds).toContain(record.group);
  });

  it('TC-SEARCH-01 no data, no run (null) or an unknown page gives no records', () => {
    expect(recordsFromPage('dsar', null)).toEqual([]);
    expect(recordsFromPage('dsar', undefined)).toEqual([]);
    expect(recordsFromPage('shell', { counts: {} })).toEqual([]);
    expect(recordsFromPage('dsar', { requests: [{ name: 'no id' }] })).toEqual([]);
  });

  it('TC-SEARCH-01 consent screens come from the table rows; unsaved drafts are left out', () => {
    const records = recordsFromScreens([
      { rowId: 'SCR-001', name: 'Sign-up consent', statusText: 'Draft', application: 'apnaMarket', unsaved: false },
      { rowId: 'draft-1', name: 'New screen', unsaved: true }
    ]);
    expect(records).toEqual([expect.objectContaining({ id: 'SCR-001', group: 'screens', href: '/consent?sel=SCR-001' })]);
    expect(recordsFromScreens(undefined)).toEqual([]);
  });

  it('TC-SEARCH-01 an exact ID is the top match of its group', () => {
    const results = searchRecords(allRecords(), 'inc-2026-002');
    expect(results[0].group.id).toBe('violations');
    expect(results[0].records[0].id).toBe('INC-2026-002');
  });

  it('TC-SEARCH-01 ID beats title beats subtitle; no match is 0', () => {
    const record = { id: 'VND-001', title: 'Segment / Klaviyo', subtitle: 'CRM & campaigns' };
    expect(matchScore(record, 'VND-001')).toBe(1);
    expect(matchScore(record, 'vnd')).toBeGreaterThan(matchScore(record, 'klaviyo'));
    expect(matchScore(record, 'klaviyo')).toBeGreaterThan(matchScore(record, 'campaigns'));
    expect(matchScore(record, 'razorpay')).toBe(0);
    expect(matchScore(record, '   ')).toBe(0);
  });

  it('TC-SEARCH-01 groups keep RECORD_GROUPS order and the per-group limit', () => {
    const many = [];
    for (let index = 0; index < 20; index += 1) many.push({ key: `r${index}`, group: 'notices', id: '', title: `Notice ${index}`, subtitle: '' });
    many.push({ key: 'v', group: 'vendors', id: 'VND-9', title: 'Notice vendor', subtitle: '' });
    const results = searchRecords(many, 'notice', 6);
    expect(results.map((result) => result.group.id)).toEqual(['vendors', 'notices']);
    expect(results[1].records).toHaveLength(6);
    expect(searchRecords(many, '')).toEqual([]);
  });
});

describe('TC-SEARCH-02 Hindi and Bengali', () => {
  it('TC-SEARCH-02 Devanagari and Bengali names match as typed (NFC), with no transliteration', () => {
    const records = [
      { key: 'a', group: 'requests', id: 'DSAR-1', title: 'कमला बाई', subtitle: '' },
      { key: 'b', group: 'requests', id: 'DSAR-2', title: 'সুমিতা ঘোষ', subtitle: '' }
    ];
    expect(searchRecords(records, 'कमला')[0].records.map((record) => record.id)).toEqual(['DSAR-1']);
    expect(searchRecords(records, 'সুমিতা')[0].records.map((record) => record.id)).toEqual(['DSAR-2']);
    // Transliterations do not match.
    expect(searchRecords(records, 'kamla')).toEqual([]);
    expect(searchRecords(records, 'sumita')).toEqual([]);
  });

  it('TC-SEARCH-02 decomposed input matches a composed name (NFC)', () => {
    // "क़" written as क + nukta (decomposed) vs the precomposed letter.
    const composed = 'क़मर';
    const decomposed = 'क़मर';
    expect(normalizeForSearch(decomposed)).toBe(normalizeForSearch(composed));
    expect(matchScore({ id: '', title: composed, subtitle: '' }, decomposed)).toBeGreaterThan(0);
  });
});

describe('TC-SEARCH-01 palette ranking', () => {
  it('TC-SEARCH-01 a record whose ID contains the query outranks any page or action', () => {
    const recordScore = paletteFilter('record:rca:INC-2026-001', 'INC-2026-001', ['INC-2026-001', 'Pre-consent CRM enrolment', '']);
    const pageScore = paletteFilter('page Root cause', 'INC-2026-001', []);
    expect(recordScore).toBe(1);
    expect(recordScore).toBeGreaterThan(pageScore);
    expect(paletteFilter('page Root cause', 'root cause', [])).toBeGreaterThan(0);
  });
});

describe('recent items and searches', () => {
  beforeEach(() => window.localStorage.clear());

  const record = (index) => ({ key: `rca:INC-${index}`, group: 'violations', id: `INC-${index}`, title: `Incident ${index}`, subtitle: 'x', href: `/rca?sel=INC-${index}` });

  it('keeps 8 of each, newest first, without duplicates, per user', () => {
    for (let index = 0; index < 10; index += 1) rememberRecent('u1', record(index), `query ${index}`);
    rememberRecent('u1', record(5), 'QUERY 5');
    const recent = readRecent('u1');
    expect(recent.items).toHaveLength(MAX_RECENT);
    expect(recent.items[0].id).toBe('INC-5');
    expect(recent.items.filter((item) => item.id === 'INC-5')).toHaveLength(1);
    expect(recent.searches).toHaveLength(MAX_RECENT);
    expect(recent.searches[0]).toBe('QUERY 5');
    expect(recent.searches.filter((query) => query.toLowerCase() === 'query 5')).toHaveLength(1);
    expect(readRecent('u2')).toEqual({ items: [], searches: [] });
    expect(window.localStorage.getItem('dpdp.search.recent.u1')).not.toBeNull();
    expect(recentStorageKey('u1')).toBe('dpdp.search.recent.u1');
  });

  it('ignores corrupt storage and unsafe links', () => {
    window.localStorage.setItem(recentStorageKey('u1'), '{not json');
    expect(readRecent('u1')).toEqual({ items: [], searches: [] });
    window.localStorage.setItem(recentStorageKey('u1'), JSON.stringify({ items: [{ key: 'x', href: 'https://evil.example' }, { key: 'y', href: '/rca' }], searches: [3, ' a '] }));
    expect(readRecent('u1')).toEqual({ items: [{ key: 'y', group: '', id: '', title: '', href: '/rca' }], searches: ['a'] });
  });

  it('an empty query is not remembered as a search', () => {
    rememberRecent('u1', record(1), '  ');
    expect(readRecent('u1').searches).toEqual([]);
  });
});
