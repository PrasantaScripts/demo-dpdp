// Getting-started progress (docs/SCREEN_SPECS.md §14, TC-HELP-05 at unit level).
import { describe, it, expect } from 'vitest';
import { detectSignals, manualTicksKey, sanitiseTicks, stepStates } from '../../src/features/help/gettingStartedProgress.js';
import { GETTING_STARTED_STEPS } from '../../src/content/help/gettingStarted.js';

function stateOf(steps, id) {
  return steps.find((step) => step.id === id);
}

describe('TC-HELP-05 getting-started progress', () => {
  it('TC-HELP-05 RoPA is unknown until /ui/ropa is loaded, then done only with records', () => {
    expect(detectSignals({ graph: null, ropa: undefined }).ropaRecords).toBeNull();
    expect(detectSignals({ graph: null, ropa: null }).ropaRecords).toBe(false);
    expect(detectSignals({ graph: null, ropa: { records: [] } }).ropaRecords).toBe(false);
    expect(detectSignals({ graph: null, ropa: { records: [{ id: 'ROPA-1' }] } }).ropaRecords).toBe(true);
  });

  it('TC-HELP-05 the analysis run and the graph come from the shell graph meta', () => {
    expect(detectSignals({ graph: null }).analysisRun).toBeNull();
    expect(detectSignals({ graph: { run_id: null, graph_nodes: null } })).toMatchObject({ analysisRun: false, lineageGraph: false });
    expect(detectSignals({ graph: { run_id: 'run-1', graph_nodes: 0 } })).toMatchObject({ analysisRun: true, lineageGraph: false });
    expect(detectSignals({ graph: { run_id: 'run-1', graph_nodes: 132 } })).toMatchObject({ analysisRun: true, lineageGraph: true });
  });

  it('TC-HELP-05 a step is done from its data or a manual tick, and says which', () => {
    const signals = { analysisRun: true, lineageGraph: null, ropaRecords: false };
    const steps = stepStates(GETTING_STARTED_STEPS, signals, ['fix-violations', 'review-ropa']);
    expect(stateOf(steps, 'connect-sources')).toMatchObject({ done: true, source: 'data' });
    expect(stateOf(steps, 'build-lineage-graph')).toMatchObject({ done: false, source: null, detected: null });
    // Data that says "not yet" does not undo a person's own tick.
    expect(stateOf(steps, 'review-ropa')).toMatchObject({ done: true, source: 'manual', detected: false });
    expect(stateOf(steps, 'fix-violations')).toMatchObject({ done: true, source: 'manual' });
    expect(stateOf(steps, 'run-requests-and-consent')).toMatchObject({ done: false });
  });

  it('keeps ticks per person and drops unknown or repeated ids', () => {
    expect(manualTicksKey('u1')).toBe('dpdp.help.gettingStarted.u1');
    expect(manualTicksKey(undefined)).toBe('dpdp.help.gettingStarted.anonymous');
    expect(sanitiseTicks(['fix-violations', 'nope', 'fix-violations', 3], GETTING_STARTED_STEPS)).toEqual(['fix-violations']);
    expect(sanitiseTicks('corrupt', GETTING_STARTED_STEPS)).toEqual([]);
  });
});
