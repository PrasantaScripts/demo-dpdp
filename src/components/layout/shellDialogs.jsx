import React, { Suspense, createContext, lazy, useContext, useEffect, useMemo, useState } from 'react';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut.js';

// The dialogs any part of the shell can open: page help, keyboard shortcuts,
// About and the command palette. One instance of each, owned here.
//
// Each lives in its own chunk (review finding R-29): the command palette
// (cmdk, the record search) and the "About this page" copy were most of what
// had grown the entry chunk. A dialog's chunk is fetched once the browser is
// idle a few seconds after sign-in, or at once when the dialog is first opened; after that
// the dialog stays mounted, so it closes with its normal exit animation.
const ShellDialogsContext = createContext(null);

const loadHelpSheet = () => import('@/components/flows/HelpSheet.jsx');
const loadShortcutsDialog = () => import('@/components/flows/ShortcutsDialog.jsx');
const loadAboutDialog = () => import('@/components/flows/AboutDialog.jsx');
const loadGlobalSearch = () => import('@/components/search/GlobalSearch.jsx');

const HelpSheet = lazy(() => loadHelpSheet().then((module) => ({ default: module.HelpSheet })));
const ShortcutsDialog = lazy(() => loadShortcutsDialog().then((module) => ({ default: module.ShortcutsDialog })));
const AboutDialog = lazy(() => loadAboutDialog().then((module) => ({ default: module.AboutDialog })));
const GlobalSearch = lazy(() => loadGlobalSearch().then((module) => ({ default: module.GlobalSearch })));

// Long enough that the screen's own first requests and rendering are done:
// parsing the dialog chunks earlier competed with them on a busy machine.
const PREFETCH_DELAY_MS = 4000;

/** Fetches every dialog chunk a few seconds after sign-in, when the browser is idle. */
function usePrefetchDialogs() {
  useEffect(() => {
    let idleHandle = null;
    function prefetch() {
      loadGlobalSearch();
      loadHelpSheet();
      loadShortcutsDialog();
      loadAboutDialog();
    }
    const delayHandle = window.setTimeout(() => {
      // Safari has no requestIdleCallback; there the delay alone does the job.
      if (typeof window.requestIdleCallback === 'function') idleHandle = window.requestIdleCallback(prefetch);
      else prefetch();
    }, PREFETCH_DELAY_MS);
    return () => {
      window.clearTimeout(delayHandle);
      if (idleHandle !== null) window.cancelIdleCallback(idleHandle);
    };
  }, []);
}

export function ShellDialogsProvider({ children }) {
  const [openDialog, setOpenDialog] = useState(null); // 'help' | 'shortcuts' | 'about' | 'search' | null
  // The dialogs opened at least once: they stay mounted from then on.
  const [mounted, setMounted] = useState(() => new Set());
  usePrefetchDialogs();

  useEffect(() => {
    if (!openDialog || mounted.has(openDialog)) return;
    setMounted((current) => new Set(current).add(openDialog));
  }, [openDialog, mounted]);

  const actions = useMemo(() => ({
    openPageHelp: () => setOpenDialog('help'),
    openShortcuts: () => setOpenDialog('shortcuts'),
    openAbout: () => setOpenDialog('about'),
    openSearch: () => setOpenDialog('search')
  }), []);

  useKeyboardShortcut('mod+k', (event) => {
    event.preventDefault();
    setOpenDialog((current) => (current === 'search' ? null : 'search'));
  });
  useKeyboardShortcut('?', (event) => {
    event.preventDefault();
    setOpenDialog('shortcuts');
  });

  function closeWhen(name) {
    return (isOpen) => { if (!isOpen && openDialog === name) setOpenDialog(null); };
  }

  // Mounted when open now or opened before.
  function isMounted(name) {
    return openDialog === name || mounted.has(name);
  }

  return (
    <ShellDialogsContext.Provider value={actions}>
      {children}
      {/* One boundary each, so a dialog loading never hides another. */}
      <Suspense fallback={null}>
        {isMounted('help') && <HelpSheet open={openDialog === 'help'} onOpenChange={closeWhen('help')} />}
      </Suspense>
      <Suspense fallback={null}>
        {isMounted('shortcuts') && <ShortcutsDialog open={openDialog === 'shortcuts'} onOpenChange={closeWhen('shortcuts')} />}
      </Suspense>
      <Suspense fallback={null}>
        {isMounted('about') && <AboutDialog open={openDialog === 'about'} onOpenChange={closeWhen('about')} />}
      </Suspense>
      <Suspense fallback={null}>
        {isMounted('search') && <GlobalSearch open={openDialog === 'search'} onOpenChange={closeWhen('search')} />}
      </Suspense>
    </ShellDialogsContext.Provider>
  );
}

/** { openPageHelp, openShortcuts, openAbout, openSearch } */
export function useShellDialogs() {
  const context = useContext(ShellDialogsContext);
  if (!context) throw new Error('useShellDialogs must be used inside <ShellDialogsProvider>');
  return context;
}
