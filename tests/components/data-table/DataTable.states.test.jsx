import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { screen, cleanup, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderTable, renderedRowIds, rowElement, incidents, columns, currentLocation } from './renderTable.jsx';

vi.mock('../../../src/components/primitives/popover.jsx', () => import('../../support/simplePopover.jsx'));
vi.mock('../../../src/components/primitives/dropdown-menu.jsx', () => import('../../support/simpleDropdownMenu.jsx'));
vi.mock('../../../src/components/primitives/sonner.jsx', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }), Toaster: () => null }));

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function manyRows(count) {
  const rows = [];
  for (let index = 1; index <= count; index += 1) {
    rows.push({ id: `R-${index}`, title: `Row ${index}`, application: index % 2 ? 'Payments' : 'Lending', severity: 'low', records: index, detected: '2026-11-01', status: 'open' });
  }
  return rows;
}

describe('DataTable states', () => {
  it('shows skeleton rows while loading', () => {
    renderTable({ data: [], loading: true });
    expect(document.querySelectorAll('[data-skeleton-row]').length).toBeGreaterThan(0);
    expect(screen.getByRole('table').getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText('Nothing here yet')).toBeNull();
  });

  it('R-18 is a table, not a grid; headers are named by their text, never a raw column id', () => {
    const moreColumns = [
      ...columns,
      // No header at all: the kit draws the label as the visible header text.
      { id: 'principal', accessorKey: 'title' },
      // A header drawn by a function (screen-reader text only): its meta.label.
      { id: 'received', accessorKey: 'detected', header: () => <span className="sr-only">Received on</span>, meta: { label: 'Received on' } }
    ];
    renderTable({ columns: moreColumns, bulkActions: [{ label: 'Export', onSelect: vi.fn() }] });
    expect(screen.queryByRole('grid')).toBeNull();
    expect(screen.getByRole('table').hasAttribute('aria-multiselectable')).toBe(false);
    const headers = screen.getAllByRole('columnheader');
    const names = headers.map((cell) => cell.getAttribute('aria-label'));
    expect(names).toEqual(['Select', 'ID', 'Title', 'Application', 'Severity', 'Records', 'Detected', 'Status', 'Principal', 'Received on', 'Actions']);
    // The name is what is on screen (or read to a screen reader), never the raw id.
    const principalHeader = headers[names.indexOf('Principal')];
    expect(principalHeader.textContent.trim()).toBe('Principal');
    // The rows keep their keyboard model (DataTable.selection.test.jsx): one tab stop.
    expect(rowElement('INC-1').tabIndex).toBe(0);
    expect(rowElement('INC-2').tabIndex).toBe(-1);
  });

  it('shows the empty state with its action', async () => {
    const user = userEvent.setup();
    const create = vi.fn();
    renderTable({ data: [], emptyState: { title: 'No consent screens yet', description: 'Start from a template or a blank screen.', action: { label: 'New consent screen', onSelect: create } } });
    expect(screen.getByText('No consent screens yet')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'New consent screen' }));
    expect(create).toHaveBeenCalled();
  });

  it('shows the error state with Retry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    renderTable({ data: [], error: new Error('Network Error'), onRetry });
    const alert = screen.getByRole('alert');
    expect(within(alert).getByText('This list did not load')).toBeTruthy();
    expect(within(alert).getByText('Network Error')).toBeTruthy();
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('DataTable virtualisation', () => {
  it('TC-TABLE-04 1,000 rows render through the virtualiser, not all at once', () => {
    // jsdom has no layout; give the scroll container the size of a typical pane.
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1024);
    renderTable({ data: manyRows(1000) });
    const rendered = renderedRowIds().length;
    expect(rendered).toBeGreaterThan(0);
    expect(rendered).toBeLessThan(80);
    expect(screen.getByText('1,000 rows')).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
  });

  it('TC-TABLE-04 up to 200 rows are paginated instead', () => {
    renderTable({ data: manyRows(200) });
    expect(renderedRowIds()).toHaveLength(25);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeTruthy();
  });
});

describe('DataTable server-filtered mode', () => {
  it('calls onQueryChange on open and on change, and does not filter locally', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    renderTable({ mode: 'server-filters', onQueryChange });
    expect(onQueryChange).toHaveBeenCalledWith({ search: '', filters: {}, sort: [] });

    await user.type(screen.getByRole('searchbox'), 'zzqx');
    await waitFor(() => expect(onQueryChange).toHaveBeenLastCalledWith({ search: 'zzqx', filters: {}, sort: [] }));
    expect(renderedRowIds()).toHaveLength(4);
  });
});

describe('R-15 server filters and default filters', () => {
  const serverColumns = columns.map((column) => (column.accessorKey === 'status'
    ? { ...column, meta: { filter: { type: 'single', server: true, options: [{ value: 'open', label: 'Open' }, { value: 'resolved', label: 'Resolved' }] } } }
    : column));

  it('reports the server filters on open (the default chip) and does not filter those rows again', async () => {
    const user = userEvent.setup();
    const onServerFiltersChange = vi.fn();
    renderTable({ columns: serverColumns, defaultFilters: { status: 'open' }, onServerFiltersChange });
    expect(onServerFiltersChange).toHaveBeenCalledTimes(1);
    expect(onServerFiltersChange).toHaveBeenLastCalledWith({ status: 'open' });
    // The chip is shown, the plain link stays plain, and the rows are the server's (all four).
    expect(document.querySelector('[data-filter-chip="status"]').textContent).toContain('Open');
    expect(currentLocation().search).toBe('');
    expect(renderedRowIds()).toHaveLength(4);

    // Removing the default chip asks for every status, and stays removed.
    await user.click(screen.getByRole('button', { name: 'Remove Status filter' }));
    await waitFor(() => expect(onServerFiltersChange).toHaveBeenLastCalledWith({}));
    expect(document.querySelector('[data-filter-chip="status"]')).toBeNull();
  });

  it('a link with table state does not get the default', () => {
    const onServerFiltersChange = vi.fn();
    renderTable({ columns: serverColumns, defaultFilters: { status: 'open' }, onServerFiltersChange }, { route: '/incidents?q=pan' });
    expect(onServerFiltersChange).toHaveBeenLastCalledWith({});
  });
});

describe('DataTable grouping', () => {
  it('groups rows with counts and collapses a group', async () => {
    const user = userEvent.setup();
    renderTable({ groupBy: 'application' });
    const paymentsGroup = screen.getByRole('button', { name: /Payments\s*2/ });
    expect(paymentsGroup.getAttribute('aria-expanded')).toBe('true');
    expect(renderedRowIds()).toEqual(['INC-1', 'INC-3', 'INC-2', 'INC-4']);
    await user.click(paymentsGroup);
    expect(renderedRowIds()).toEqual(['INC-2', 'INC-4']);
    expect(screen.getByRole('button', { name: /Lending\s*1/ })).toBeTruthy();
  });

  it('uses renderGroupHeader for the label', () => {
    renderTable({ groupBy: (row) => row.status, renderGroupHeader: (group) => `Status ${group.key}` });
    expect(screen.getByRole('button', { name: /Status open\s*3/ })).toBeTruthy();
    expect(incidents).toHaveLength(4);
  });
});
