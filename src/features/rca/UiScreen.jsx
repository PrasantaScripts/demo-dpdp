import React from 'react';
import { EmptyState, LoadingRows } from '@/components/display/EmptyState.jsx';
import { useUiData } from '@/hooks/useUiData.js';
import { loadFailedTitle } from '@/lib/errorCopy.js';

// The screen each /ui/<page> belongs to, for its load error (R-12).
const SCREEN_NAMES = {
  clauses: 'Clause ↔ Control',
  dsar: 'DSAR desk',
  rca: 'Root cause',
  ropa: 'RoPA register',
  vendors: 'Vendor desk'
};

// The data boundary of the rebuilt /ui/<page> screens (Root cause, DSAR desk,
// Vendor desk, RoPA register, Clause ↔ Control): loading → error with Retry →
// no analysis run → the screen. Same request and states as the old UiPage,
// drawn with the new EmptyState. Pages call usePageMeta inside `children`,
// so the header title appears only once the data has arrived (as before).

function StateFrame({ children }) {
  return <div className="flex h-full min-h-0 flex-col px-6 py-5">{children}</div>;
}

/**
 * `children` also gets `{ refresh }`: it asks for the page again without the
 * loading state (the screen stays on view), for screens that write and then
 * show the result (the DSAR and vendor desks, Root cause triage).
 * @param {{ page: string, children: (data: object, page: { refresh: () => Promise<void> }) => React.ReactNode }} props
 */
export function UiScreen({ page, children }) {
  const { data, loading, error, retry } = useUiData(page);

  if (loading) {
    return (
      <StateFrame>
        <p className="mb-3 text-sm text-muted-foreground">Loading…</p>
        <LoadingRows rows={8} columns={6} />
      </StateFrame>
    );
  }

  if (error) {
    return (
      <StateFrame>
        <EmptyState
          variant="error"
          title={loadFailedTitle(SCREEN_NAMES[page] || 'this page')}
          description={error}
          action={{ label: 'Retry', onClick: retry }}
        />
      </StateFrame>
    );
  }

  // The server answered, but this application has no analysis run yet.
  if (!data) {
    return (
      <StateFrame>
        <EmptyState
          variant="no-run"
          title="No analysis run yet"
          description="This page fills in once an analysis run has been pushed for this application."
          action={{ label: 'Open analysis runs', href: '/settings/analysis-runs' }}
        />
      </StateFrame>
    );
  }

  return children(data, { refresh: retry });
}
