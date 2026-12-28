import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ListDetailLayout } from '@/components/layout/ListDetailLayout.jsx';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';

const originalMatchMedia = window.matchMedia;

/** Pretends the window is at least 1280px wide (or not). */
function setWideScreen(isWide) {
  window.matchMedia = (query) => ({
    matches: query === '(min-width: 1280px)' ? isWide : false,
    media: query,
    addEventListener() {},
    removeEventListener() {}
  });
}

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
  window.localStorage.clear();
});

const list = <div>Request list</div>;
const detail = <div>Request detail</div>;

describe('ListDetailLayout', () => {
  it('at 1280px and wider shows list and detail side by side with a resize handle', () => {
    setWideScreen(true);
    const { container } = render(
      <ListDetailLayout storageKey="dsar" list={list} detail={detail} detailOpen={false} onDetailOpenChange={() => {}} />
    );
    expect(container.querySelector('[data-layout="split"]')).toBeTruthy();
    expect(within(container.querySelector('[data-pane="list"]')).getByText('Request list')).toBeTruthy();
    // The detail pane is rendered even when nothing is selected (callers pass an empty state).
    expect(within(container.querySelector('[data-pane="detail"]')).getByText('Request detail')).toBeTruthy();
    expect(screen.getByRole('separator')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  // Remembering the split is covered in ListDetailLayout.storage.test.jsx.
  it('starts from the default split', () => {
    setWideScreen(true);
    const { container } = render(
      <ListDetailLayout storageKey="dsar" list={list} detail={detail} defaultDetailSize={40} />
    );
    expect(container.querySelector('[data-pane="detail"]').getAttribute('data-panel-size')).toBe('40.0');
  });

  it('below 1280px shows the list full width and the detail only in a sheet when open', () => {
    setWideScreen(false);
    const { container, rerender } = render(
      <ListDetailLayout storageKey="dsar" list={list} detail={detail} detailOpen={false} onDetailOpenChange={() => {}} />
    );
    expect(container.querySelector('[data-layout="sheet"]')).toBeTruthy();
    expect(screen.getByText('Request list')).toBeTruthy();
    expect(screen.queryByText('Request detail')).toBeNull();
    expect(screen.queryByRole('separator')).toBeNull();

    rerender(
      <ListDetailLayout
        storageKey="dsar"
        list={list}
        detail={detail}
        detailOpen
        onDetailOpenChange={() => {}}
        detailTitle="DSAR-2026-126"
      />
    );
    const sheet = screen.getByRole('dialog', { name: 'DSAR-2026-126' });
    expect(within(sheet).getByText('Request detail')).toBeTruthy();
  });

  it('closing the sheet asks the caller to close the detail', async () => {
    setWideScreen(false);
    const onDetailOpenChange = vi.fn();
    render(<ListDetailLayout list={list} detail={detail} detailOpen onDetailOpenChange={onDetailOpenChange} />);
    const sheet = screen.getByRole('dialog', { name: 'Details' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
    expect(onDetailOpenChange).toHaveBeenCalledWith(false);
  });

  it('a DetailPanel in the sheet drops its own close button (the sheet has one)', () => {
    setWideScreen(false);
    render(
      <ListDetailLayout
        list={list}
        detail={<DetailPanel title="Access request" onClose={() => {}}>Body</DetailPanel>}
        detailOpen
        onDetailOpenChange={() => {}}
      />
    );
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).queryByRole('button', { name: 'Close details' })).toBeNull();
    expect(within(sheet).getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('a DetailPanel in the wide pane keeps its close button', () => {
    setWideScreen(true);
    render(
      <ListDetailLayout list={list} detail={<DetailPanel title="Access request" onClose={() => {}}>Body</DetailPanel>} />
    );
    expect(screen.getByRole('button', { name: 'Close details' })).toBeTruthy();
  });
});
