import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { SCHEDULED_LANGUAGES } from '../../fixtures/languages.js';

export function languageCodes(selected, max, separator) {
  const codes = SCHEDULED_LANGUAGES.filter((l) => selected?.[l.code]).map((l) => l.code.toUpperCase());
  const full = codes.join(separator);
  const short = codes.length > max ? `${codes.slice(0, max).join(separator)}${separator}…` : full;
  return { short, full };
}

// One line instead of 23 chips: a dropdown of tick boxes for the languages a
// screen (or notice) offers (§3.11). English is always on and cannot be
// unticked. Shared with Notice design: the props and behaviour stay as they are.
export function LanguagePicker({ selected, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  // Close when the click lands anywhere else.
  useEffect(() => {
    if (!open) return undefined;
    const away = (event) => { if (box.current && !box.current.contains(event.target)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);

  // At most 5 codes on the button, so it stays one short line.
  const codes = languageCodes(selected, 5, ', ');
  const chosenCount = SCHEDULED_LANGUAGES.filter((l) => selected?.[l.code]).length;
  const allChosen = chosenCount === SCHEDULED_LANGUAGES.length;
  let label = codes.short;
  if (codes.full === 'EN' || codes.full === '') label = 'English only';
  else if (allChosen) label = 'All languages';

  // "All languages": every one of the 22 plus English, or back to English only.
  function chooseAll(on) {
    const next = {};
    for (const lang of SCHEDULED_LANGUAGES) next[lang.code] = on || lang.code === 'en';
    onChange(next);
  }

  return (
    <div className="relative" ref={box}>
      <button type="button" disabled={disabled}
        className="flex h-9 min-w-[220px] items-center gap-2 border border-input bg-card px-3 text-left text-sm text-foreground state-layer disabled:cursor-not-allowed disabled:opacity-[0.38]"
        title={codes.full}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}>
        <span className="min-w-0 flex-1 truncate">Languages: {label} ▾</span>
      </button>

      {open && (
        <div className="absolute z-20 mt-1 max-h-72 w-72 overflow-auto border border-border bg-popover p-1 text-popover-foreground shadow-float">
          {/* One tick for all 22 languages; Translate then fills every one in. */}
          <label className="mb-1 flex cursor-pointer items-center gap-2 border-b border-border px-2 py-1.5 text-sm font-medium state-layer">
            <input type="checkbox" className="accent-primary"
              checked={allChosen}
              ref={(input) => { if (input) input.indeterminate = !allChosen && chosenCount > 1; }}
              onChange={(e) => chooseAll(e.target.checked)} />
            <span className="flex-1">All languages</span>
            <span className="text-xs font-normal text-muted-foreground">{SCHEDULED_LANGUAGES.length - 1} + English</span>
          </label>
          {SCHEDULED_LANGUAGES.map((lang) => {
            const on = !!selected?.[lang.code];
            return (
              <label key={lang.code}
                className={cn('flex items-center gap-2 px-2 py-1 text-sm', lang.code !== 'en' && 'cursor-pointer state-layer')}>
                <input type="checkbox" className="accent-primary"
                  checked={on}
                  disabled={lang.code === 'en'}
                  onChange={(e) => onChange({ ...selected, [lang.code]: e.target.checked, en: true })} />
                <span className="flex-1" lang={lang.code}>{lang.native}</span>
                <span className="text-xs text-muted-foreground">{lang.name}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default LanguagePicker;
