// STATIC FIXTURE — shell fallbacks while the app runs without dynamic data.
// Rail counts and the topbar graph chip fall back to these when the API is
// unreachable; live values take over automatically once the server responds.

// Nothing until the server answers: no sample numbers (2026-11-12).
export const SHELL = {
  counts: { dsar: 0, screens: 0, notices: 0, vendors: 0, rca: 0 },
  graph: null
};
