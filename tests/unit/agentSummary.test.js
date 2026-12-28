// Settings → Analysis runs reads each agent's summary rollup (run.counts[agent]),
// an object since the agent-wiring ingest; it used to render it as a number and
// crashed the page (React error #31) on a real run.
import { describe, it, expect } from 'vitest';
import { describeAgentOutput, hasOutput } from '@/features/settings/agentSummary.js';

describe('agent output summaries', () => {
  it('describes each domain summary the server writes', () => {
    expect(describeAgentOutput('compliance_report', { compliance_score: 10, open_violations: 611, high: 202, incidents: 611 }))
      .toBe('611 open violations · 611 incidents · 10% compliance score');
    expect(describeAgentOutput('ropa', { activities: 143, cross_border: 32 })).toBe('143 activities · 32 with recipients');
    expect(describeAgentOutput('third_party', { processors: 74, without_contract: 52, violations: 0, by_risk: { low: 74 }, overall_risk_level: 'Low' }))
      .toBe('74 processors · 52 without a contract · 0 vendor violations');
    expect(describeAgentOutput('dpia', { assessed: 0, total: 124, high_residual: 0 })).toBe('0 assessed · 124 in scope · 0 at high residual risk');
  });

  it('lists the numbers of an unknown domain and leaves out text and nested objects', () => {
    expect(describeAgentOutput('new_domain', { rows: 3, label: 'x', nested: { a: 1 } })).toBe('3 rows');
  });

  it('still reads an older plain record count', () => {
    expect(describeAgentOutput('ropa', 12)).toBe('12 records');
    expect(hasOutput(12)).toBe(true);
    expect(hasOutput(0)).toBe(false);
  });

  it('knows when an agent produced nothing', () => {
    expect(hasOutput(undefined)).toBe(false);
    expect(hasOutput(null)).toBe(false);
    expect(hasOutput({})).toBe(false);
    expect(hasOutput({ activities: 0 })).toBe(true);
    expect(describeAgentOutput('ropa', undefined)).toBe('');
  });
});
