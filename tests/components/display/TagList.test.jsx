import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { TooltipProvider } from '../../../src/components/primitives/tooltip.jsx';
import { TagList } from '../../../src/components/display/TagList.jsx';

afterEach(cleanup);

function renderTags(props) {
  return render(<TooltipProvider><TagList {...props} /></TooltipProvider>);
}

describe('TagList', () => {
  it('shows readable labels with the raw identifier in each chip title', () => {
    renderTags({ items: ['EmailAddress', 'PANNumber'] });
    const chips = screen.getAllByRole('listitem');
    expect(chips).toHaveLength(2);
    expect(chips[0].textContent).toBe('Email address');
    expect(chips[0].getAttribute('title')).toBe('EmailAddress');
    expect(chips[1].textContent).toBe('PAN number');
  });

  it('drops empty and blank values, so no empty chips follow a PII list', () => {
    renderTags({ items: ['EmailAddress', '', '   ', null, undefined, 'PhoneNumber'] });
    const chips = screen.getAllByRole('listitem');
    expect(chips).toHaveLength(2);
    for (const chip of chips) {
      expect(chip.textContent.trim()).not.toBe('');
    }
  });

  it('collapses past max into "+N" listing the rest', () => {
    renderTags({ items: ['A', 'B', 'C', 'D', 'E', 'F'], max: 4, format: (raw) => raw });
    const more = screen.getByRole('button', { name: '2 more: E, F' });
    expect(more.textContent).toBe('+2');
    // The tooltip content is not opened in jsdom (docs/ARCHITECTURE.md §13a).
    expect(more.getAttribute('data-state')).toBe('closed');
    expect(screen.queryByText('E')).toBeNull();
  });

  it('shows no "+N" when everything fits', () => {
    renderTags({ items: ['A', 'B'], max: 4 });
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the empty label when nothing is left after dropping blanks', () => {
    renderTags({ items: ['', null] });
    expect(screen.getByText('None')).not.toBeNull();
    renderTags({ items: [], emptyLabel: 'No personal data' });
    expect(screen.getByText('No personal data')).not.toBeNull();
  });

  it('uses mono and stays square', () => {
    renderTags({ items: ['orders_table'], mono: true, format: (raw) => raw });
    const chip = screen.getByRole('listitem');
    expect(chip.className).toContain('font-mono');
    expect(chip.className).toContain('border');
    expect(chip.className).not.toMatch(/rounded/);
  });
});
