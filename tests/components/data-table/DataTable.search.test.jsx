import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { screen, cleanup, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  renderTable, renderedRowIds, rowElement, currentSearchParams, views
} from './renderTable.jsx';

vi.mock('../../../src/components/primitives/popover.jsx', () => import('../../support/simplePopover.jsx'));
vi.mock('../../../src/components/primitives/dropdown-menu.jsx', () => import('../../support/simpleDropdownMenu.jsx'));
vi.mock('../../../src/components/primitives/sonner.jsx', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }), Toaster: () => null }));

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe('DataTable search', () => {
  it('TC-SEARCH-04 filters rows, marks matches with <mark>, and clearing restores rows and removes ?q=', async () => {
    const user = userEvent.setup();
    renderTable();
    expect(renderedRowIds()).toEqual(['INC-1', 'INC-2', 'INC-3', 'INC-4']);

    await user.type(screen.getByRole('searchbox', { name: 'Search this list' }), 'aadhaar');
    await waitFor(() => expect(renderedRowIds()).toEqual(['INC-1']));
    const marks = rowElement('INC-1').querySelectorAll('mark');
    expect(marks).toHaveLength(1);
    expect(marks[0].textContent).toBe('Aadhaar');
    expect(currentSearchParams().get('q')).toBe('aadhaar');

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(renderedRowIds()).toEqual(['INC-1', 'INC-2', 'INC-3', 'INC-4']);
    expect(currentSearchParams().has('q')).toBe(false);
    expect(document.querySelectorAll('mark')).toHaveLength(0);
  });

  it('TC-SEARCH-04 "/" focuses the search and Esc clears it', async () => {
    const user = userEvent.setup();
    renderTable();
    const search = screen.getByRole('searchbox', { name: 'Search this list' });
    await user.keyboard('/');
    expect(document.activeElement).toBe(search);
    await user.keyboard('pan');
    await waitFor(() => expect(renderedRowIds()).toEqual(['INC-2']));
    await user.keyboard('{Escape}');
    expect(search.value).toBe('');
    expect(renderedRowIds()).toHaveLength(4);
  });

  it('TC-SEARCH-05 a nonsense search shows "No results" with Clear filters', async () => {
    const user = userEvent.setup();
    renderTable();
    await user.type(screen.getByRole('searchbox'), 'zzqx');
    expect(await screen.findByText('No results for “zzqx”')).toBeTruthy();
    expect(renderedRowIds()).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(renderedRowIds()).toHaveLength(4);
    expect(screen.getByRole('searchbox').value).toBe('');
  });

  it('TC-SEARCH-05 offers "Search all statuses" when the match is in another view', async () => {
    const user = userEvent.setup();
    renderTable({ views });
    await user.type(screen.getByRole('searchbox'), 'phone');
    const button = await screen.findByRole('button', { name: 'Search all statuses' });
    await user.click(button);
    expect(renderedRowIds()).toEqual(['INC-3']);
    expect(currentSearchParams().get('view')).toBe('all');
    expect(currentSearchParams().get('q')).toBe('phone');
  });

  it('TC-SEARCH-06 shows the scope note when the table is fed a capped list', () => {
    renderTable({ scopeNote: 'Searching the latest 200 entries only' });
    expect(screen.getByText('Searching the latest 200 entries only')).toBeTruthy();
  });

  it('only highlights the columns the search looks at', async () => {
    const user = userEvent.setup();
    renderTable({ searchFields: ['title'] });
    await user.type(screen.getByRole('searchbox'), 'inc-1');
    expect(await screen.findByText('No results for “inc-1”')).toBeTruthy();
    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'pan');
    await waitFor(() => expect(renderedRowIds()).toEqual(['INC-2']));
    expect(within(rowElement('INC-2')).getByText('PAN').tagName).toBe('MARK');
  });
});

describe('DataTable segmented views', () => {
  it('shows live counts per view and switches rows', async () => {
    const user = userEvent.setup();
    renderTable({ views });
    const group = screen.getByRole('radiogroup', { name: 'Views' });
    expect(within(group).getByRole('radio', { name: /Open\s*3/ }).getAttribute('aria-checked')).toBe('true');
    expect(within(group).getByRole('radio', { name: /Resolved\s*1/ })).toBeTruthy();
    expect(within(group).getByRole('radio', { name: /All\s*4/ })).toBeTruthy();
    expect(renderedRowIds()).toEqual(['INC-1', 'INC-2', 'INC-4']);

    // Counts follow the search.
    await user.type(screen.getByRole('searchbox'), 'payments');
    await waitFor(() => expect(within(group).getByRole('radio', { name: /All\s*2/ })).toBeTruthy());
    expect(within(group).getByRole('radio', { name: /Open\s*1/ })).toBeTruthy();

    await user.click(within(group).getByRole('radio', { name: /Resolved/ }));
    expect(renderedRowIds()).toEqual(['INC-3']);
    expect(currentSearchParams().get('view')).toBe('resolved');

    // The default view is not written to the URL.
    await user.click(within(group).getByRole('radio', { name: /Open/ }));
    expect(currentSearchParams().has('view')).toBe(false);
  });
});
