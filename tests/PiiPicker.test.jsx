// The "+ data item" popover must stay on screen: near the right edge it opens
// from the button's right side instead of running off the page.
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { PiiPicker } from '../src/features/consent/PiiPicker.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
let container;

afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function openAt(buttonLeft) {
  // jsdom lays nothing out, so place the picker by hand.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    left: buttonLeft, right: buttonLeft + 90, top: 0, bottom: 20, width: 90, height: 20
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => { root.render(<PiiPicker taken={[]} onPick={() => {}} />); });
  await act(async () => { container.querySelector('button').click(); });
  return container.querySelector('[data-align]');
}

describe('PII picker placement', () => {
  it('opens to the right of the button when there is room', async () => {
    const popover = await openAt(100); // window is 1024 wide in jsdom
    expect(popover.dataset.align).toBe('left');
    expect(popover.className).toContain('left-0');
  });

  it('flips to line up with the right edge near the side of the page', async () => {
    const popover = await openAt(900); // only 124px to the right — a 320px popover would overflow
    expect(popover.dataset.align).toBe('right');
    expect(popover.className).toContain('right-0');
    expect(popover.className).not.toContain('left-0');
  });
});
