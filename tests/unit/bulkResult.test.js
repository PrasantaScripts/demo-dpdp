// TC-BULK-01: a bulk answer in words (lib/bulkResult.js, docs/api-additions.md §1).
import { describe, it, expect } from 'vitest';
import { bulkSummaryLine, mergeBulkResults, summariseBulkResult } from '../../src/lib/bulkResult.js';

const rows = [
  { recordId: 'r1', code: 'DSAR-0001', status: 'new' },
  { recordId: 'r3', code: 'DSAR-0003', status: 'responded' }
];

describe('bulk results', () => {
  it('TC-BULK-01 the summary says how many changed and how many did not, and lists each failure by the id people see', () => {
    expect(bulkSummaryLine(12, 2)).toBe('12 updated · 2 not changed');
    expect(bulkSummaryLine(3, 0)).toBe('3 updated');
    expect(bulkSummaryLine(0, 1)).toBe('1 not changed');
    expect(bulkSummaryLine(0, 0)).toBe('Nothing changed');
    expect(bulkSummaryLine(1200, 0)).toBe('1,200 updated');

    const answer = {
      results: [
        { id: 'r1', ok: true, record: {} },
        { id: 'r3', ok: false, error: { code: 'STATE_TRANSITION_INVALID', message: 'Illegal transition responded → in_progress' } },
        { id: 'r9', ok: false, error: { code: 'NOT_FOUND', message: 'Not found' } }
      ],
      succeeded: 1,
      failed: 2
    };
    const summary = summariseBulkResult(answer, {
      records: rows,
      idOf: (row) => row.recordId,
      labelOf: (row) => row.code,
      describeFailure: (row, error) => (error.code === 'STATE_TRANSITION_INVALID' ? `can't move from ${row.status} to in progress` : null)
    });
    expect(summary.line).toBe('1 updated · 2 not changed');
    expect(summary.failures).toEqual([
      { id: 'r3', label: 'DSAR-0003', message: "can't move from responded to in progress" },
      // An id the screen did not send keeps the id, and the server's message.
      { id: 'r9', label: 'r9', message: 'Not found' }
    ]);
  });

  it('TC-BULK-01 the answers of several requests merge in order', () => {
    const merged = mergeBulkResults([
      { results: [{ id: 'a', ok: true }], succeeded: 1, failed: 0 },
      { results: [{ id: 'b', ok: false, error: { code: 'NOT_FOUND', message: 'x' } }, { id: 'c', ok: true }], succeeded: 1, failed: 1 }
    ]);
    expect(merged.results.map((result) => result.id)).toEqual(['a', 'b', 'c']);
    expect(merged.succeeded).toBe(2);
    expect(merged.failed).toBe(1);
  });
});
