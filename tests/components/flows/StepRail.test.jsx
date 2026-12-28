import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, within, fireEvent, cleanup } from '@testing-library/react';

import { StepRail } from '../../../src/components/flows/StepRail.jsx';

const STEPS = [
  { id: 'basics', label: 'Basics', state: 'done' },
  { id: 'purposes', label: 'Purposes & data', description: '3 purposes', state: 'current' },
  { id: 'notice', label: 'Notice & languages', state: 'error' },
  { id: 'review', label: 'Review & publish', state: 'todo' }
];

function stepButtons() {
  const list = screen.getByRole('list', { name: 'Steps' });
  return within(list).getAllByRole('button');
}

afterEach(() => cleanup());

describe('StepRail', () => {
  it('renders an ordered list of step buttons with labels and descriptions', () => {
    render(<StepRail steps={STEPS} currentId="purposes" onSelect={() => {}} />);
    const list = screen.getByRole('list', { name: 'Steps' });
    expect(list.tagName).toBe('OL');
    expect(stepButtons()).toHaveLength(4);
    expect(screen.getByText('Purposes & data')).toBeTruthy();
    expect(screen.getByText('3 purposes').className).toContain('text-muted-foreground');
  });

  it('shows each state: done check, current number, error x, to-do number', () => {
    render(<StepRail steps={STEPS} currentId="purposes" onSelect={() => {}} />);
    const buttons = stepButtons();

    const doneMarker = buttons[0].querySelector('[data-marker]');
    expect(doneMarker.getAttribute('data-marker')).toBe('done');
    expect(doneMarker.className).toContain('text-success');
    expect(doneMarker.className).not.toContain('bg-primary');
    expect(doneMarker.querySelector('svg')).not.toBeNull();

    const currentMarker = buttons[1].querySelector('[data-marker]');
    expect(currentMarker.getAttribute('data-marker')).toBe('current');
    expect(currentMarker.className).toContain('border-2');
    expect(currentMarker.className).toContain('border-primary');
    expect(currentMarker.className).toContain('text-foreground');
    expect(currentMarker.textContent).toBe('2');

    const errorMarker = buttons[2].querySelector('[data-marker]');
    expect(errorMarker.getAttribute('data-marker')).toBe('error');
    expect(errorMarker.className).toContain('bg-critical');

    const todoMarker = buttons[3].querySelector('[data-marker]');
    expect(todoMarker.getAttribute('data-marker')).toBe('todo');
    expect(todoMarker.className).toContain('border-input');
    expect(todoMarker.textContent).toBe('4');

    // The state is spoken, not only drawn.
    expect(buttons[0].textContent).toContain('completed');
    expect(buttons[2].textContent).toContain('has errors');
  });

  it('marks only the current step with aria-current="step"', () => {
    render(<StepRail steps={STEPS} currentId="purposes" onSelect={() => {}} />);
    const buttons = stepButtons();
    expect(buttons[1].getAttribute('aria-current')).toBe('step');
    expect(buttons.filter((button) => button.hasAttribute('aria-current'))).toHaveLength(1);
  });

  it('calls onSelect for any step, so earlier and later steps can be revisited', () => {
    const onSelect = vi.fn();
    render(<StepRail steps={STEPS} currentId="purposes" onSelect={onSelect} />);
    const buttons = stepButtons();
    fireEvent.click(buttons[0]);
    fireEvent.click(buttons[3]);
    fireEvent.click(buttons[2]);
    expect(onSelect.mock.calls.map((call) => call[0])).toEqual(['basics', 'review', 'notice']);
  });

  it('follows currentId when a done step is revisited', () => {
    render(<StepRail steps={STEPS} currentId="basics" onSelect={() => {}} />);
    const buttons = stepButtons();
    expect(buttons[0].getAttribute('aria-current')).toBe('step');
    expect(buttons[1].hasAttribute('aria-current')).toBe(false);
  });

  it('keeps the error marker on a current step that has errors', () => {
    render(<StepRail steps={STEPS} currentId="notice" onSelect={() => {}} />);
    const buttons = stepButtons();
    expect(buttons[2].getAttribute('aria-current')).toBe('step');
    expect(buttons[2].querySelector('[data-marker]').getAttribute('data-marker')).toBe('error');
  });

  it('moves focus between steps with the up and down arrows', () => {
    render(<StepRail steps={STEPS} currentId="purposes" onSelect={() => {}} />);
    const buttons = stepButtons();
    buttons[1].focus();
    fireEvent.keyDown(buttons[1], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(buttons[2]);
    fireEvent.keyDown(buttons[2], { key: 'ArrowUp' });
    fireEvent.keyDown(buttons[1], { key: 'ArrowUp' });
    expect(document.activeElement).toBe(buttons[0]);
    // Stops at the ends.
    fireEvent.keyDown(buttons[0], { key: 'ArrowUp' });
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('draws a connector between steps but not after the last one', () => {
    const { container } = render(<StepRail steps={STEPS} currentId="purposes" onSelect={() => {}} />);
    const items = container.querySelectorAll('ol > li');
    expect(items[0].querySelector('.bg-border')).not.toBeNull();
    expect(items[3].querySelector('.bg-border')).toBeNull();
  });

  it('horizontal and read-only: one column per step, every label shown, no buttons (R-17)', () => {
    const { container } = render(<StepRail steps={STEPS} currentId="purposes" orientation="horizontal" />);
    const list = screen.getByRole('list', { name: 'Steps' });
    expect(list.style.gridTemplateColumns).toBe('repeat(4, minmax(0, 1fr))');
    expect(within(list).queryAllByRole('button')).toHaveLength(0);
    for (const step of STEPS) expect(within(list).getByText(step.label)).toBeTruthy();
    expect(container.querySelector('[aria-current="step"]').textContent).toContain('Purposes & data');
  });
});
