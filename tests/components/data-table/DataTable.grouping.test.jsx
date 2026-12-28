// TC-GROUP-01 (owner decision Q10): grouping in the DataTable kit keeps the
// rows with no value as the last group, and leaves selection, bulk ticks,
// keyboard row moves and virtualisation working.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { screen, within, cleanup, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildDisplayItems } from '../../../src/components/data-table/grouping.js';
import { renderTable, renderedRowIds, rowElement, incidents } from './renderTable.jsx';

vi.mock('../../../src/components/primitives/popover.jsx', () => import('../../support/simplePopover.jsx'));
vi.mock('../../../src/components/primitives/dropdown-menu.jsx', () => import('../../support/simpleDropdownMenu.jsx'));

afterEach(cleanup);

// INC-3 has no clause, so it belongs to the last group.
const withClauses = incidents.map((incident, index) => ({ ...incident, clause: ['S.6(1)', 'S.8(5)', '', 'S.6(1)'][index] }));

function groupHeaders() {
  return [...document.querySelectorAll('tr[data-group-row]')].map((row) => row.textContent);
}

describe('DataTable grouping', () => {
  it('TC-GROUP-01 groups in first-seen order, the group with no value last under its own label', () => {
    const rows = [
      { id: 'a', original: { clause: '' } },
      { id: 'b', original: { clause: 'S.8(5)' } },
      { id: 'c', original: { clause: 'S.6(1)' } },
      { id: 'd', original: { clause: 'S.8(5)' } }
    ];
    const items = buildDisplayItems(rows, (record) => record.clause, [], new Set(), 'No clause');
    expect(items.filter((item) => item.kind === 'group').map((item) => `${item.label} ${item.count}`)).toEqual(['S.8(5) 2', 'S.6(1) 1', 'No clause 1']);
    expect(items.filter((item) => item.kind === 'row').map((item) => item.row.id)).toEqual(['b', 'd', 'c', 'a']);
  });

  it('TC-GROUP-01 grouped rows can be ticked, selected and moved through with the keyboard, headers skipped', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderTable({
      data: withClauses,
      groupBy: (record) => record.clause,
      emptyGroupLabel: 'No clause',
      onSelect,
      bulkActions: [{ label: 'Resolve', onSelect: vi.fn() }]
    });
    expect(groupHeaders()).toEqual(['S.6(1)2', 'S.8(5)1', 'No clause1']);
    expect(renderedRowIds()).toEqual(['INC-1', 'INC-4', 'INC-2', 'INC-3']);

    await user.click(screen.getByRole('checkbox', { name: 'Select row INC-4' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select row INC-3' }));
    expect(within(screen.getByRole('region', { name: 'Bulk actions' })).getByText('2 selected')).toBeTruthy();

    // ↓ from INC-4 goes to INC-2 across the "S.8(5)" header.
    const start = rowElement('INC-4');
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowDown' });
    expect(onSelect).toHaveBeenLastCalledWith(withClauses[1]);
    fireEvent.keyDown(rowElement('INC-2'), { key: 'ArrowDown' });
    expect(onSelect).toHaveBeenLastCalledWith(withClauses[2]);
  });

  it('TC-GROUP-01 a long grouped list is still virtualised', () => {
    const many = [];
    for (let index = 0; index < 400; index += 1) {
      many.push({ ...incidents[0], id: `INC-${1000 + index}`, clause: index % 2 === 0 ? 'S.6(1)' : '' });
    }
    renderTable({ data: many, groupBy: (record) => record.clause, emptyGroupLabel: 'No clause' });
    // Far fewer rows in the DOM than in the list (jsdom has no layout, so the
    // virtualiser may draw none at all); the browser case is TC-TABLE-04.
    expect(renderedRowIds().length).toBeLessThan(80);
    // Every item is counted: 400 rows, 2 group headers and the header row.
    expect(document.querySelector('table').getAttribute('aria-rowcount')).toBe(String(400 + 2 + 1));
  });
});
