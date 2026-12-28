import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { TooltipProvider } from '../../../src/components/primitives/tooltip.jsx';
import { RelativeTime } from '../../../src/components/display/RelativeTime.jsx';
import { NumberText } from '../../../src/components/display/NumberText.jsx';
import { formatNumber, formatPercent } from '../../../src/lib/formatNumber.js';
import { formatRelative } from '../../../src/lib/relativeTime.js';

afterEach(cleanup);

describe('RelativeTime', () => {
  it('renders the relative text in a <time> with a machine-readable date', () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
    render(<TooltipProvider><RelativeTime value={threeDaysAgo} /></TooltipProvider>);
    const time = screen.getByText(formatRelative(threeDaysAgo));
    expect(time.tagName).toBe('TIME');
    expect(time.getAttribute('dateTime')).toBe(threeDaysAgo);
    expect(time.className).toContain('tabular-nums');
    // The exact-date tooltip is not opened in jsdom (docs/ARCHITECTURE.md §13a).
    expect(time.getAttribute('data-state')).toBe('closed');
  });

  it('keeps date-only values date-only', () => {
    render(<TooltipProvider><RelativeTime value="2026-07-24" /></TooltipProvider>);
    expect(document.querySelector('time').getAttribute('dateTime')).toBe('2026-07-24');
  });

  it('shows a muted dash for missing or invalid dates', () => {
    render(<TooltipProvider><RelativeTime value={null} /><RelativeTime value="not a date" /></TooltipProvider>);
    const dashes = screen.getAllByText('—');
    expect(dashes).toHaveLength(2);
    expect(dashes[0].className).toContain('text-muted-foreground');
  });
});

describe('formatNumber and formatPercent', () => {
  it('uses Indian digit grouping', () => {
    expect(formatNumber(1234567)).toBe('12,34,567');
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber('2500')).toBe('2,500');
  });

  it('returns a dash for missing or non-numeric values', () => {
    expect(formatNumber(null)).toBe('—');
    expect(formatNumber(undefined)).toBe('—');
    expect(formatNumber('')).toBe('—');
    expect(formatNumber('abc')).toBe('—');
    expect(formatNumber(Number.NaN)).toBe('—');
  });

  it('formats values that are already percentages', () => {
    expect(formatPercent(87.25)).toBe('87.3%');
    expect(formatPercent(100)).toBe('100%');
    expect(formatPercent(33.333, 2)).toBe('33.33%');
    expect(formatPercent(null)).toBe('—');
  });
});

describe('NumberText', () => {
  it('renders a tabular grouped number with a muted unit', () => {
    render(<NumberText value={125000} unit="records" />);
    const number = screen.getByText('1,25,000', { exact: false });
    expect(number.className).toContain('tabular-nums');
    expect(screen.getByText('records').className).toContain('text-muted-foreground');
  });

  it('renders a muted dash for a missing value', () => {
    render(<NumberText value={null} unit="records" />);
    expect(screen.getByText('—').className).toContain('text-muted-foreground');
    expect(screen.queryByText('records')).toBeNull();
  });
});
