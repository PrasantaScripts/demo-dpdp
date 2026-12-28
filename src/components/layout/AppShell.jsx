import React, { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ErrorBoundary } from './ErrorBoundary.jsx';
import { TooltipProvider } from '@/components/primitives/tooltip.jsx';
import { Toaster } from '@/components/primitives/sonner.jsx';
import { useApplicationsLoader } from '@/hooks/useApplications.js';
import { Sidebar } from './Sidebar.jsx';
import { Header } from './Header.jsx';
import { ShellDialogsProvider } from './shellDialogs.jsx';
import { WelcomeMoment } from '@/components/flows/WelcomeMoment.jsx';
import { getDeploymentConfig } from '@/config/deploymentConfig.js';
import { consumeWelcomePending } from '@/lib/welcomeFlag.js';
import { FirstRunTour } from '@/features/auth/FirstRunTour.jsx';
import { ICON_RAIL_QUERY, PHONE_QUERY, useMediaQuery } from '@/hooks/useMediaQuery.js';
import { Sheet, SheetContent, SheetTitle } from '@/components/primitives/sheet.jsx';
import { cn } from '@/lib/utils.js';

/** Shown while a screen's code chunk loads (usually a few milliseconds). */
function ScreenLoading() {
  return <div className="p-6 text-sm text-muted-foreground" role="status">Loading…</div>;
}

const COLLAPSED_STORAGE_KEY = 'dpdp.rail.collapsed';

function readCollapsed() {
  try { return window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === '1'; } catch { return false; }
}

/**
 * The signed-in frame (docs/ARCHITECTURE.md §5): a fixed 100dvh grid whose
 * document never scrolls. The sidebar and header stay put; the routed screen
 * fills the rest and owns its scrolling. Pages set the header title and
 * description through usePageMeta (outlet context `setMeta`), as before.
 */
export function AppShell() {
  const [meta, setMeta] = useState({ title: 'DPDP Service Desk', crumb: '' });
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const { pathname } = useLocation();
  useApplicationsLoader();

  // Narrow screens (docs/DESIGN.md §6): below 1024px the sidebar is the 52px
  // icon rail; below 768px it leaves the grid and opens as a left sheet from
  // the header's menu button. Below 1024px the rail starts collapsed;
  // expanding it there lasts only until the width changes, and the
  // remembered desktop preference is left alone.
  const isIconRailWidth = useMediaQuery(ICON_RAIL_QUERY);
  const isOffCanvasWidth = useMediaQuery(PHONE_QUERY);
  const [narrowExpanded, setNarrowExpanded] = useState(false);
  const [navSheetOpen, setNavSheetOpen] = useState(false);
  useEffect(() => { setNarrowExpanded(false); }, [isIconRailWidth]);
  useEffect(() => { if (!isOffCanvasWidth) setNavSheetOpen(false); }, [isOffCanvasWidth]);
  // Following a link in the navigation sheet closes it.
  useEffect(() => { setNavSheetOpen(false); }, [pathname]);

  const railCollapsed = isIconRailWidth ? !narrowExpanded : collapsed;
  function toggleRail() {
    if (isIconRailWidth) setNarrowExpanded((value) => !value);
    else setCollapsed((value) => !value);
  }

  // The welcome moment (docs/SCREEN_SPECS.md §13): only after a sign-in
  // through the form, which sets the flag; a refresh restores the session
  // from the cookie and never does. Read once, after the first render, so
  // StrictMode's second effect run finds the flag already consumed.
  const [showWelcome, setShowWelcome] = useState(false);
  const [welcomeFinished, setWelcomeFinished] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const organisationName = useSelector((state) => state.auth.organization?.name) || getDeploymentConfig().organisationName;
  useEffect(() => { if (consumeWelcomePending()) setShowWelcome(true); }, []);

  useEffect(() => {
    try { window.localStorage.setItem(COLLAPSED_STORAGE_KEY, collapsed ? '1' : '0'); } catch { /* not remembered */ }
  }, [collapsed]);

  return (
    <TooltipProvider>
      <ShellDialogsProvider>
        <div
          className={cn(
            'grid h-dvh overflow-hidden bg-background text-foreground',
            isOffCanvasWidth && 'grid-cols-[minmax(0,1fr)]',
            !isOffCanvasWidth && (railCollapsed ? 'grid-cols-[52px_minmax(0,1fr)]' : 'grid-cols-[240px_minmax(0,1fr)]')
          )}
          data-shell={isOffCanvasWidth ? 'off-canvas' : railCollapsed ? 'rail' : 'sidebar'}
        >
          {!isOffCanvasWidth && <Sidebar collapsed={railCollapsed} onToggleCollapsed={toggleRail} />}
          <div className="flex min-h-0 min-w-0 flex-col">
            <Header
              title={meta?.title || 'DPDP Service Desk'}
              description={meta?.crumb || ''}
              compact={isOffCanvasWidth}
              navOpen={navSheetOpen}
              onOpenNav={isOffCanvasWidth ? () => setNavSheetOpen(true) : undefined}
            />
            <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto focus:outline-none" data-scroll-region="screen">
              <ErrorBoundary resetKey={pathname}>
                <Suspense fallback={<ScreenLoading />}>
                  <Outlet context={{ setMeta }} />
                </Suspense>
              </ErrorBoundary>
            </main>
          </div>
        </div>
        {isOffCanvasWidth && (
          <Sheet open={navSheetOpen} onOpenChange={setNavSheetOpen}>
            <SheetContent
              side="left"
              // Clear of a phone's notch and home bar (safe-area insets).
              className="w-[280px] max-w-[85vw] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] sm:max-w-[280px]"
              aria-describedby={undefined}
              data-slot="nav-sheet"
            >
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Sidebar collapsed={false} inSheet />
            </SheetContent>
          </Sheet>
        )}
        {/* Over the outlet, so the screen underneath mounts and loads its data
            while the greeting shows. This effect runs after the outlet's first
            render, so the screen counts as ready: the moment ends at its
            minimum (600ms) and never waits on, or adds, a request. */}
        {showWelcome && (
          <WelcomeMoment
            name={user?.name}
            organisationName={organisationName}
            ready
            onDone={() => { setShowWelcome(false); setWelcomeFinished(true); }}
          />
        )}
        {/* The optional tour is offered once per user, after the welcome. */}
        {welcomeFinished && user?.id && <FirstRunTour userId={user.id} />}
        <Toaster />
      </ShellDialogsProvider>
    </TooltipProvider>
  );
}
