import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SaveBar } from '@/components/layout/SaveBar.jsx';

afterEach(cleanup);

describe('SaveBar', () => {
  it('renders nothing while there are no unsaved changes', () => {
    const { container } = render(<SaveBar visible={false} onSave={() => {}} onDiscard={() => {}} />);
    expect(container.querySelector('[data-slot="save-bar"]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
  });

  it('appears when visible, sticky at the bottom, with the default copy', () => {
    const { container } = render(<SaveBar visible onSave={() => {}} onDiscard={() => {}} />);
    const bar = container.querySelector('[data-slot="save-bar"]');
    expect(bar.className).toContain('sticky');
    expect(bar.className).toContain('bottom-0');
    expect(screen.getByText('You have unsaved changes')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Discard' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
  });

  it('calls onDiscard and onSave', async () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    render(<SaveBar visible onSave={onSave} onDiscard={onDiscard} saveLabel="Save notice" />);
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save notice' }));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('shows "Saving…" and disables both buttons while saving', async () => {
    const onSave = vi.fn();
    render(<SaveBar visible saving onSave={onSave} onDiscard={() => {}} message="Unsaved branding" />);
    expect(screen.getByText('Unsaved branding')).toBeTruthy();
    const saveButton = screen.getByRole('button', { name: 'Saving…' });
    expect(saveButton.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Discard' }).disabled).toBe(true);
    await userEvent.click(saveButton);
    expect(onSave).not.toHaveBeenCalled();
  });
});
