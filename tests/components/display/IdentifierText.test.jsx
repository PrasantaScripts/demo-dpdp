import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../../src/components/primitives/sonner.jsx', () => ({ toast: vi.fn() }));

const { toast } = await import('../../../src/components/primitives/sonner.jsx');
const { IdentifierText } = await import('../../../src/components/display/IdentifierText.jsx');

let writeText;
beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  toast.mockClear();
});
afterEach(cleanup);

describe('IdentifierText', () => {
  it('renders the value in 12px mono, muted', () => {
    render(<IdentifierText value="DSAR-2026-126" copyable={false} />);
    const text = screen.getByText('DSAR-2026-126');
    const wrapper = text.closest('.font-mono');
    expect(wrapper).not.toBeNull();
    expect(wrapper.className).toContain('text-xs');
    expect(wrapper.className).toContain('text-muted-foreground');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('copies to the clipboard on click and shows a toast', async () => {
    render(<IdentifierText value="INC-2026-001" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy INC-2026-001' }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Copied INC-2026-001'));
    expect(writeText).toHaveBeenCalledWith('INC-2026-001');
  });

  it('does not let the copy click reach a clickable table row', async () => {
    const onRowClick = vi.fn();
    render(<div onClick={onRowClick}><IdentifierText value="INC-2026-001" /></div>);
    fireEvent.click(screen.getByRole('button', { name: 'Copy INC-2026-001' }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('says what to do when the clipboard is not available', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    render(<IdentifierText value="INC-2026-001" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy INC-2026-001' }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.stringContaining('Could not copy')));
  });

  it('links to the record and keeps a separate copy button when href is given', async () => {
    render(
      <MemoryRouter>
        <IdentifierText value="S.6(1)" href="/clauses/S.6(1)" />
      </MemoryRouter>
    );
    const link = screen.getByRole('link', { name: 'S.6(1)' });
    expect(link.getAttribute('href')).toBe('/clauses/S.6(1)');
    fireEvent.click(screen.getByRole('button', { name: 'Copy S.6(1)' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('S.6(1)'));
  });

  it('wraps the value in a hover card trigger when a preview is given', () => {
    render(<IdentifierText value="VEN-0042" copyable={false} hoverCard={<p>Vendor preview</p>} />);
    // The card itself is not opened in jsdom (docs/ARCHITECTURE.md §13a); the trigger state is enough.
    const trigger = screen.getByText('VEN-0042');
    expect(trigger.getAttribute('data-state')).toBe('closed');
    expect(screen.queryByText('Vendor preview')).toBeNull();
  });

  it('renders nothing for an empty value', () => {
    const { container } = render(<IdentifierText value="" />);
    expect(container.innerHTML).toBe('');
  });
});
