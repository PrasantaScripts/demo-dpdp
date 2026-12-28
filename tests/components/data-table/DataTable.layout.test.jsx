import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { screen, cleanup, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderTable, renderedRowIds, rowElement, currentSearchParams, TABLE_ID } from './renderTable.jsx';

vi.mock('../../../src/components/primitives/popover.jsx', () => import('../../support/simplePopover.jsx'));
vi.mock('../../../src/components/primitives/dropdown-menu.jsx', () => import('../../support/simpleDropdownMenu.jsx'));
vi.mock('../../../src/components/primitives/sonner.jsx', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }), Toaster: () => null }));

const PREFS_KEY = `dpdp.table.${TABLE_ID}.u1`;

function storedPrefs() {
  return JSON.parse(window.localStorage.getItem(PREFS_KEY) || '{}');
}

function headerCell(name) {
  return screen.getAllByRole('columnheader').find((cell) => cell.textContent.trim().startsWith(name));
}

function headerLabels() {
  const labels = [];
  for (const cell of screen.getAllByRole('columnheader')) {
    const text = cell.textContent.trim();
    if (text && text !== 'Actions') labels.push(text.replace(/\d+$/, ''));
  }
  return labels;
}

function manyRows(count) {
  const rows = [];
  for (let index = 1; index <= count; index += 1) {
    rows.push({ id: `R-${index}`, title: `Row ${index}`, application: 'Payments', severity: 'low', records: index, detected: '2026-11-01', status: 'open' });
  }
  return rows;
}

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe('DataTable sorting', () => {
  it('TC-TABLE-01 sorts by a column, Shift-click adds a second key, and both show an indicator', async () => {
    const user = userEvent.setup();
    renderTable();

    await user.click(within(headerCell('Application')).getByRole('button'));
    expect(headerCell('Application').getAttribute('aria-sort')).toBe('ascending');
    expect(renderedRowIds()).toEqual(['INC-2', 'INC-1', 'INC-3', 'INC-4']);

    // Shift-click: numbers sort high to low first, inside each application.
    fireEvent.click(within(headerCell('Records')).getByRole('button'), { shiftKey: true });
    expect(headerCell('Records').getAttribute('aria-sort')).toBe('descending');
    expect(headerCell('Application').getAttribute('aria-sort')).toBe('ascending');
    expect(headerCell('Application').querySelector('[data-sort-indicator="asc"]')).toBeTruthy();
    expect(headerCell('Records').querySelector('[data-sort-indicator="desc"]').textContent).toBe('2');
    expect(renderedRowIds()).toEqual(['INC-2', 'INC-1', 'INC-3', 'INC-4']);
    expect(currentSearchParams().get('sort')).toBe('application,-records');

    // A plain click replaces the multi-sort with one key.
    await user.click(within(headerCell('Title')).getByRole('button'));
    expect(headerCell('Application').getAttribute('aria-sort')).toBeNull();
    expect(headerCell('Records').getAttribute('aria-sort')).toBeNull();
    expect(currentSearchParams().get('sort')).toBe('title');
    expect(renderedRowIds()).toEqual(['INC-1', 'INC-4', 'INC-2', 'INC-3']);
  });

  it('TC-TABLE-01 a column with meta.sortable false has no sort button', () => {
    const columns = [
      { accessorKey: 'id', header: 'ID' },
      { accessorKey: 'title', header: 'Title', meta: { sortable: false } }
    ];
    renderTable({ columns });
    expect(within(headerCell('Title')).queryByRole('button')).toBeNull();
    expect(within(headerCell('ID')).getByRole('button')).toBeTruthy();
  });
});

