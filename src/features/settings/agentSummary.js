// What one agent produced in a run, as a short line. The server stores each
// agent's summary rollup (server/src/services/analysis/summaries.js) in
// run.counts[agent]: an object such as { activities: 143, cross_border: 32 }.
// Older runs stored a plain record count, so a number is still read.

// The leading figure and its words, per agent domain.
const HEADLINES = {
  compliance_report: [['open_violations', 'open violations'], ['incidents', 'incidents'], ['compliance_score', '% compliance score']],
  ropa: [['activities', 'activities'], ['cross_border', 'with recipients']],
  third_party: [['processors', 'processors'], ['without_contract', 'without a contract'], ['violations', 'vendor violations']],
  dpia: [['assessed', 'assessed'], ['total', 'in scope'], ['high_residual', 'at high residual risk']],
  pii_discovery: [['pii_types', 'PII types'], ['orphans', 'orphans']],
  security_safeguards: [['checks', 'checks']]
};

function humanise(key) {
  return key.replace(/_/g, ' ');
}

function figure(key, value, words) {
  if (key === 'compliance_score') return `${value}${words}`;
  return `${value} ${words}`;
}

/**
 * Whether the agent produced anything in this run.
 * @param {number|object|null|undefined} summary  run.counts[agent]
 */
export function hasOutput(summary) {
  if (summary === null || summary === undefined) return false;
  if (typeof summary === 'number') return summary > 0;
  return typeof summary === 'object' && Object.keys(summary).length > 0;
}

/**
 * One line describing an agent's output, e.g. "143 activities · 32 with recipients".
 * Only numbers are shown; nested objects and text are left out.
 * @param {string} agent  the agent domain, e.g. 'ropa'
 * @param {number|object|null|undefined} summary  run.counts[agent]
 * @returns {string} '' when there is nothing to show
 */
export function describeAgentOutput(agent, summary) {
  if (typeof summary === 'number') return `${summary} records`;
  if (!summary || typeof summary !== 'object') return '';

  const parts = [];
  const known = HEADLINES[agent];
  if (known) {
    for (const [key, words] of known) {
      if (typeof summary[key] === 'number') parts.push(figure(key, summary[key], words));
    }
  } else {
    for (const [key, value] of Object.entries(summary)) {
      if (typeof value === 'number') parts.push(`${value} ${humanise(key)}`);
    }
  }
  return parts.join(' · ');
}
