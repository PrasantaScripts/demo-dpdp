import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MetricTile } from '../../../src/components/display/MetricTile.jsx';

afterEach(cleanup);

function renderTile(props) {
  return render(<MemoryRouter><MetricTile label="Open requests" {...props} /></MemoryRouter>);
}

describe('MetricTile', () => {
  it('shows the label and a 28px tabular value with Indian grouping', () => {
    renderTile({ value: 1234567, unit: 'records' });
    const value = screen.getByText('12,34,567');
    expect(value.className).toContain('text-metric');
    expect(value.className).toContain('tabular-nums');
    expect(screen.getByText('records')).not.toBeNull();
    expect(screen.getByText('Open requests').className).toContain('text-muted-foreground');
  });

  it('shows a dash for a missing value, and no unit', () => {
    renderTile({ value: null, unit: '%' });
    expect(screen.getByText('—')).not.toBeNull();
    expect(screen.queryByText('%')).toBeNull();
  });

  it('renders neither delta nor sparkline when they are not given', () => {
    const { container } = renderTile({ value: 42 });
    expect(screen.queryByText(/compared with the previous run/)).toBeNull();
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('[data-sparkline]')).toBeNull();
  });

  it('renders the delta with an arrow, text and a screen-reader comparison', () => {
    const { container } = renderTile({ value: 42, delta: { value: 6, direction: 'up', good: false, label: 'since last run' } });
    expect(screen.getByText('since last run')).not.toBeNull();
    expect(screen.getByText(/compared with the previous run/).className).toContain('sr-only');
    expect(screen.getByText(/^Up/).className).toContain('sr-only');
    const deltaWrapper = screen.getByText('6').parentElement;
    expect(deltaWrapper.className).toContain('text-critical');
    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  });

  it('colours a good change as success', () => {
    renderTile({ value: 42, delta: { value: 3, direction: 'down', good: true } });
    expect(screen.getByText('3').parentElement.className).toContain('text-success');
    expect(screen.getByText(/^Down/)).not.toBeNull();
  });

  it('renders the sparkline only when given, hidden from screen readers with a summary', () => {
    const { container } = renderTile({ value: 42, sparkline: [30, 34, 36, 42] });
    const svg = container.querySelector('[data-sparkline] svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    const line = svg.querySelector('polyline');
    expect(line.getAttribute('stroke')).toBe('oklch(var(--chart-1))');
    expect(line.getAttribute('stroke-width')).toBe('1.5');
    expect(screen.getByText('Trend over the last 4 values: from 30 to 42.')).not.toBeNull();
  });

  it('is a link with a focus ring and state layer when href is given', () => {
    renderTile({ value: 42, href: '/dsar?status=open' });
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/dsar?status=open');
    expect(link.className).toContain('state-layer');
    expect(link.className).toContain('focus-visible:ring-2');
    expect(link.textContent).toContain('Open requests');
  });

  it('is a button when only onClick is given', () => {
    const onClick = vi.fn();
    renderTile({ value: 42, onClick });
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is a plain tile without href or onClick, with no top stripe', () => {
    const { container } = renderTile({ value: 42 });
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.firstElementChild.className).not.toMatch(/border-t-\d|rounded|shadow/);
  });

  it('colours the value only for threshold tones', () => {
    renderTile({ value: 9, tone: 'critical' });
    expect(screen.getByText('9').className).toContain('text-critical');
  });
});
