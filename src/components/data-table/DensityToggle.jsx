import React from 'react';
import { Rows3, Rows4 } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/primitives/toggle-group.jsx';

/** Comfortable (44px rows) or compact (36px rows), remembered per table. */
export function DensityToggle({ value, onChange }) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => { if (next) onChange(next); }}
      aria-label="Row density"
      className="h-8 gap-0 border border-input"
    >
      <ToggleGroupItem value="comfortable" size="sm" aria-label="Comfortable rows" title="Comfortable rows" className="h-full">
        <Rows3 aria-hidden="true" />
      </ToggleGroupItem>
      <ToggleGroupItem value="compact" size="sm" aria-label="Compact rows" title="Compact rows" className="h-full border-l border-input">
        <Rows4 aria-hidden="true" />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
