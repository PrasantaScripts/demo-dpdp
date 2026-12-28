import React, { useState } from 'react';
import { Button } from '@/components/primitives/button.jsx';
import { isFilterActive } from './filterFns.js';
import { MultiSelectEditor } from './filter-editors/MultiSelectEditor.jsx';
import { BooleanEditor, SingleChoiceEditor } from './filter-editors/SingleChoiceEditor.jsx';
import { RangeEditor, isRangeValid } from './filter-editors/RangeEditor.jsx';
import { DateRangeEditor } from './filter-editors/DateRangeEditor.jsx';

/** Renders the editor for one filter type. Exported for direct tests. */
export function FilterEditor({ column, value, onChange, options, showCounts }) {
  const filter = column.meta.filter;
  const label = column.meta.label;
  switch (filter.type) {
    case 'multi':
      return <MultiSelectEditor label={label} value={value} onChange={onChange} options={options} showCounts={showCounts} />;
    case 'single':
      return <SingleChoiceEditor label={label} value={value} onChange={onChange} options={options} showCounts={showCounts} />;
    case 'range':
      return <RangeEditor label={label} value={value} onChange={onChange} prefix={filter.prefix} />;
    case 'date':
      return <DateRangeEditor label={label} value={value} onChange={onChange} />;
    case 'boolean':
      return <BooleanEditor label={label} value={value} onChange={onChange} trueLabel={filter.trueLabel} falseLabel={filter.falseLabel} />;
    default:
      return null;
  }
}

/**
 * The submenu panel of the "Add filter" popover: one field's editor working
 * on a draft, with Clear and Apply in the footer. Nothing changes in the table
 * until Apply.
 */
export function FilterEditorPanel({ column, appliedValue, options, showCounts, onApply }) {
  const [draft, setDraft] = useState(appliedValue ?? null);
  const type = column.meta.filter.type;
  const canApply = type !== 'range' || isRangeValid(draft);

  function apply(event) {
    event.preventDefault();
    if (!canApply) return;
    onApply(column.id, isFilterActive(type, draft) ? draft : null, { close: true });
  }

  function clear() {
    setDraft(null);
    onApply(column.id, null, { close: false });
  }

  return (
    <form onSubmit={apply} className="flex w-72 flex-col border-l border-border" aria-label={`${column.meta.label} filter`}>
      <div className="min-h-0 flex-1 p-1">
        <FilterEditor column={column} value={draft} onChange={setDraft} options={options} showCounts={showCounts} />
      </div>
      <div className="flex gap-2 border-t border-border p-2">
        <Button type="button" variant="secondary" size="sm" onClick={clear}>Clear</Button>
        <Button type="submit" size="sm" className="flex-1" disabled={!canApply}>Apply</Button>
      </div>
    </form>
  );
}
