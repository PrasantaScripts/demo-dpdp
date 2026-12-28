// The analysis line in the top bar (and the foot of the sidebar), from
// GET /ui/shell → graph. Only what the analysis run really reports: until
// a run exists it says so, and node/edge counts show only when the run has
// them (2026-11-12: no more made-up "132 nodes / 357 edges").
export function graphLine(graph) {
  if (!graph || !graph.run_id) return 'No analysis run yet';
  const scanned = graph.scanned_on ? ` · scanned ${graph.scanned_on}` : '';
  if (graph.graph_nodes != null && graph.graph_edges != null) {
    return `graph · ${graph.graph_nodes} nodes / ${graph.graph_edges} edges${scanned}`;
  }
  return `analysis${scanned}`;
}