describe('DataTable density and page size', () => {
  it('TC-TABLE-03 density and page size are remembered per table and user', async () => {
    const user = userEvent.setup();
    const { unmount } = renderTable({ data: manyRows(60) });
    expect(screen.getByText('1–25 of 60')).toBeTruthy();
    expect(rowElement('R-1').className).toContain('h-11');

    await user.click(screen.getByRole('radio', { name: 'Compact rows' }));
    expect(rowElement('R-1').className).toContain('h-9');
    expect(document.querySelector('[data-density]').getAttribute('data-density')).toBe('compact');

    await user.click(within(screen.getByRole('radiogroup', { name: 'Rows per page' })).getByRole('radio', { name: '50' }));
    expect(screen.getByText('1–50 of 60')).toBeTruthy();
    expect(renderedRowIds()).toHaveLength(50);
    expect(storedPrefs()).toMatchObject({ density: 'compact', pageSize: 50 });

    // Reload: a fresh table at a URL without size= still uses the remembered values.
    unmount();
    renderTable({ data: manyRows(60) });
    expect(screen.getByText('1–50 of 60')).toBeTruthy();
    expect(rowElement('R-1').className).toContain('h-9');

    // Another user has their own preferences.
    cleanup();
    renderTable({ data: manyRows(60) }, { userId: 'u2' });
    expect(screen.getByText('1–25 of 60')).toBeTruthy();
  });

  it('pages forward and back and writes page= to the URL', async () => {
    const user = userEvent.setup();
    renderTable({ data: manyRows(60) });
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('26–50 of 60')).toBeTruthy();
    expect(renderedRowIds()[0]).toBe('R-26');
    expect(currentSearchParams().get('page')).toBe('2');
    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(currentSearchParams().has('page')).toBe(false);
  });
});

describe('DataTable columns menu', () => {
  it('TC-TABLE-02 hides and reorders columns, and remembers it', async () => {
    const user = userEvent.setup();
    const { unmount } = renderTable();
    await user.click(screen.getByRole('button', { name: 'Columns' }));
    expect(screen.getByRole('checkbox', { name: 'Show ID' }).hasAttribute('disabled')).toBe(true);

    await user.click(screen.getByRole('checkbox', { name: 'Show Status' }));
    expect(headerLabels()).not.toContain('Status');

    await user.click(screen.getByRole('button', { name: 'Move Title up' }));
    expect(headerLabels().slice(0, 2)).toEqual(['Title', 'ID']);
    expect(storedPrefs().columnOrder.slice(0, 2)).toEqual(['title', 'id']);
    expect(storedPrefs().columnVisibility).toEqual({ status: false });

    unmount();
    renderTable();
    expect(headerLabels().slice(0, 2)).toEqual(['Title', 'ID']);
    expect(headerLabels()).not.toContain('Status');

    await user.click(screen.getByRole('button', { name: 'Columns' }));
    await user.click(screen.getByRole('button', { name: 'Reset columns' }));
    expect(headerLabels()[0]).toBe('ID');
    expect(headerLabels()).toContain('Status');
  });

  it('TC-TABLE-02 pins the first column by default and can unpin it', async () => {
    const user = userEvent.setup();
    renderTable();
    expect(headerCell('ID').style.position).toBe('sticky');
    expect(headerCell('Title').style.position).toBe('');
    await user.click(screen.getByRole('button', { name: 'Columns' }));
    await user.click(screen.getByRole('checkbox', { name: 'Pin first column' }));
    expect(headerCell('ID').style.position).toBe('');
    expect(storedPrefs().pinFirstColumn).toBe(false);
  });

  it('TC-TABLE-02 resizes a column from the keyboard and remembers the width', async () => {
    const user = userEvent.setup();
    renderTable();
    const handle = screen.getByRole('separator', { name: 'Resize Title column' });
    expect(handle.getAttribute('aria-valuenow')).toBe('260');
    handle.focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(headerCell('Title').style.width).toBe('292px');
    expect(storedPrefs().columnSizing).toEqual({ title: 292 });
  });
});

describe('DataTable compact view settings (review R-17)', () => {
  it('a short list opted in shows one "View" button holding saved views, columns and density', async () => {
    const user = userEvent.setup();
    renderTable({ compactSettings: true });
    expect(screen.queryByRole('button', { name: 'Columns' })).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: 'Row density' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'View' }));
    const panel = screen.getByRole('dialog', { name: 'View settings' });
    expect(within(panel).getByRole('button', { name: 'Columns' })).toBeTruthy();
    expect(within(panel).getByRole('button', { name: /^Saved views/ })).toBeTruthy();
    expect(within(panel).getByRole('radiogroup', { name: 'Row density' })).toBeTruthy();
  });

  it('keeps the three controls in the toolbar past 10 rows, or when not opted in', () => {
    const rows = [];
    for (let index = 0; index < 11; index += 1) rows.push({ id: `R-${index}`, title: `Row ${index}`, status: 'open' });
    const { unmount } = renderTable({ compactSettings: true, data: rows });
    expect(screen.getByRole('button', { name: 'Columns' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'View' })).toBeNull();
    unmount();
    renderTable();
    expect(screen.getByRole('button', { name: 'Columns' })).toBeTruthy();
  });
});
