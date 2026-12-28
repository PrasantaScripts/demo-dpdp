// C6 (2026-12-09): the Consent screens list decided which screen stands for
// each group by filtering and sorting the whole list again for every screen,
// then once more for each row's members: n² work on every change to the list.
import { describe, it, expect } from 'vitest';
import { WIDGET_LABELS, listRows } from '../../src/features/consent/designer/screenModel.js';

// Counts every read of `group_id`, so the test sees how often the list looks
// at the grouping, whatever the code that looks at it.
function countGroupReads(screen, counter) {
  let value = screen.group_id;
  Object.defineProperty(screen, 'group_id', {
    enumerable: true,
    configurable: true,
    get() {
      counter.reads += 1;
      return value;
    },
    set(next) { value = next; }
  });
  return screen;
}

function screen(rowKey, widget, groupId) {
  return { id: rowKey, rowKey, widget, group_id: groupId, status: 'draft', name: rowKey };
}

describe('Consent screens list — one row per group', () => {
  it('T-PERF-22 builds the rows looking at each screen a few times, not once per pair of screens', () => {
    const counter = { reads: 0 };
    const screens = [];
    // 100 groups of both widget types (a banner and its preference centre,
    // 2026-12-22), saved in the reverse of widget order, and 50 screens on
    // their own in between.
    for (let group = 0; group < 100; group += 1) {
      for (const widget of [WIDGET_LABELS[1], WIDGET_LABELS[0]]) {
        screens.push(countGroupReads(screen(`g${group}-${widget}`, widget, `group-${group}`), counter));
      }
      if (group % 2 === 0) screens.push(countGroupReads(screen(`single-${group}`, WIDGET_LABELS[0], null), counter));
    }

    const rows = listRows(screens);

    expect(counter.reads).toBeLessThanOrEqual(5 * screens.length);
    expect(rows).toHaveLength(150);
    // A group is listed once, by its first screen in widget order, with all its screens.
    const firstGroup = rows[0];
    expect(firstGroup.screen.rowKey).toBe(`g0-${WIDGET_LABELS[0]}`);
    expect(firstGroup.members.map((member) => member.widget)).toEqual(WIDGET_LABELS);
    // A screen on its own stands for itself, in the list's order.
    expect(rows[1].screen.rowKey).toBe('single-0');
    expect(rows[1].members).toEqual([rows[1].screen]);
  });

  it('T-PERF-22b an archived screen is never a group member, and a group of only archived screens has no row', () => {
    const screens = [
      { ...screen('a-modal', WIDGET_LABELS[0], 'group-a'), status: 'archived' },
      screen('a-form', WIDGET_LABELS[1], 'group-a'),
      { ...screen('b-modal', WIDGET_LABELS[0], 'group-b'), status: 'archived' }
    ];
    const rows = listRows(screens);
    expect(rows.map((row) => row.screen.rowKey)).toEqual(['a-form']);
    expect(rows[0].members.map((member) => member.rowKey)).toEqual(['a-form']);
  });
});
