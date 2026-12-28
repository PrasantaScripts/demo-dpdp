// PurposePicker (features/consent/designer/PurposePicker.jsx): the consent
// designer's "Add purposes" list, which took over the multi-select mode of the
// hand-made components/ui/SelectMenu.jsx. SelectMenu was deleted with the rest
// of components/ui (owner decision Q8 / review R-28, 2026-11-28), and its
// tests moved here with their IDs: groups, greyed-out options with a note,
// the keyboard, search, disabled and multiple choice are this component's
// now. T-UI-05 (required) moved to OptionSelect.test.jsx, the single choice
// of the New notice dialog.
//
// T-UI-01 .. T-UI-04, T-UI-06 .. T-UI-08.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { PurposePicker } from '../src/features/consent/designer/PurposePicker.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const OPTIONS = [
  { value: 'marketing_emails', label: 'Marketing emails', group: 'Has a published notice' },
  { value: 'order_delivery', label: 'Order delivery', group: 'Has a published notice' },
  { value: 'kyc', label: 'KYC verification', hint: 'needs a notice', disabled: true, group: 'No published notice yet' },
  { value: 'loyalty', label: 'Loyalty points', group: 'Has a published notice' }
];

let container;
let root;
beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
});

// A controlled PurposePicker, as the Purposes & data step uses it.
function Harness({ initial = [], onChange = () => {}, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <PurposePicker value={value} onChange={(next) => { setValue(next); onChange(next); }}
      options={OPTIONS} placeholder="Choose purposes…" ariaLabel="Purposes to add" testId="add-purpose-select" {...props} />
  );
}

async function show(element) {
  await act(async () => { root.render(element); });
}
const trigger = () => document.querySelector('[data-testid="add-purpose-select"]');
const listbox = () => document.querySelector('[role="listbox"]');
const option = (value) => document.querySelector(`[role="option"][data-value="${value}"]`);
async function click(element) { await act(async () => { element.click(); }); }
async function key(element, name) {
  await act(async () => { element.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true })); });
}

describe('PurposePicker (was SelectMenu)', () => {
  it('T-UI-01 shows the placeholder, then the chosen label; opens a list under its group headings', async () => {
    const onChange = vi.fn();
    await show(<Harness onChange={onChange} />);
    expect(trigger().textContent).toContain('Choose purposes…');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(listbox()).toBeNull();

    await click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    const groups = [...listbox().querySelectorAll('[role="group"]')].map((group) => group.getAttribute('aria-label'));
    // Groups in the order they first appear; a later option joins its group.
    expect(groups).toEqual(['Has a published notice', 'No published notice yet']);
    expect([...listbox().querySelectorAll('[role="group"]')[0].querySelectorAll('[role="option"]')].map((o) => o.dataset.value))
      .toEqual(['marketing_emails', 'order_delivery', 'loyalty']);

    await click(option('order_delivery'));
    expect(onChange).toHaveBeenCalledWith(['order_delivery']);
    expect(trigger().textContent).toContain('Order delivery');
    expect(trigger().dataset.value).toBe('order_delivery');
    expect(option('order_delivery').getAttribute('aria-selected')).toBe('true');
  });

  it('T-UI-02 a greyed-out option shows its note and cannot be chosen', async () => {
    const onChange = vi.fn();
    await show(<Harness onChange={onChange} />);
    await click(trigger());
    expect(option('kyc').getAttribute('aria-disabled')).toBe('true');
    expect(option('kyc').textContent).toContain('needs a notice');
    await click(option('kyc'));
    expect(onChange).not.toHaveBeenCalled();
    expect(listbox()).not.toBeNull();
  });

  it('T-UI-03 the keyboard: arrows move (skipping greyed-out ones), Enter chooses, Escape closes', async () => {
    const onChange = vi.fn();
    await show(<Harness onChange={onChange} />);
    await key(trigger(), 'ArrowDown');                  // opens on the first option
    expect(listbox()).not.toBeNull();
    await key(trigger(), 'ArrowDown');                  // Order delivery
    await key(trigger(), 'ArrowDown');                  // past KYC (greyed out) to Loyalty points
    await key(trigger(), 'Enter');
    expect(onChange).toHaveBeenLastCalledWith(['loyalty']);

    await key(trigger(), 'Escape');
    expect(listbox()).toBeNull();
  });

  it('T-UI-04 the list has a search box that narrows it', async () => {
    const many = [];
    for (let index = 1; index <= 12; index += 1) many.push({ value: `p${index}`, label: `Purpose ${index}` });
    many.push({ value: 'delivery', label: 'Order delivery' });
    await show(<Harness options={many} />);
    await click(trigger());
    const search = listbox().parentElement.querySelector('input[type="search"]');
    expect(search).not.toBeNull();
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(search, 'deliv');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect([...listbox().querySelectorAll('[role="option"]')].map((o) => o.dataset.value)).toEqual(['delivery']);
  });

  it('T-UI-06 disabled: the trigger does not open', async () => {
    await show(<Harness disabled initial={['marketing_emails']} />);
    expect(trigger().disabled).toBe(true);
    await click(trigger());
    expect(listbox()).toBeNull();
    await key(trigger(), 'ArrowDown');
    expect(listbox()).toBeNull();
  });

  it('T-UI-07 multiple: each click ticks or unticks an option, the list stays open, the trigger counts them', async () => {
    const onChange = vi.fn();
    await show(<Harness onChange={onChange} />);
    await click(trigger());
    expect(listbox().getAttribute('aria-multiselectable')).toBe('true');

    await click(option('marketing_emails'));
    expect(listbox()).not.toBeNull();                              // still open
    await click(option('order_delivery'));
    expect(onChange).toHaveBeenLastCalledWith(['marketing_emails', 'order_delivery']);
    expect(option('marketing_emails').getAttribute('aria-selected')).toBe('true');
    expect(option('marketing_emails').querySelector('[data-checkbox]').dataset.checked).toBe('true');
    expect(trigger().textContent).toContain('2 selected');
    expect(trigger().dataset.value).toBe('marketing_emails,order_delivery');

    // A greyed-out option is never ticked.
    await click(option('kyc'));
    expect(onChange).toHaveBeenLastCalledWith(['marketing_emails', 'order_delivery']);

    // Clicking again unticks; one left shows its name.
    await click(option('marketing_emails'));
    expect(onChange).toHaveBeenLastCalledWith(['order_delivery']);
    expect(trigger().textContent).toContain('Order delivery');
  });

  it('T-UI-08 multiple: Enter ticks the option the arrows are on, Escape closes', async () => {
    const onChange = vi.fn();
    await show(<Harness onChange={onChange} />);
    await click(trigger());
    await key(trigger(), 'ArrowDown');
    await key(trigger(), 'Enter');
    expect(onChange).toHaveBeenLastCalledWith(['order_delivery']);
    expect(listbox()).not.toBeNull();
    await key(trigger(), 'Escape');
    expect(listbox()).toBeNull();
  });
});
