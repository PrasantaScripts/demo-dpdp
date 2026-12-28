import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { KeyValueList } from '../../../src/components/display/KeyValueList.jsx';

afterEach(cleanup);

const ITEMS = [
  { label: 'Request ID', value: 'DSAR-2026-126', mono: true },
  { label: 'Owner', value: 'Priya Nair', hint: 'Assigned automatically' },
  { label: 'Count', value: 0 },
  { label: 'Closed on', value: null },
  { label: 'Notes', value: '' },
  { label: 'Language', value: undefined }
];

describe('KeyValueList', () => {
  it('renders a description list with a muted label column', () => {
    const { container } = render(<KeyValueList items={ITEMS} />);
    expect(container.querySelector('dl')).not.toBeNull();
    const label = screen.getByText('Owner');
    expect(label.tagName).toBe('DT');
    expect(label.className).toContain('text-muted-foreground');
    expect(label.parentElement.className).toContain('grid-cols-[160px_minmax(0,1fr)]');
    expect(screen.getByText('Assigned automatically')).not.toBeNull();
    expect(screen.getByText('DSAR-2026-126').className).toContain('font-mono');
  });

  it('hides rows whose value is null, undefined or empty, but keeps 0', () => {
    render(<KeyValueList items={ITEMS} />);
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(['Request ID', 'Owner', 'Count']);
    expect(screen.getByText('0')).not.toBeNull();
  });

  it('shows empty rows as a muted dash with showEmpty', () => {
    render(<KeyValueList items={ITEMS} showEmpty />);
    expect(screen.getAllByRole('term')).toHaveLength(6);
    const dashes = screen.getAllByText('—');
    expect(dashes).toHaveLength(3);
    expect(dashes[0].className).toContain('text-muted-foreground');
  });

  it('lays rows out in two columns when asked', () => {
    const { container } = render(<KeyValueList items={ITEMS} columns={2} />);
    expect(container.querySelector('dl').className).toContain('md:grid-cols-2');
  });
});
