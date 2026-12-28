import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React, { useState } from 'react';
import { screen, cleanup, within, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { UserPlus } from 'lucide-react';
import { DataTable } from '../../../src/components/data-table/index.js';
import {
  renderTable, renderedRowIds, rowElement, currentSearchParams, incidents, columns, makeStore, TABLE_ID, FIXED_NOW
} from './renderTable.jsx';

const { toastMock } = vi.hoisted(() => {
  const mock = Object.assign(vi.fn(), { error: vi.fn() });
  return { toastMock: mock };
});

vi.mock('../../../src/components/primitives/popover.jsx', () => import('../../support/simplePopover.jsx'));
vi.mock('../../../src/components/primitives/dropdown-menu.jsx', () => import('../../support/simpleDropdownMenu.jsx'));
vi.mock('../../../src/components/primitives/sonner.jsx', () => ({ toast: toastMock, Toaster: () => null }));

beforeEach(() => {
  window.localStorage.clear();
  toastMock.mockClear();
  toastMock.error.mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DataTable row selection and bulk actions', () => {
  it('TC-TABLE-05 the bulk bar lists only the actions passed in', async () => {
    const user = userEvent.setup();
    const markResolved = vi.fn();
    renderTable({ bulkActions: [{ label: 'Mark resolved', onSelect: markResolved }] });
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();

    await user.click(screen.getByRole('checkbox', { name: 'Select row INC-1' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select row INC-4' }));
    const bar = screen.getByRole('region', { name: 'Bulk actions' });
    expect(within(bar).getByText('2 selected')).toBeTruthy();
    const buttonNames = within(bar).getAllByRole('button').map((button) => button.textContent.trim());
    expect(buttonNames).toEqual(['Mark resolved', 'Clear selection']);

    await user.click(within(bar).getByRole('button', { name: 'Mark resolved' }));
    // The action also gets clearSelection, to untick the rows once it is done (useBulkAction).
    expect(markResolved).toHaveBeenCalledWith([incidents[0], incidents[3]], { clearSelection: expect.any(Function) });

    await user.click(screen.getByRole('checkbox', { name: 'Select all rows' }));
    expect(within(bar).getByText('4 selected')).toBeTruthy();
    await user.click(within(bar).getByRole('button', { name: 'Clear selection' }));
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
  });

  it('TC-TABLE-05 a table without bulk actions has no checkboxes', () => {
    renderTable();
    expect(screen.queryByRole('checkbox', { name: 'Select all rows' })).toBeNull();
  });

  it('ticking a checkbox does not select the row for the detail pane', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderTable({ bulkActions: [{ label: 'Export', onSelect: vi.fn() }], onSelect });
    await user.click(screen.getByRole('checkbox', { name: 'Select row INC-2' }));
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('DataTable row actions', () => {
  it('TC-TABLE-06 the row menu has the passed actions plus Copy ID and Copy link', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', { value: { writeText }, configurable: true });
    const assign = vi.fn();
    const archive = vi.fn();
    renderTable({
      rowActions: (row) => [
        { label: 'Archive', destructive: true, onSelect: () => archive(row) },
        { label: 'Assign', icon: UserPlus, onSelect: () => assign(row) }
      ]
    }, { route: '/incidents?view=open' });

    await user.click(screen.getByRole('button', { name: 'Actions for INC-1' }));
    const menu = screen.getByRole('menu');
    // Destructive actions go last, after Copy ID and Copy link.
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent.trim())).toEqual(['Assign', 'Copy ID', 'Copy link', 'Archive']);

    await user.click(within(menu).getByRole('menuitem', { name: 'Copy ID' }));
    expect(writeText).toHaveBeenCalledWith('INC-1');
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith('Copied'));

    await user.click(screen.getByRole('button', { name: 'Actions for INC-3' }));
    await user.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Copy link' }));
    const link = writeText.mock.calls[1][0];
    expect(link.startsWith(`${window.location.origin}/incidents?`)).toBe(true);
    expect(new URL(link).searchParams.get('sel')).toBe('INC-3');
    expect(new URL(link).searchParams.get('view')).toBe('open');

    await user.click(screen.getByRole('button', { name: 'Actions for INC-2' }));
    await user.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Assign' }));
    expect(assign).toHaveBeenCalledWith(incidents[1]);
  });

  it('TC-TABLE-06 tells the user when the clipboard is blocked', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) }, configurable: true });
    renderTable();
    await user.click(screen.getByRole('button', { name: 'Actions for INC-1' }));
    await user.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Copy ID' }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
  });
});

