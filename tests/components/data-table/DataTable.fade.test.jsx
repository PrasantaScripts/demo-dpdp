// TC-COLS-02 (review R-03): a soft fade at the right edge while the table
// scrolls sideways and more columns sit past the edge; none once the end is in view.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, cleanup, fireEvent } from '@testing-library/react';
import { renderTable } from './renderTable.jsx';

vi.mock('../../../src/components/primitives/popover.jsx', () => import('../../support/simplePopover.jsx'));
vi.mock('../../../src/components/primitives/dropdown-menu.jsx', () => import('../../support/simpleDropdownMenu.jsx'));

afterEach(cleanup);

/** jsdom has no layout: give the scroll container the sizes a browser would. */
function setScrollBox(element, { scrollWidth, clientWidth, scrollLeft }) {
  Object.defineProperty(element, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: clientWidth });
  Object.defineProperty(element, 'offsetWidth', { configurable: true, value: clientWidth });
  Object.defineProperty(element, 'clientHeight', { configurable: true, value: 400 });
  Object.defineProperty(element, 'offsetHeight', { configurable: true, value: 400 });
  element.scrollLeft = scrollLeft;
}

describe('DataTable right-edge fade', () => {
  it('TC-COLS-02 shows while columns sit past the right edge, beside the pinned actions column, and goes at the end', async () => {
    const { container } = renderTable();
    const scroller = container.querySelector('[data-table-scroll]');
    expect(container.querySelector('[data-scroll-fade]')).toBeNull();

    setScrollBox(scroller, { scrollWidth: 1200, clientWidth: 600, scrollLeft: 0 });
    await act(async () => { fireEvent.scroll(scroller); });
    const fade = container.querySelector('[data-scroll-fade]');
    expect(fade).not.toBeNull();
    expect(fade.getAttribute('aria-hidden')).toBe('true');
    // Just left of the 64px actions column, which stays pinned at the right.
    expect(fade.style.right).toBe('64px');

    setScrollBox(scroller, { scrollWidth: 1200, clientWidth: 600, scrollLeft: 600 });
    await act(async () => { fireEvent.scroll(scroller); });
    expect(container.querySelector('[data-scroll-fade]')).toBeNull();
  });
});
