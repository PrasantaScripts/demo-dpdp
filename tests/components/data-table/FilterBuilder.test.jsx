import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React, { useState } from 'react';
import { screen, cleanup, within, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterEditor, FilterEditorPanel } from '../../../src/components/data-table/FilterEditorPanel.jsx';
import { renderTable, renderedRowIds, currentSearchParams, TABLE_ID } from './renderTable.jsx';

vi.mock('../../../src/components/primitives/popover.jsx', () => import('../../support/simplePopover.jsx'));
vi.mock('../../../src/components/primitives/dropdown-menu.jsx', () => import('../../support/simpleDropdownMenu.jsx'));
vi.mock('../../../src/components/primitives/sonner.jsx', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }), Toaster: () => null }));

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

function filterPanel() {
  return screen.getByRole('dialog');
}

async function openField(user, label) {
  await user.click(screen.getByRole('button', { name: 'Add filter' }));
  await user.click(within(screen.getByRole('group', { name: 'Filter by' })).getByRole('button', { name: new RegExp(`^${label}`) }));
}

describe('FilterBuilder in the table (TC-FILTER-01)', () => {
  it('TC-FILTER-01 multi-select with counts → chip → ✕ removes it', async () => {
    const user = userEvent.setup();
    renderTable();
    await openField(user, 'Severity');

    const form = within(filterPanel()).getByRole('form', { name: 'Severity filter' });
    const highRow = within(form).getByRole('checkbox', { name: 'High' }).closest('label');
    expect(highRow.textContent).toContain('1');

    await user.click(within(form).getByRole('checkbox', { name: 'High' }));
    await user.click(within(form).getByRole('checkbox', { name: 'Critical' }));
    await user.click(within(form).getByRole('button', { name: 'Apply' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(renderedRowIds()).toEqual(['INC-1', 'INC-2']);
    expect(currentSearchParams().get('f.severity')).toBe('in:high|critical');
    expect(screen.getByRole('button', { name: /Severity:\s*High, Critical/ })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Remove Severity filter' }));
    expect(renderedRowIds()).toHaveLength(4);
    expect(currentSearchParams().has('f.severity')).toBe(false);
  });

  it('TC-FILTER-01 the multi-select has its own search', async () => {
    const user = userEvent.setup();
    renderTable();
    await openField(user, 'Severity');
    await user.type(screen.getByRole('searchbox', { name: 'Search severity options' }), 'cri');
    const checkboxes = within(screen.getByRole('form', { name: 'Severity filter' })).getAllByRole('checkbox');
    expect(checkboxes.map((box) => box.getAttribute('aria-label'))).toEqual(['Critical']);
  });

  it('TC-FILTER-01 single choice (radio), number range and boolean', async () => {
    const user = userEvent.setup();
    const columns = [
      { accessorKey: 'id', header: 'ID' },
      { accessorKey: 'application', header: 'Application', meta: { filter: { type: 'single' } } },
      { accessorKey: 'records', header: 'Records', meta: { filter: { type: 'range' } } },
      { accessorKey: 'archived', header: 'Archived', meta: { filter: { type: 'boolean' } } }
    ];
    const data = [
      { id: 'A', application: 'Payments', records: 5, archived: false },
      { id: 'B', application: 'Payments', records: 500, archived: true },
      { id: 'C', application: 'Lending', records: 50, archived: false }
    ];
    renderTable({ columns, data });

    await openField(user, 'Application');
    await user.click(screen.getByRole('radio', { name: 'Payments' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(renderedRowIds()).toEqual(['A', 'B']);

    await openField(user, 'Records');
    await user.type(screen.getByRole('spinbutton', { name: 'Minimum' }), '10');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(renderedRowIds()).toEqual(['B']);
    expect(currentSearchParams().get('f.records')).toBe('between:10|');

    await user.click(screen.getByRole('button', { name: 'Remove Application filter' }));
    expect(renderedRowIds()).toEqual(['B', 'C']);

    await openField(user, 'Archived');
    await user.click(screen.getByRole('radio', { name: 'No' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(renderedRowIds()).toEqual(['C']);

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(renderedRowIds()).toEqual(['A', 'B', 'C']);
    expect(screen.queryByRole('group', { name: 'Applied filters' })).toBeNull();
  });

  it('TC-FILTER-01 date range presets are relative to now', async () => {
    const user = userEvent.setup();
    renderTable();
    await openField(user, 'Detected');
    await user.click(screen.getByRole('radio', { name: 'Last 30 days' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    // now = 18 Nov 2026: 17 Nov, 25 Oct and 1 Nov are inside, 1 Aug is not.
    expect(renderedRowIds()).toEqual(['INC-1', 'INC-2', 'INC-4']);
    expect(currentSearchParams().get('f.detected')).toBe('preset:last30');
    expect(screen.getByRole('button', { name: /Detected:\s*Last 30 days/ })).toBeTruthy();
  });

  it('a chip reopens its field in the popover', async () => {
    const user = userEvent.setup();
    renderTable({}, { route: '/incidents?f.application=eq:Payments' });
    await user.click(screen.getByRole('button', { name: /Application:\s*Payments/ }));
    expect(screen.getByRole('form', { name: 'Application filter' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Payments' }).getAttribute('aria-checked')).toBe('true');
  });
});

describe('Filter editors', () => {
  const rangeColumn = { id: 'records', meta: { label: 'Amount', filter: { type: 'range', prefix: '₹' } } };

  it('the range editor refuses a minimum above the maximum', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<FilterEditorPanel column={rangeColumn} appliedValue={null} options={[]} showCounts={false} onApply={onApply} />);
    expect(screen.getByText('Amount between')).toBeTruthy();
    await user.type(screen.getByRole('spinbutton', { name: 'Minimum' }), '50');
    await user.type(screen.getByRole('spinbutton', { name: 'Maximum' }), '10');
    expect(screen.getByText('The minimum is more than the maximum.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply' }).disabled).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onApply).toHaveBeenCalledWith('records', null, { close: false });
    expect(screen.getByRole('spinbutton', { name: 'Minimum' }).value).toBe('');
  });

  it('the date editor picks a custom range on the calendar', async () => {
    const user = userEvent.setup();
    const dateColumn = { id: 'detected', meta: { label: 'Detected', filter: { type: 'date' } } };
    let latest = null;
    function Harness() {
      const [value, setValue] = useState({ from: '2026-03-10', to: null });
      latest = value;
      return <FilterEditor column={dateColumn} value={value} onChange={setValue} options={[]} showCounts={false} />;
    }
    render(<Harness />);
    expect(screen.getByRole('radio', { name: 'Custom range' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('March 2026')).toBeTruthy();
    const grid = screen.getByRole('grid');
    await user.click(within(grid).getByRole('gridcell', { name: '20' }));
    expect(latest).toEqual({ from: '2026-03-10', to: '2026-03-20' });
    expect(screen.getByText('10 Mar 2026 – 20 Mar 2026')).toBeTruthy();
    // Range ends are solid primary, the days between sit on the 15% band; nothing is rounded.
    expect(within(grid).getByRole('gridcell', { name: '10' }).className).toContain('aria-selected:bg-primary');
    expect(within(grid).getByRole('gridcell', { name: '15' }).getAttribute('aria-selected')).toBe('true');
    expect(within(grid).getByRole('gridcell', { name: '15' }).parentElement.className).toContain('bg-primary/15');
    expect(grid.closest('.rdp').querySelector('[class*="rounded"]')).toBeNull();

    await user.click(screen.getByRole('radio', { name: 'This quarter' }));
    expect(latest).toEqual({ preset: 'thisQuarter' });
    expect(screen.queryByRole('grid')).toBeNull();
  });
});

describe('Saved views (TC-FILTER-04, component level)', () => {
  it('TC-FILTER-04 saves the current view, applies it, sets it as default and deletes it', async () => {
    const user = userEvent.setup();
    const { unmount } = renderTable({}, { route: '/incidents?f.severity=in:high&sort=-records' });

    await user.click(screen.getByRole('button', { name: 'Saved views' }));
    await user.click(screen.getByRole('menuitem', { name: /Save current view/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Save view' });
    await user.type(within(dialog).getByLabelText('Name'), 'High only');
    await user.click(within(dialog).getByRole('button', { name: 'Save view' }));

    const stored = JSON.parse(window.localStorage.getItem(`dpdp.views.${TABLE_ID}.u1`));
    expect(stored.views).toHaveLength(1);
    expect(stored.views[0]).toMatchObject({ name: 'High only', state: { filters: { severity: ['high'] }, sort: [{ id: 'records', desc: true }] } });
    expect(screen.getByRole('button', { name: 'Saved views: High only' })).toBeTruthy();

    // Set as default, then open the table fresh without URL state: the default applies.
    await user.click(screen.getByRole('button', { name: 'Saved views: High only' }));
    await user.click(screen.getByRole('menuitem', { name: 'Set as default' }));
    unmount();
    renderTable();
    expect(renderedRowIds()).toEqual(['INC-1']);
    expect(currentSearchParams().get('f.severity')).toBe('in:high');

    // A link always wins over the default view.
    cleanup();
    renderTable({}, { route: '/incidents?q=pan' });
    expect(renderedRowIds()).toEqual(['INC-2']);

    // Delete it.
    cleanup();
    renderTable();
    await user.click(screen.getByRole('button', { name: 'Saved views: High only' }));
    await user.click(screen.getByRole('menuitem', { name: 'Delete view' }));
    expect(JSON.parse(window.localStorage.getItem(`dpdp.views.${TABLE_ID}.u1`))).toEqual({ views: [], defaultViewId: null });
    expect(screen.getByRole('button', { name: 'Saved views' })).toBeTruthy();
  });
});
