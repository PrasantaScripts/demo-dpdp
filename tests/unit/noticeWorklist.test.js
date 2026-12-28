// N8 (2026-12-09): the Notice design worklist matched purposes to notices by
// comparing every purpose with every notice (and every graph gap), working
// out both keys' normal spelling each time. With a few hundred purposes that
// is tens of thousands of comparisons on every change to the page's lists.
import { describe, it, expect } from 'vitest';
import { buildWorklist } from '../../src/features/notices/noticeRows.js';
import { purposeLookup, resolvePurpose } from '../../src/lib/purposeKey.js';

// Counts every read of `field` on `record`, so the test sees how often the
// worklist looks at a key, whatever the code that looks at it.
function countReads(record, field, counter) {
  let value = record[field];
  Object.defineProperty(record, field, {
    enumerable: true,
    configurable: true,
    get() {
      counter.reads += 1;
      return value;
    },
    set(next) { value = next; }
  });
  return record;
}

// Purpose i: key "p<i>_activity" (lower_snake_case, as Purpose.key is saved).
// Its CamelCase spelling, as the analysis graph and older notices write it.
const snakeKey = (i) => `p${i}_activity`;
const camelKey = (i) => `P${i}Activity`;

function purposeRecord(i) {
  return { id: `purpose-${i}`, key: snakeKey(i), title: `Purpose ${i}`, pii_types: ['Name', 'Email'], retention_text: '1 year' };
}

function noticeFor(i) {
  return {
    id: `notice-${i}`, code: `NTC-${i}`,
    // Every other notice uses the old CamelCase spelling of its purpose key.
    purpose_key: i % 2 === 0 ? snakeKey(i) : camelKey(i),
    title: `Notice ${i}`, status: 'published', version: 1,
    versions: [{ version: 1, published_at: '2026-10-01T00:00:00Z' }],
    body_by_language: { en: 'We collect your Name and Email.' }, translation_languages: ['en']
  };
}

const PURPOSE_COUNT = 200;
// Purposes 0–99 have a notice; 150–199 are gaps the analysis graph reports;
// 100–149 are gaps only the database knows about.
function worklistInput() {
  const noticeKeyReads = { reads: 0 };
  const purposeKeyReads = { reads: 0 };
  const purposes = [];
  for (let i = 0; i < PURPOSE_COUNT; i += 1) purposes.push(countReads(purposeRecord(i), 'key', purposeKeyReads));
  const notices = [];
  for (let i = 0; i < 100; i += 1) notices.push(countReads(noticeFor(i), 'purpose_key', noticeKeyReads));
  const needsDesign = [];
  for (let i = 150; i < PURPOSE_COUNT; i += 1) needsDesign.push({ key: camelKey(i), consent_key: snakeKey(i), pii: ['Name'] });
  // A graph gap that a notice here already covers (through its consent key).
  needsDesign.push({ key: 'AlreadyCovered', consent_key: snakeKey(4), pii: ['Name'] });
  const graph = { needs_design: needsDesign, needs_rework: [] };
  return { graph, notices, purposes, noticeKeyReads, purposeKeyReads };
}

describe('Notice design worklist — matching purposes to notices', () => {
  it('T-PERF-21 looks at each key a few times, not once per purpose × notice pair, and lists the same rows', () => {
    const { graph, notices, purposes, noticeKeyReads, purposeKeyReads } = worklistInput();

    const { gaps, published, rows, counts } = buildWorklist({ graph, notices, purposes, appName: 'Shop' });

    // A handful of reads per record; the old matching read them tens of thousands of times.
    expect(noticeKeyReads.reads).toBeLessThanOrEqual(10 * notices.length);
    expect(purposeKeyReads.reads).toBeLessThanOrEqual(10 * purposes.length);

    // Every notice is listed, and each found its purpose whatever the spelling.
    expect(published).toHaveLength(100);
    for (const row of published) expect(row.purposeId).not.toBeNull();
    expect(published.find((row) => row.code === 'NTC-7').pii).toEqual(['Name', 'Email']);

    // The graph's 50 gaps (not the one a notice covers), then the database's own 50.
    const graphGaps = gaps.filter((row) => row.source === 'graph');
    const databaseGaps = gaps.filter((row) => row.source === 'db');
    expect(graphGaps.map((row) => row.key)).toEqual(Array.from({ length: 50 }, (_, n) => camelKey(150 + n)));
    expect(databaseGaps.map((row) => row.key)).toEqual(Array.from({ length: 50 }, (_, n) => snakeKey(100 + n)));
    expect(rows).toHaveLength(200);
    expect(counts.all).toBe(200);
  });

  it('T-PERF-21b purposeLookup answers exactly as resolvePurpose does', () => {
    const purposes = [
      purposeRecord(1),
      { id: 'dup', key: snakeKey(1), title: 'A second record with the same key' },
      { id: 'camel', key: 'CustomerAccountRegistration', title: 'Saved in CamelCase' },
      purposeRecord(2)
    ];
    const lookUp = purposeLookup(purposes);
    const keys = [snakeKey(1), camelKey(1), snakeKey(2), 'customer_account_registration', 'CustomerAccountRegistration', 'unknown_key', '', undefined];
    for (const key of keys) expect(lookUp(key)).toEqual(resolvePurpose(key, purposes));
  });
});
