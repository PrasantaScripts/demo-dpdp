// Loading skeletons on the design-system pieces: the Skeleton primitive, the
// shared LoadingRows, a page's own skeleton (ConsentSkeleton) and the /ui
// screens' data boundary (UiScreen). They replaced the hand-made
// components/ui/States.jsx and UiPage.jsx, deleted with components/ui (owner
// decision Q8 / review R-28, 2026-11-28); the IDs of their tests moved here.
//
// T-SKEL-03 .. T-SKEL-05 (the pages themselves: T-SKEL-01, T-SKEL-02).
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

let uiState = { data: undefined, loading: true, error: '', retry: () => {} };
vi.mock('../../../src/hooks/useUiData.js', () => ({ useUiData: () => uiState }));
vi.mock('../../../src/hooks/usePageMeta.js', () => ({ usePageMeta: () => {} }));

const { Skeleton } = await import('../../../src/components/primitives/skeleton.jsx');
const { LoadingRows } = await import('../../../src/components/display/EmptyState.jsx');
const { ConsentSkeleton } = await import('../../../src/features/consent/ConsentSkeleton.jsx');
const { UiScreen } = await import('../../../src/features/rca/UiScreen.jsx');

afterEach(() => {
  cleanup();
  uiState = { data: undefined, loading: true, error: '', retry: () => {} };
});

describe('Loading skeletons', () => {
  it('T-SKEL-03 a skeleton block pulses and is hidden from screen readers', () => {
    const { container } = render(<Skeleton className="h-4 w-24" />);
    const block = container.firstElementChild;
    expect(block.className).toContain('animate-pulse');
    expect(block.className).toContain('h-4 w-24');

    // In the loading rows the grey blocks sit in rows hidden from screen readers.
    const rows = render(<LoadingRows rows={2} columns={3} />).container;
    const hiddenRows = rows.querySelectorAll('[aria-hidden="true"]');
    expect(hiddenRows).toHaveLength(2);
    expect(hiddenRows[0].querySelectorAll('.animate-pulse')).toHaveLength(3);
  });

  it('T-SKEL-04 the loading area says what is loading, for screen readers only', () => {
    const { getByTestId } = render(<MemoryRouter><ConsentSkeleton /></MemoryRouter>);
    const region = getByTestId('consent-skeleton');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.getAttribute('aria-busy')).toBe('true');
    expect(region.querySelector('.sr-only').textContent).toBe('Loading consent screens…');
  });

  it('T-SKEL-05 a page can show its own skeleton while its data loads; the /ui screens keep "Loading…" and the loading rows', () => {
    // Consent manager: its own skeleton (T-SKEL-02 checks it on the page).
    const own = render(<MemoryRouter><ConsentSkeleton /></MemoryRouter>);
    expect(own.getByTestId('consent-skeleton')).toBeTruthy();
    cleanup();

    // Root cause, DSAR, vendors, RoPA, clauses: the shared loading state.
    const children = vi.fn(() => null);
    const { container } = render(<UiScreen page="rca">{children}</UiScreen>);
    expect(container.textContent).toContain('Loading…');
    expect(container.querySelector('[data-loading-rows]').getAttribute('role')).toBe('status');
    expect(children).not.toHaveBeenCalled();
  });
});
