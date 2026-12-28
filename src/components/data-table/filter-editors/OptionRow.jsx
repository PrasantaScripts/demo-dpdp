import React from 'react';

/**
 * One choice in a multi-select or single-choice filter: control, optional
 * icon, label and (client tables only) how many rows hold it.
 */
export function OptionRow({ control, option, count }) {
  const Icon = option.icon;
  return (
    <label className="flex min-h-8 cursor-pointer items-center gap-2 px-2 py-1 text-sm state-layer">
      {control}
      {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
      <span className="min-w-0 flex-1 truncate">{option.label}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-muted-foreground">{count.toLocaleString('en-IN')}</span>}
    </label>
  );
}

/** Muted, sentence-case section label at the top of an editor (DESIGN.md §4). */
export function EditorSectionLabel({ children, id }) {
  return <p id={id} className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">{children}</p>;
}
