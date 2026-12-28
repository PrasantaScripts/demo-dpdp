import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PII_CATALOGUE } from '../../fixtures/pii.js';

// "+ data item" → searchable catalogue grouped by category. `taken` are the
// items already on the block, shown ticked so the same one is not added twice.
// Shared with Notice design: the props and behaviour stay as they are.
const POPOVER_WIDTH = 320;
const EDGE_GAP = 16;

export function PiiPicker({ taken = [], onPick, disabled }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  // Which edge of the button the popover lines up with. Opening from the left
  // edge near the right of the page ran it off-screen and added a horizontal
  // scrollbar, so it flips to the right edge when there is not room.
  const [alignRight, setAlignRight] = useState(false);
  const boxRef = useRef(null);

  function toggle() {
    if (!open && boxRef.current) {
      const rect = boxRef.current.getBoundingClientRect();
      const room = window.innerWidth - rect.left;
      setAlignRight(room < POPOVER_WIDTH + EDGE_GAP);
    }
    setOpen((v) => !v);
    setQ('');
  }

  useEffect(() => {
    if (!open) return undefined;
    function onDocClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const takenSet = useMemo(() => new Set(taken), [taken]);

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return PII_CATALOGUE
      .map((g) => ({
        group: g.group,
        items: needle ? g.items.filter((i) => i.toLowerCase().includes(needle)) : g.items
      }))
      .filter((g) => g.items.length > 0);
  }, [q]);

  const total = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <span className="relative inline-block" ref={boxRef}>
      <button type="button" disabled={disabled} onClick={toggle} aria-expanded={open}
        className="inline-flex h-7 items-center border border-dashed border-input bg-card px-2 text-xs text-foreground state-layer disabled:cursor-not-allowed disabled:opacity-[0.38]">
        + data item
      </button>

      {open && (
        <div
          data-align={alignRight ? 'right' : 'left'}
          style={{ width: POPOVER_WIDTH, maxWidth: `calc(100vw - ${EDGE_GAP * 2}px)` }}
          className={cn(
            'absolute z-30 mt-1 max-h-[320px] overflow-y-auto',
            'border border-border bg-popover p-2 text-popover-foreground shadow-float',
            alignRight ? 'right-0' : 'left-0'
          )}>
          <div className="mb-2 flex h-8 items-center gap-2 border border-input bg-card px-2">
            <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)}
              aria-label="Search data items"
              placeholder={`Search ${PII_CATALOGUE.reduce((n, g) => n + g.items.length, 0)} data items…`}
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
          </div>

          {total === 0 && <div className="px-1 py-2 text-xs text-muted-foreground">No match.</div>}

          {groups.map((g) => (
            <div key={g.group} className="mb-2">
              <div className="mb-1 px-1 text-xs font-medium text-muted-foreground">{g.group}</div>
              <div className="flex flex-wrap gap-1">
                {g.items.map((label) => {
                  const already = takenSet.has(label);
                  return (
                    <button key={label} type="button" disabled={already}
                      onClick={() => { onPick(label); setOpen(false); }}
                      className={cn('inline-flex h-6 items-center border px-1.5 text-left text-xs',
                        already
                          ? 'cursor-default border-border text-muted-foreground opacity-60'
                          : 'border-input bg-card text-foreground state-layer hover:border-primary')}>
                      {already ? '✓ ' : '+ '}{label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

        </div>
      )}
    </span>
  );
}
