import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { ChecklistRow, Checklist, isClauseReference } from '../../../src/components/display/ChecklistRow.jsx';

afterEach(cleanup);

describe('ChecklistRow', () => {
  it('shows the state icon in the tone colour, the label, detail and spoken state', () => {
    const { container } = render(<ChecklistRow state="fail" label="Notice names the DPO" detail="No DPO contact found." />);
    const icon = container.querySelector('svg');
    expect(icon.getAttribute('class')).toContain('text-critical');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('Failed:', { exact: false }).className).toContain('sr-only');
    expect(screen.getByText('No DPO contact found.').className).toContain('text-muted-foreground');
  });

  it('uses success for pass and warning for warn', () => {
    const { container } = render(
      <div>
        <ChecklistRow state="pass" label="A" />
        <ChecklistRow state="warn" label="B" />
      </div>
    );
    const icons = container.querySelectorAll('svg');
    expect(icons[0].getAttribute('class')).toContain('text-success');
    expect(icons[1].getAttribute('class')).toContain('text-warning');
  });

  it('renders clause references in mono', () => {
    render(<ChecklistRow state="pass" label="Purpose stated" reference="S.5(1)" />);
    const reference = screen.getByText('S.5(1)');
    expect(reference.getAttribute('data-reference-kind')).toBe('clause');
    expect(reference.className).toContain('font-mono');
  });

  it('renders lint names and control IDs as muted text, not as a clause', () => {
    render(
      <div>
        <ChecklistRow state="warn" label="Name is set" reference="lint.name" />
        <ChecklistRow state="warn" label="Control mapped" reference="CTRL-001" />
      </div>
    );
    for (const text of ['lint.name', 'CTRL-001']) {
      const reference = screen.getByText(text);
      expect(reference.getAttribute('data-reference-kind')).toBe('rule');
      expect(reference.className).not.toContain('font-mono');
      expect(reference.className).toContain('text-muted-foreground');
    }
  });

  it('recognises clause and rule references', () => {
    expect(isClauseReference('S.8(5)')).toBe(true);
    expect(isClauseReference('Rule 3')).toBe(true);
    expect(isClauseReference('Sec 6')).toBe(true);
    expect(isClauseReference('lint.name')).toBe(false);
    expect(isClauseReference('CTRL-001')).toBe(false);
    expect(isClauseReference(null)).toBe(false);
  });

  it('shows the fix link button only when onFix is given', () => {
    const onFix = vi.fn();
    const { rerender } = render(<ChecklistRow state="fail" label="A" />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<ChecklistRow state="fail" label="A" onFix={onFix} />);
    fireEvent.click(screen.getByRole('button', { name: 'How to fix' }));
    expect(onFix).toHaveBeenCalledTimes(1);
    rerender(<ChecklistRow state="fail" label="A" onFix={onFix} fixLabel="Open guide" />);
    expect(screen.getByRole('button', { name: 'Open guide' })).not.toBeNull();
  });
});

describe('Checklist', () => {
  const ITEMS = [
    { id: 'a', state: 'pass', label: 'Purpose stated', reference: 'S.5(1)' },
    { id: 'b', state: 'fail', label: 'DPO named' },
    { id: 'c', state: 'warn', label: 'Language offered' },
    { id: 'd', state: 'pass', label: 'Withdrawal explained', reference: 'S.6(4)' }
  ];

  it('renders rows in a bordered list with a pass count header', () => {
    const { container } = render(<Checklist title="Notice checks" items={ITEMS} />);
    expect(screen.getByRole('heading', { name: 'Notice checks' })).not.toBeNull();
    expect(screen.getByText('2 of 4 checks pass')).not.toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(container.firstElementChild.className).toContain('border');
  });

  it('uses the singular for one check and accepts a custom summary', () => {
    render(<Checklist items={[ITEMS[0]]} />);
    expect(screen.getByText('1 of 1 check passes')).not.toBeNull();
    cleanup();
    render(<Checklist items={ITEMS} summary="Ready to publish after one fix" />);
    expect(screen.getByText('Ready to publish after one fix')).not.toBeNull();
  });
});
