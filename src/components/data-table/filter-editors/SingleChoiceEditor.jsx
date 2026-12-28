import React, { useId } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/primitives/radio-group.jsx';
import { EditorSectionLabel, OptionRow } from './OptionRow.jsx';

/**
 * Pick exactly one value (radio buttons).
 * @param {{ label: string, value: string|null, onChange: (next: string) => void, options: Array, showCounts: boolean }} props
 */
export function SingleChoiceEditor({ label, value, onChange, options, showCounts }) {
  const labelId = useId();
  return (
    <div>
      <EditorSectionLabel id={labelId}>{label}</EditorSectionLabel>
      <RadioGroup value={value ?? ''} onValueChange={onChange} aria-labelledby={labelId} className="max-h-60 gap-0 overflow-y-auto">
        {options.map((option) => (
          <OptionRow
            key={option.value}
            option={option}
            count={showCounts && option.count !== undefined ? option.count : undefined}
            control={<RadioGroupItem value={option.value} aria-label={option.label} />}
          />
        ))}
      </RadioGroup>
      {options.length === 0 && <p className="px-2 py-3 text-sm text-muted-foreground">No values yet.</p>}
    </div>
  );
}

/**
 * Yes / No. Labels come from `meta.filter.trueLabel` / `falseLabel`.
 * @param {{ label: string, value: boolean|null, onChange: (next: boolean) => void, trueLabel?: string, falseLabel?: string }} props
 */
export function BooleanEditor({ label, value, onChange, trueLabel = 'Yes', falseLabel = 'No' }) {
  const labelId = useId();
  let radioValue = '';
  if (value === true) radioValue = 'true';
  else if (value === false) radioValue = 'false';
  return (
    <div>
      <EditorSectionLabel id={labelId}>{label}</EditorSectionLabel>
      <RadioGroup value={radioValue} onValueChange={(next) => onChange(next === 'true')} aria-labelledby={labelId} className="gap-0">
        <OptionRow option={{ label: trueLabel }} control={<RadioGroupItem value="true" aria-label={trueLabel} />} />
        <OptionRow option={{ label: falseLabel }} control={<RadioGroupItem value="false" aria-label={falseLabel} />} />
      </RadioGroup>
    </div>
  );
}
