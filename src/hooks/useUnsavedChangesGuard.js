import { useCallback, useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

const DEFAULT_MESSAGE = 'You have unsaved changes. Leave without saving?';

/**
 * Warns before unsaved changes are lost (docs/DESIGN.md §8, SettingsLayout).
 *
 * - While `isDirty`, closing or reloading the tab shows the browser's own
 *   "Leave site?" prompt (browsers ignore custom text there).
 * - While `isDirty`, in-app navigation to another path is held by React
 *   Router's `useBlocker` until the user decides. Changes to only the query
 *   string or hash (table filters, tabs) are not blocked.
 *
 *   const guard = useUnsavedChangesGuard(isDirty);
 *   …
 *   <UnsavedChangesDialog blocker={guard.blocker} />
 *
 * Needs a data router (createBrowserRouter / createMemoryRouter), and React
 * Router supports one active blocker at a time, so use one guard per screen.
 * After a successful save, clear `isDirty` before navigating away, or the
 * navigation is blocked by the still-dirty form.
 *
 * @param {boolean} isDirty
 * @param {{ message?: string }} [options]
 * @returns {{ blocker: import('react-router-dom').Blocker, confirmLeave: () => void, cancelLeave: () => void }}
 */
export function useUnsavedChangesGuard(isDirty, { message = DEFAULT_MESSAGE } = {}) {
  useEffect(() => {
    if (!isDirty) return undefined;
    function warnBeforeUnload(event) {
      event.preventDefault();
      // Older browsers show the prompt only when returnValue is set.
      event.returnValue = message;
      return message;
    }
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [isDirty, message]);

  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) => isDirty && currentLocation.pathname !== nextLocation.pathname,
    [isDirty]
  );
  const blocker = useBlocker(shouldBlock);

  // If the form stops being dirty while a navigation is held (e.g. a save
  // finished in the background), close the prompt and stay, as React
  // Router's own example does.
  useEffect(() => {
    if (blocker.state === 'blocked' && !isDirty) blocker.reset();
  }, [blocker, isDirty]);

  const confirmLeave = useCallback(() => {
    if (blocker.state === 'blocked') blocker.proceed();
  }, [blocker]);

  const cancelLeave = useCallback(() => {
    if (blocker.state === 'blocked') blocker.reset();
  }, [blocker]);

  return { blocker, confirmLeave, cancelLeave };
}
