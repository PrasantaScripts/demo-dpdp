import { useEffect, useState } from 'react';
import { getShell } from '../api/ui.api.js';
import { SHELL } from '../fixtures/shell.js';

// Topbar graph chip, served by GET /ui/shell (shared request with the rail
// counts). null until the server answers; lib/graphLine.js words it.
export function useGraphMeta() {
  const [meta, setMeta] = useState(SHELL.graph);
  useEffect(() => {
    let cancelled = false;
    getShell()
      .then((shell) => {
        if (!cancelled && shell?.graph) setMeta(shell.graph);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  return meta;
}
