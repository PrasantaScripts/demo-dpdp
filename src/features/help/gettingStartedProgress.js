// Getting-started progress (docs/SCREEN_SPECS.md §14): which steps the data
// the app already holds shows as done, and which the person ticked by hand.
// Pure functions; useGettingStarted.js wires them to the app.

/** Where manual ticks live: one list of step ids per person, in this browser. */
export function manualTicksKey(userId) {
  return `dpdp.help.gettingStarted.${userId || 'anonymous'}`;
}

/** Stored ticks from an older build or a hand edit: keep only known step ids. */
export function sanitiseTicks(stored, steps) {
  if (!Array.isArray(stored)) return [];
  const knownIds = steps.map((step) => step.id);
  const ticks = [];
  for (const stepId of stored) {
    if (knownIds.includes(stepId) && !ticks.includes(stepId)) ticks.push(stepId);
  }
  return ticks;
}

/**
 * What the data shows for each detect signal: true (done), false (not yet) or
 * null (unknown, because the data is not loaded in this session).
 * @param {{ graph?: object|null, ropa?: object|null }} sources
 *   graph: the /ui/shell graph meta (null until the server answers);
 *   ropa: the remembered /ui/ropa payload (undefined when not loaded; null
 *   when the server said there is no analysis run yet).
 */
export function detectSignals({ graph, ropa }) {
  const signals = { analysisRun: null, lineageGraph: null, ropaRecords: null };
  if (graph) {
    signals.analysisRun = Boolean(graph.run_id);
    signals.lineageGraph = Number(graph.graph_nodes) > 0;
  }
  if (ropa === null) signals.ropaRecords = false;
  else if (ropa !== undefined) signals.ropaRecords = Array.isArray(ropa.records) && ropa.records.length > 0;
  return signals;
}

/**
 * Each step with its state. A step is done when its data says so, or when it
 * was ticked by hand; `source` says which.
 * @returns {Array<object & { done: boolean, source: 'data'|'manual'|null, detected: boolean|null }>}
 */
export function stepStates(steps, signals, ticks) {
  const states = [];
  for (const step of steps) {
    const detected = step.detect ? signals[step.detect] ?? null : null;
    let source = null;
    if (detected === true) source = 'data';
    else if (ticks.includes(step.id)) source = 'manual';
    states.push({ ...step, detected, done: source !== null, source });
  }
  return states;
}
