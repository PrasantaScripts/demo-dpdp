import { useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { GETTING_STARTED_STEPS } from '@/content/help/gettingStarted.js';
import { useGraphMeta } from '@/hooks/useGraphMeta.js';
import { usePersistentState } from '@/hooks/usePersistentState.js';
import { useRememberedUiData } from '@/hooks/useUiData.js';
import { detectSignals, manualTicksKey, sanitiseTicks, stepStates } from './gettingStartedProgress.js';

/**
 * The getting-started checklist's state. It adds no request: the graph meta
 * comes from the /ui/shell answer the sidebar already shares, and RoPA counts
 * only when /ui/ropa is already loaded in this session.
 */
export function useGettingStarted() {
  const userId = useSelector((state) => state.auth?.user?.id);
  const graph = useGraphMeta();
  const ropa = useRememberedUiData('ropa');
  const [storedTicks, setStoredTicks] = usePersistentState(manualTicksKey(userId), []);

  const ticks = useMemo(() => sanitiseTicks(storedTicks, GETTING_STARTED_STEPS), [storedTicks]);
  const steps = useMemo(
    () => stepStates(GETTING_STARTED_STEPS, detectSignals({ graph, ropa }), ticks),
    [graph, ropa, ticks]
  );

  const setTicked = useCallback((stepId, ticked) => {
    setStoredTicks((current) => {
      const clean = sanitiseTicks(current, GETTING_STARTED_STEPS).filter((id) => id !== stepId);
      return ticked ? [...clean, stepId] : clean;
    });
  }, [setStoredTicks]);

  let doneCount = 0;
  for (const step of steps) if (step.done) doneCount += 1;

  return { steps, doneCount, total: steps.length, setTicked };
}
