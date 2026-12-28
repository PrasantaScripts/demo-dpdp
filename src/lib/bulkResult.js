// The answer of a bulk endpoint (docs/api-additions.md §1), in words:
//   { results: [{ id, ok, record? | error: { code, message } }], succeeded, failed }
// Each item succeeds or fails on its own, so the toast says how many changed
// and lists the ones that did not, by the id people see ("DSAR-0003").

/** "12 updated · 2 not changed" (only the parts that are not zero; "Nothing changed" when both are). */
export function bulkSummaryLine(succeeded, failed) {
  const parts = [];
  if (succeeded > 0) parts.push(`${succeeded.toLocaleString('en-IN')} updated`);
  if (failed > 0) parts.push(`${failed.toLocaleString('en-IN')} not changed`);
  return parts.length > 0 ? parts.join(' · ') : 'Nothing changed';
}

/**
 * Merges the answers of several bulk requests (Root cause sends one per
 * application) into one, keeping their order.
 */
export function mergeBulkResults(answers) {
  const merged = { results: [], succeeded: 0, failed: 0 };
  for (const answer of answers) {
    for (const result of answer.results || []) merged.results.push(result);
    merged.succeeded += answer.succeeded || 0;
    merged.failed += answer.failed || 0;
  }
  return merged;
}

/**
 * @param {{ results: Object[], succeeded: number, failed: number }} answer
 * @param {{
 *   records: Object[],                       the rows that were sent
 *   idOf: (record: Object) => string,        the id the request carried for a row
 *   labelOf: (record: Object) => string,     the id people see for a row
 *   describeFailure?: (record: Object|null, error: { code: string, message: string }) => string|null
 * }} options
 * @returns {{ line: string, failures: { id: string, label: string, message: string }[] }}
 */
export function summariseBulkResult(answer, { records, idOf, labelOf, describeFailure }) {
  const recordById = new Map();
  for (const record of records) recordById.set(String(idOf(record)), record);

  const failures = [];
  for (const result of answer.results || []) {
    if (result.ok) continue;
    const record = recordById.get(String(result.id)) || null;
    const error = result.error || { code: 'INTERNAL', message: 'Not changed' };
    const message = (describeFailure && describeFailure(record, error)) || error.message || 'Not changed';
    failures.push({ id: String(result.id), label: record ? labelOf(record) : String(result.id), message });
  }
  return { line: bulkSummaryLine(answer.succeeded || 0, answer.failed || 0), failures };
}
