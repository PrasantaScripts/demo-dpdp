import React from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/primitives/toggle-group.jsx';

/**
 * Segmented views with live counts ("Open 12 | Overdue 3 | All 40"). Counts
 * reflect the current search and filters, so they show where matches are.
 * @param {{ views: { id: string, label: string }[], counts: Object<string, number>, value: string, onChange: (viewId: string) => void }} props
 */
export function SegmentedViews({ views, counts, value, onChange }) {
  if (!views || views.length === 0) return null;
  return (
    <ToggleGroup
      type="single"
      value={value}
      // Radix lets a single toggle group be emptied; a view is always chosen.
      onValueChange={(next) => { if (next) onChange(next); }}
      aria-label="Views"
      className="h-8 shrink-0 justify-start gap-0 whitespace-nowrap border border-input"
    >
      {views.map((view, index) => (
        <ToggleGroupItem
          key={view.id}
          value={view.id}
          size="sm"
          className={index > 0 ? 'h-full gap-1.5 border-l border-input px-2.5' : 'h-full gap-1.5 px-2.5'}
        >
          <span>{view.label}</span>
          <span className="min-w-5 bg-muted px-1 text-xs tabular-nums text-muted-foreground" data-view-count={view.id}>
            {(counts[view.id] ?? 0).toLocaleString('en-IN')}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
