import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

// The searchable purpose catalogue of the Purposes & data step: a list of
// tick boxes under group headings ("Has a published notice" / "No published
// notice yet …"), opened from one trigger. Several can be ticked; the list
// stays open while ticking. Keyboard: ↓ / ↑ / Enter / Space open; ↑ / ↓ move;
// Enter ticks; Escape closes; typing goes to the search box.
//
// options: [{ value, label, hint?, disabled?, group? }]
export function PurposePicker({ value, onChange, options, placeholder, disabled = false, ariaLabel, testId, className }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  // The option the arrow keys are on, by value.
  const [active, setActive] = useState(null);
  const box = useRef(null);
  const searchBox = useRef(null);
  const listId = useRef(`purpose-picker-${Math.random().toString(36).slice(2)}`).current;

  const picked = options.filter((option) => value.includes(option.value));
  let triggerText = null;
  if (picked.length === 1) triggerText = picked[0].label;
  else if (picked.length > 1) triggerText = `${picked.length} selected`;

  const shown = useMemo(() => {
    const wanted = query.trim().toLowerCase();
    if (!wanted) return options;
    return options.filter((option) => option.label.toLowerCase().includes(wanted) || String(option.value).toLowerCase().includes(wanted));
  }, [options, query]);
  const choosable = shown.filter((option) => !option.disabled);

  // Close when the click lands anywhere else.
  useEffect(() => {
    if (!open) return undefined;
    const away = (event) => { if (box.current && !box.current.contains(event.target)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);

  useEffect(() => {
    if (open) searchBox.current?.focus();
  }, [open]);

  function openList() {
    if (disabled) return;
    setQuery('');
    setActive(options.find((option) => !option.disabled)?.value ?? null);
    setOpen(true);
  }

  // Tick or untick, keeping the order of the list.
  function toggle(option) {
    if (!option || option.disabled) return;
    const isPicked = value.includes(option.value);
    const next = [];
    for (const candidate of options) {
      const keep = candidate.value === option.value ? !isPicked : value.includes(candidate.value);
      if (keep) next.push(candidate.value);
    }
    onChange(next);
  }

  function move(step) {
    if (choosable.length === 0) return;
    const at = choosable.findIndex((option) => option.value === active);
    const next = at < 0 ? 0 : (at + step + choosable.length) % choosable.length;
    setActive(choosable[next].value);
  }

  function onKeyDown(event) {
    if (disabled) return;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        openList();
      }
      return;
    }
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); move(-1); }
    else if (event.key === 'Enter') { event.preventDefault(); toggle(choosable.find((option) => option.value === active)); }
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); }
  }

  // Options under their group headings, in the order the groups first appear.
  const sections = [];
  for (const option of shown) {
    let section = sections.find((candidate) => candidate.group === (option.group || null));
    if (!section) {
      section = { group: option.group || null, options: [] };
      sections.push(section);
    }
    section.options.push(option);
  }

  return (
    <div ref={box} className={cn('relative', className)} onKeyDown={onKeyDown}>
      <button type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-label={ariaLabel} data-testid={testId} data-value={value.join(',')} disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        className={cn(
          'flex h-9 w-full items-center gap-2 border bg-card px-3 text-left text-sm text-foreground',
          open ? 'border-primary' : 'border-input',
          'disabled:cursor-not-allowed disabled:opacity-[0.38]'
        )}>
        <span className={cn('min-w-0 flex-1 truncate', !triggerText && 'text-muted-foreground')}>{triggerText || placeholder}</span>
        <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0 text-muted-foreground transition-transform duration-150', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 border border-border bg-popover p-1 text-popover-foreground shadow-float">
          <div className="mb-1 flex h-8 items-center gap-2 border border-input bg-card px-2">
            <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input ref={searchBox} type="search" value={query} placeholder="Search purposes…" aria-label="Search the list"
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-foreground outline-none placeholder:text-muted-foreground"
              onChange={(event) => { setQuery(event.target.value); setActive(null); }} />
          </div>
          <div id={listId} role="listbox" aria-label={ariaLabel} aria-multiselectable="true" className="max-h-72 overflow-y-auto">
            {shown.length === 0 && <div className="px-2 py-2 text-sm text-muted-foreground">Nothing matches.</div>}
            {sections.map((section) => {
              const rows = section.options.map((option) => {
                const isPicked = value.includes(option.value);
                return (
                  <div key={option.value} role="option" data-value={option.value}
                    aria-selected={isPicked} aria-disabled={option.disabled || undefined}
                    onMouseEnter={() => { if (!option.disabled) setActive(option.value); }}
                    onClick={() => toggle(option)}
                    className={cn(
                      'flex min-h-8 items-center gap-2 px-2 py-1 text-sm',
                      option.disabled ? 'cursor-not-allowed text-muted-foreground' : 'cursor-pointer text-foreground',
                      option.value === active && !option.disabled && 'bg-[var(--state-hover)]'
                    )}>
                    <span data-checkbox="" data-checked={String(isPicked)} aria-hidden="true"
                      className={cn('grid size-4 shrink-0 place-items-center border',
                        isPicked ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card',
                        option.disabled && 'opacity-[0.38]')}>
                      {isPicked && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate" title={option.label}>{option.label}</span>
                    {option.hint && <span className="shrink-0 text-xs text-muted-foreground">{option.hint}</span>}
                  </div>
                );
              });
              if (!section.group) return <div key="no-group">{rows}</div>;
              return (
                <div key={section.group} role="group" aria-label={section.group} className="py-0.5">
                  <div className="px-2 pb-1 pt-1.5 text-xs font-medium text-muted-foreground">{section.group}</div>
                  {rows}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
