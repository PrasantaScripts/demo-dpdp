import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EmptyState, LoadingRows, LoadingBlock } from '../../../src/components/display/EmptyState.jsx';

afterEach(cleanup);

describe('EmptyState', () => {
  it('renders a calm, left-aligned empty state with an icon tile and one action', () => {
    const onClick = vi.fn();
    const { container } = render(
      <EmptyState
        title="No consent screens yet"
        description="Start from a template or a blank screen."
        action={{ label: 'New consent screen', onClick }}
      />
    );
    const root = container.firstElementChild;
    expect(root.getAttribute('data-empty-state')).toBe('empty');
    expect(root.className).toContain('max-w-md');
    expect(root.className).toContain('items-start');
    expect(root.getAttribute('role')).toBeNull();
    expect(screen.getByText('Start from a template or a blank screen.')).not.toBeNull();
    expect(root.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'New consent screen' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('error variant is an alert with "Try again" as the default action', () => {
    const retry = vi.fn();
    render(<EmptyState variant="error" title="Could not load requests" action={{ onClick: retry }} />);
    expect(screen.getByRole('alert').textContent).toContain('Could not load requests');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('no-results variant offers "Clear filters" as the default secondary action', () => {
    const clear = vi.fn();
    render(<EmptyState variant="no-results" title="No requests match these filters" secondaryAction={{ onClick: clear }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('renders an action with href as a router link', () => {
    render(
      <MemoryRouter>
        <EmptyState variant="no-run" title="No analysis yet" action={{ label: 'Run analysis', href: '/monitor/run' }} />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Run analysis' }).getAttribute('href')).toBe('/monitor/run');
  });

  it('renders locked and no-run variants without actions', () => {
    const { container } = render(
      <div>
        <EmptyState variant="locked" title="Not enabled for your organization" />
        <EmptyState variant="no-run" title="No analysis yet" />
      </div>
    );
    expect(container.querySelector('[data-empty-state="locked"]')).not.toBeNull();
    expect(container.querySelector('[data-empty-state="no-run"]')).not.toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('LoadingRows and LoadingBlock', () => {
  it('renders skeleton rows and columns announced as loading', () => {
    const { container } = render(<LoadingRows rows={3} columns={4} />);
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Loading');
    const rows = container.querySelectorAll('[data-loading-rows] > div');
    expect(rows).toHaveLength(3);
    expect(rows[0].children).toHaveLength(4);
  });

  it('defaults to 8 rows of 5 columns', () => {
    const { container } = render(<LoadingRows />);
    const rows = container.querySelectorAll('[data-loading-rows] > div');
    expect(rows).toHaveLength(8);
    expect(rows[0].children).toHaveLength(5);
  });

  it('renders a block of skeleton lines', () => {
    const { container } = render(<LoadingBlock lines={4} />);
    expect(screen.getByRole('status')).not.toBeNull();
    expect(container.querySelectorAll('[data-loading-block] > div')).toHaveLength(4);
  });
});
