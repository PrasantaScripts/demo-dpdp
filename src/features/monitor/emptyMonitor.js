// What the Monitor page shows for an application with no analysis run yet.
//
// Same shape as GET /api/v1/ui/monitor (see web/src/fixtures/monitor.js), with
// every number at zero and every list empty, so the page keeps its full layout
// instead of collapsing to a single "No analysis run yet" message.
import { NO_RUN } from './metrics.js';

export const EMPTY_MONITOR = {
  kpis: [
    { key: 'score', label: 'Compliance score', value: '0', unit: '%', sub: NO_RUN },
    { key: 'violations', label: 'Open violations', value: '0', sub: NO_RUN },
    { key: 'dpia', label: 'DPIA coverage', value: '0', unit: '/0', sub: NO_RUN }
  ],
  violations: [],
  dpia: [],
  notices: { published: 0, without_notice: 0, checks: 0, gaps: '' },
  // No template until a run has looked at the application.
  breach_templates: {},
  dsar_perf: null,
  vendors: { active: 0, in_progress: 0, expiring: 0, missing: 0, line: '' },
  graph_validation: {
    total: 0, pass: 0, review: 0, fail: 0,
    legend: [{ label: '0 pass' }, { label: '0 review' }, { label: '0 fail' }]
  }
};
