import React, { useId, useState } from 'react';
import { Checkbox } from '@/components/primitives/checkbox.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { EditorSectionLabel, OptionRow } from './OptionRow.jsx';

/**
 * Pick any number of values. Has its own search for long option lists.
 * @param {{ label: string, value: string[]|null, onChange: (next: string[]) => void, options: { value: string, label: string, icon?: any, count?: number }[], showCounts: boolean }} props
 */
export function MultiSelectEditor({ label, value, onChange, options, showCounts }) {
  const [query, setQuery] = useState('');
  const labelId = useId();
  const selected = Array.isArray(value) ? value : [];

  const needle = query.trim().toLocaleLowerCase();
  const visibleOptions = [];
  for (const option of options) {
    if (!needle || option.label.toLocaleLowerCase().includes(needle)) visibleOptions.push(option);
  }

  function toggle(optionValue, checked) {
    if (checked) onChange([...selected, optionValue]);
    else onChange(selected.filter((item) => item !== optionValue));
  }

  return (
    <div>
      <EditorSectionLabel id={labelId}>{label}</EditorSectionLabel>
      <div className="px-2 pb-1">
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${label.toLocaleLowerCase()}`}
          aria-label={`Search ${label.toLocaleLowerCase()} options`}
          className="h-8 text-sm"
        />
      </div>
      <div role="group" aria-labelledby={labelId} className="max-h-60 overflow-y-auto">
        {visibleOptions.map((option) => (
          <OptionRow
            key={option.value}
            option={option}
            count={showCounts && option.count !== undefined ? option.count : undefined}
            control={(
              <Checkbox
                checked={selected.includes(option.value)}
                onCheckedChange={(checked) => toggle(option.value, checked === true)}
                aria-label={option.label}
              />
            )}
          />
        ))}
        {visibleOptions.length === 0 && (
          <p className="px-2 py-3 text-sm text-muted-foreground">{options.length === 0 ? 'No values yet.' : 'No matching values.'}</p>
        )}
      </div>
    </div>
  );
}
