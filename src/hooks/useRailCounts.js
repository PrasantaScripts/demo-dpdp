import { useEffect, useState } from 'react';
import { getShell } from '../api/ui.api.js';
import { SHELL } from '../fixtures/shell.js';

// Rail nav counts, served by GET /ui/shell (shared request with the graph
// chip). Static fixture until the server answers; refreshed every 30s
// (spec: polling, no websockets).
export function useRailCounts() {
  const [counts, setCounts] = useState(SHELL.counts);

  useEffect(() => {
    let cancelled = false;
    async function pull(fresh) {
      try {
        const shell = await getShell({ fresh });
        if (!cancelled && shell?.counts) setCounts(shell.counts);
      } catch { /* keep the fixture / previous values */ }
    }
    pull(false);
    const id = setInterval(() => pull(true), 30_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  return counts;
}
