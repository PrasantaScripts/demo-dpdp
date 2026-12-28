import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { PHONE_QUERY, useMediaQuery } from '@/hooks/useMediaQuery.js';
import { cn } from '@/lib/utils.js';

/**
 * Settings and the Help centre keep a 240px sub-navigation beside their
 * content. On a phone (below 768px, docs/DESIGN.md §6) that column would
 * squeeze the content to a few words per line, so it folds behind one button
 * naming the open section. Following a link folds it again.
 *
 *   const fold = useSubNavFold();
 *   <div className={cn('flex', fold.isPhone && 'flex-col')}>
 *     {fold.isPhone && <SubNavToggle fold={fold} label="Settings" currentLabel="Users & roles" controlsId={navId} />}
 *     <nav id={navId} hidden={fold.isPhone && !fold.open}>…</nav>
 *     …content…
 *   </div>
 */
export function useSubNavFold() {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  return { isPhone, open, toggle: () => setOpen((value) => !value) };
}

/** The phone-only button that shows or hides the sub-navigation. */
export function SubNavToggle({ fold, label, currentLabel, controlsId }) {
  return (
    <button
      type="button"
      onClick={fold.toggle}
      aria-expanded={fold.open}
      aria-controls={controlsId}
      className={cn(
        'state-layer flex h-11 w-full shrink-0 items-center gap-2 border-b border-border px-4 text-left text-sm',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
      )}
      data-slot="sub-nav-toggle"
    >
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 truncate font-medium text-foreground">{currentLabel}</span>
      <ChevronDown
        className={cn('size-4 shrink-0 text-muted-foreground transition-transform duration-150', fold.open && 'rotate-180')}
        aria-hidden="true"
      />
    </button>
  );
}
