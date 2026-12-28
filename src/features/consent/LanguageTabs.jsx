import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LANG_BY_CODE } from '../../fixtures/languages.js';

// Which language is being shown. Shared with Notice design: the props, the
// `filter-chip` / `chip-sm` class names its tests look for, and the behaviour
// stay as they are. Those two class names are test hooks only; no stylesheet
// rule uses them, the utilities below are the whole look.
//
// A few languages are quickest as chips. With "All languages" ticked there are
// 23, and a row of chips wraps over four lines and pushes the screen itself out
// of view — so past `max` it becomes one chip that opens the list. `max: 0`
// always uses the list, for places with no room for chips at all.
//
// items: [{ code, note? }] — `note` marks a language with nothing in it yet.

const CHIP = 'filter-chip inline-flex items-center gap-1 whitespace-nowrap border font-normal transition-colors hover:bg-muted';
const CHIP_SIZE = { regular: 'h-7 px-2.5 text-sm', small: 'chip-sm h-6 px-2 text-xs' };
const CHIP_TONE = {
  on: 'border-primary bg-primary/10 text-foreground font-medium',
  off: 'border-input bg-card text-foreground'
};

export function LanguageTabs({ items, value, onChange, max = 6, label = 'Language', small = false }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const away = (event) => { if (box.current && !box.current.contains(event.target)) setOpen(false); };
    const escape = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const nameOf = (code) => LANG_BY_CODE[code]?.native || code;
  const englishNameOf = (code) => LANG_BY_CODE[code]?.name || code;
  const size = small ? CHIP_SIZE.small : CHIP_SIZE.regular;

  if (items.length <= max) {
    return (
      <>
        {items.map((item) => (
          <button key={item.code} type="button" lang={item.code} aria-pressed={value === item.code}
            className={cn(CHIP, size, value === item.code ? CHIP_TONE.on : CHIP_TONE.off)}
            onClick={() => onChange(item.code)}>
            {nameOf(item.code)}{item.note && <span className="text-muted-foreground"> · {item.note}</span>}
          </button>
        ))}
      </>
    );
  }

  const shown = items.find((item) => item.code === value) || items[0];

  return (
    <span className="relative inline-flex items-center gap-2" ref={box}>
      <button type="button"
        className={cn(CHIP, size, CHIP_TONE.on)}
        aria-haspopup="listbox" aria-expanded={open} aria-label={label}
        onClick={() => setOpen((o) => !o)}>
        {nameOf(shown.code)}{shown.note && <span className="text-muted-foreground"> · {shown.note}</span>} ▾
      </button>
      <span className="text-xs text-muted-foreground">{label} · {items.length}</span>

      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 max-h-64 w-64 overflow-auto border border-border bg-popover p-1 text-popover-foreground shadow-float"
          role="listbox" aria-label={label}>
          {items.map((item) => (
            <button key={item.code} type="button" role="option" aria-selected={item.code === value}
              className={cn('flex w-full items-center gap-2 px-2 py-1 text-left text-sm state-layer', item.code === value && 'font-medium')}
              onClick={() => { onChange(item.code); setOpen(false); }}>
              <span className="flex w-3 justify-center text-primary">{item.code === value ? <Check className="size-3" aria-hidden="true" /> : null}</span>
              <span className="flex-1" lang={item.code}>{nameOf(item.code)}{item.note && <span className="text-muted-foreground"> · {item.note}</span>}</span>
              <span className="text-xs text-muted-foreground">{englishNameOf(item.code)}</span>
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
