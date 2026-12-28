import React, { useEffect, useId, useState } from 'react';
import { Input } from '@/components/primitives/input.jsx';
import { cn } from '@/lib/utils';
import { EditorSectionLabel } from './OptionRow.jsx';

function toNumberOrNull(text) {
  if (text.trim() === '') return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

function textFor(value) {
  return value === null || value === undefined ? '' : String(value);
}

// The input keeps its own text so partial entries ("1.", "-") are not wiped
// while the number is still being typed.
function BoundInput({ label, prefix, value, onChange }) {
  const [text, setText] = useState(() => textFor(value));
  useEffect(() => {
    if (toNumberOrNull(text) !== (value ?? null)) setText(textFor(value));
    // Only an outside change of `value` (Clear) should rewrite the text.
  }, [value]);

  function handleChange(event) {
    setText(event.target.value);
    onChange(toNumberOrNull(event.target.value));
  }

  return (
    <div className="relative min-w-0 flex-1">
      {prefix && (
        <span className="pointer-events-none absolute inset-y-0 left-2 flex items-center text-sm text-muted-foreground" aria-hidden="true">
          {prefix}
        </span>
      )}
      <Input
        type="number"
        inputMode="decimal"
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={handleChange}
        className={cn('h-8 text-sm tabular-nums', prefix && 'pl-6')}
      />
    </div>
  );
}

/** True when the bounds are in order (either may be open). */
export function isRangeValid(value) {
  if (!value) return true;
  if (Number.isFinite(value.min) && Number.isFinite(value.max)) return value.min <= value.max;
  return true;
}

/**
 * "Amount between [min] – [max]". Either bound may be left empty.
 * @param {{ label: string, value: { min: number|null, max: number|null }|null, onChange: Function, prefix?: string }} props
 */
export function RangeEditor({ label, value, onChange, prefix }) {
  const errorId = useId();
  const current = value || { min: null, max: null };
  const valid = isRangeValid(current);
  return (
    <div className="pb-1">
      <EditorSectionLabel>{label} between</EditorSectionLabel>
      <div className="flex items-center gap-2 px-2" aria-describedby={valid ? undefined : errorId}>
        <BoundInput label="Minimum" prefix={prefix} value={current.min} onChange={(min) => onChange({ ...current, min })} />
        <span className="text-muted-foreground" aria-hidden="true">–</span>
        <BoundInput label="Maximum" prefix={prefix} value={current.max} onChange={(max) => onChange({ ...current, max })} />
      </div>
      {!valid && <p id={errorId} className="px-2 pt-2 text-xs text-critical">The minimum is more than the maximum.</p>}
    </div>
  );
}
