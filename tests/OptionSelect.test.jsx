// OptionSelect (features/notices/OptionSelect.jsx): the New notice dialog's
// Application and Purpose choices on the shadcn Select, in place of the
// hand-made components/ui/SelectMenu.jsx (deleted with components/ui, owner
// decision Q8 / review R-28, 2026-11-28). The real Radix Select is rendered
// here; it is never opened, since its list positions itself with floating-ui,
// which stalls in jsdom (opening and the keyboard are covered by Playwright).
// The other SelectMenu IDs moved to PurposePicker.test.jsx.
//
// T-UI-05.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { OptionSelect } from '../src/features/notices/OptionSelect.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const OPTIONS = [
  { value: 'marketing_emails', label: 'Marketing emails', group: 'Can create a notice' },
  { value: 'kyc', label: 'KYC verification', hint: 'NTC-002', disabled: true, group: 'Already has a notice' }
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

async function show(value, props = {}) {
  await act(async () => {
    root.render(
      <form id="harness-form">
        <OptionSelect value={value} onChange={() => {}} options={OPTIONS} placeholder="Select purpose…" ariaLabel="Purpose" testId="purpose-select" {...props} />
      </form>
    );
  });
}

const trigger = () => document.querySelector('[data-testid="purpose-select"]');

describe('OptionSelect (was SelectMenu)', () => {
  it('T-UI-05 required: the form is not valid until something is chosen; the trigger shows the placeholder, then the choice', async () => {
    await show('', { required: true });
    const form = document.getElementById('harness-form');
    expect(trigger().getAttribute('role')).toBe('combobox');
    expect(trigger().getAttribute('aria-label')).toBe('Purpose');
    expect(trigger().textContent).toContain('Select purpose…');
    expect(form.checkValidity()).toBe(false);

    await show('marketing_emails', { required: true });
    expect(trigger().textContent).toContain('Marketing emails');
    expect(form.checkValidity()).toBe(true);
  });

  it('disabled: the trigger is off', async () => {
    await show('marketing_emails', { disabled: true });
    expect(trigger().disabled).toBe(true);
  });
});