describe('DataTable keyboard', () => {
  it('↑ / ↓ move focus and selection with a roving tabindex; Enter opens', async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    const onSelect = vi.fn();
    const onOpen = vi.fn();
    renderTable({ onSelect, onOpen });

    // Before anything is focused the first row is the one tab stop.
    expect(rowElement('INC-1').tabIndex).toBe(0);
    expect(rowElement('INC-2').tabIndex).toBe(-1);

    await user.click(within(rowElement('INC-1')).getByText('Aadhaar number in logs'));
    expect(onSelect).toHaveBeenLastCalledWith(incidents[0]);
    expect(rowElement('INC-1').getAttribute('aria-selected')).toBe('true');
    expect(currentSearchParams().get('sel')).toBe('INC-1');

    rowElement('INC-1').focus();
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(rowElement('INC-2'));
    expect(rowElement('INC-2').tabIndex).toBe(0);
    expect(rowElement('INC-1').tabIndex).toBe(-1);
    expect(rowElement('INC-2').getAttribute('aria-selected')).toBe('true');
    expect(onSelect).toHaveBeenLastCalledWith(incidents[1]);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });

    await user.keyboard('{End}');
    expect(document.activeElement).toBe(rowElement('INC-4'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(rowElement('INC-4'));
    await user.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(rowElement('INC-3'));

    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledWith(incidents[2]);
  });

  it('selectionFollowsFocus={false} moves focus without selecting', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderTable({ onSelect, selectionFollowsFocus: false });
    rowElement('INC-1').focus();
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(rowElement('INC-2'));
    expect(onSelect).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith(incidents[1]);
  });

  it('Space ticks the focused row when the table has bulk actions', async () => {
    const user = userEvent.setup();
    renderTable({ bulkActions: [{ label: 'Export', onSelect: vi.fn() }] });
    rowElement('INC-2').focus();
    await user.keyboard(' ');
    expect(within(screen.getByRole('region', { name: 'Bulk actions' })).getByText('1 selected')).toBeTruthy();
  });
});

describe('DataTable deep links', () => {
  it('TC-FILTER-03 filters, sort and the selected row are restored from the URL', () => {
    const onSelect = vi.fn();
    renderTable({ onSelect }, { route: '/incidents?f.severity=in:high|critical&sort=-records&sel=INC-2' });

    expect(renderedRowIds()).toEqual(['INC-1', 'INC-2']);
    const recordsHeader = screen.getAllByRole('columnheader').find((cell) => cell.textContent.startsWith('Records'));
    expect(recordsHeader.getAttribute('aria-sort')).toBe('descending');
    expect(screen.getByRole('button', { name: /Severity:\s*High, Critical/ })).toBeTruthy();
    expect(rowElement('INC-2').getAttribute('aria-selected')).toBe('true');
    expect(rowElement('INC-2').tabIndex).toBe(0);
    expect(onSelect).toHaveBeenCalledWith(incidents[1]);
  });

  it('TC-FILTER-03 opens the page that holds the linked row', () => {
    const data = [];
    for (let index = 1; index <= 60; index += 1) data.push({ ...incidents[0], id: `R-${index}` });
    renderTable({ data }, { route: '/incidents?sel=R-55' });
    expect(screen.getByText('51–60 of 60')).toBeTruthy();
    expect(rowElement('R-55').getAttribute('aria-selected')).toBe('true');
  });

  it('TC-FILTER-03 a controlled table (ListDetailLayout) receives the linked row and mirrors its selection to ?sel=', async () => {
    const user = userEvent.setup();
    let latestSelected = null;
    function Screen() {
      const [selectedId, setSelectedId] = useState(null);
      latestSelected = selectedId;
      return (
        <DataTable id={TABLE_ID} columns={columns} data={incidents} now={FIXED_NOW} selectedId={selectedId} onSelect={(row) => setSelectedId(row.id)} />
      );
    }
    render(
      <Provider store={makeStore()}>
        <MemoryRouter initialEntries={['/incidents?sel=INC-3']}>
          <Screen />
        </MemoryRouter>
      </Provider>
    );
    await waitFor(() => expect(latestSelected).toBe('INC-3'));
    expect(rowElement('INC-3').getAttribute('aria-selected')).toBe('true');

    await user.click(within(rowElement('INC-4')).getByText('Address in analytics'));
    expect(latestSelected).toBe('INC-4');
    expect(rowElement('INC-4').getAttribute('aria-selected')).toBe('true');
    expect(rowElement('INC-3').getAttribute('aria-selected')).toBe('false');
  });

  it('TC-FILTER-03 namespaced tables keep their state apart', async () => {
    const user = userEvent.setup();
    renderTable({ urlNamespace: true }, { route: '/incidents?q=pan&test.incidents.q=aadhaar' });
    expect(renderedRowIds()).toEqual(['INC-1']);
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(currentSearchParams().get('q')).toBe('pan');
    expect(currentSearchParams().has('test.incidents.q')).toBe(false);
  });
});
