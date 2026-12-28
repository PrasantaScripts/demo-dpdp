import React, { useId, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { RadioGroup, RadioGroupItem } from '@/components/primitives/radio-group.jsx';
import { Calendar } from '@/components/primitives/calendar.jsx';
import { DATE_PRESETS } from '../filterFns.js';
import { EditorSectionLabel, OptionRow } from './OptionRow.jsx';

const CUSTOM = 'custom';

function toIsoDay(date) {
  return date ? format(date, 'yyyy-MM-dd') : null;
}

function fromIsoDay(isoDay) {
  return isoDay ? parseISO(isoDay) : undefined;
}

function describeCustomRange(value) {
  if (!value?.from && !value?.to) return 'Pick the first day, then the last.';
  const from = value.from ? format(parseISO(value.from), 'd MMM yyyy') : '…';
  const to = value.to ? format(parseISO(value.to), 'd MMM yyyy') : '…';
  return `${from} – ${to}`;
}

/**
 * A preset window (Today, Last 7 / 30 / 90 days, This quarter) or a custom
 * range picked on the calendar. Value: `{ preset }` or `{ from, to }` as
 * yyyy-MM-dd strings.
 */
export function DateRangeEditor({ label, value, onChange }) {
  const labelId = useId();
  const [customOpen, setCustomOpen] = useState(Boolean(value && !value.preset && (value.from || value.to)));

  let radioValue = '';
  if (customOpen) radioValue = CUSTOM;
  else if (value?.preset) radioValue = value.preset;

  function choose(next) {
    if (next === CUSTOM) {
      setCustomOpen(true);
      onChange({ from: value?.from ?? null, to: value?.to ?? null });
      return;
    }
    setCustomOpen(false);
    onChange({ preset: next });
  }

  function chooseRange(range) {
    onChange({ from: toIsoDay(range?.from), to: toIsoDay(range?.to) });
  }

  const selectedRange = customOpen ? { from: fromIsoDay(value?.from), to: fromIsoDay(value?.to) } : undefined;

  return (
    <div>
      <EditorSectionLabel id={labelId}>{label}</EditorSectionLabel>
      <RadioGroup value={radioValue} onValueChange={choose} aria-labelledby={labelId} className="gap-0">
        {DATE_PRESETS.map((preset) => (
          <OptionRow key={preset.id} option={preset} control={<RadioGroupItem value={preset.id} aria-label={preset.label} />} />
        ))}
        <OptionRow option={{ label: 'Custom range' }} control={<RadioGroupItem value={CUSTOM} aria-label="Custom range" />} />
      </RadioGroup>
      {customOpen && (
        <div className="border-t border-border">
          <Calendar
            mode="range"
            numberOfMonths={1}
            selected={selectedRange}
            defaultMonth={selectedRange?.from}
            onSelect={chooseRange}
          />
          <p className="px-3 pb-2 text-xs tabular-nums text-muted-foreground" aria-live="polite">{describeCustomRange(value)}</p>
        </div>
      )}
    </div>
  );
}
