import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';

afterEach(cleanup);

const TABS = [
  { value: 'overview', label: 'Overview', content: <p>Overview content</p> },
  { value: 'evidence', label: 'Evidence', count: 3, content: <p>Evidence content</p> }
];

const LONG_TITLE = 'Access request from सुनीता शर्मा';

describe('DetailPanel', () => {
  it('shows eyebrow, title, meta and actions in the header', () => {
    render(
      <DetailPanel
        eyebrow="DSAR-2026-126 · S.11(1)"
        title={LONG_TITLE}
        meta={<span>In progress</span>}
        actions={<button type="button">Respond</button>}
      >
        Body
      </DetailPanel>
    );
    expect(screen.getByText('DSAR-2026-126 · S.11(1)')).toBeTruthy();
    const heading = screen.getByRole('heading', { name: LONG_TITLE });
    // Wraps up to two lines, then ellipsis with the full text as a tooltip.
    expect(heading.className).toContain('line-clamp-2');
    expect(heading.getAttribute('title')).toBe(LONG_TITLE);
    expect(screen.getByText('In progress')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Respond' })).toBeTruthy();
    expect(screen.getByRole('region', { name: LONG_TITLE })).toBeTruthy();
  });

  it('without tabs, the children are the scrolling body', () => {
    const { container } = render(<DetailPanel title="Vendor">Vendor body</DetailPanel>);
    const body = container.querySelector('[data-scroll-region="detail"]');
    expect(body.textContent).toBe('Vendor body');
    expect(body.className).toContain('overflow-y-auto');
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  it('switches tab content, and only the active tab is rendered', async () => {
    render(<DetailPanel title="Violation" tabs={TABS} />);
    expect(screen.getByText('Overview content')).toBeTruthy();
    expect(screen.queryByText('Evidence content')).toBeNull();

    await userEvent.click(screen.getByRole('tab', { name: 'Evidence 3' }));
    expect(screen.getByText('Evidence content')).toBeTruthy();
    expect(screen.queryByText('Overview content')).toBeNull();
    expect(screen.getByRole('tabpanel').className).toContain('overflow-y-auto');
  });

  it('reports tab changes and follows activeTab when controlled', async () => {
    const onTabChange = vi.fn();
    const { rerender } = render(
      <DetailPanel title="Violation" tabs={TABS} activeTab="overview" onTabChange={onTabChange} />
    );
    await userEvent.click(screen.getByRole('tab', { name: 'Evidence 3' }));
    expect(onTabChange).toHaveBeenCalledWith('evidence');
    // Still controlled: nothing changes until the caller passes the new tab.
    expect(screen.getByText('Overview content')).toBeTruthy();

    rerender(<DetailPanel title="Violation" tabs={TABS} activeTab="evidence" onTabChange={onTabChange} />);
    expect(screen.getByText('Evidence content')).toBeTruthy();
  });

  it('shows a close button only when onClose is given, and calls it', async () => {
    const { rerender } = render(<DetailPanel title="Vendor">Body</DetailPanel>);
    expect(screen.queryByRole('button', { name: 'Close details' })).toBeNull();

    const onClose = vi.fn();
    rerender(<DetailPanel title="Vendor" onClose={onClose}>Body</DetailPanel>);
    await userEvent.click(screen.getByRole('button', { name: 'Close details' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
