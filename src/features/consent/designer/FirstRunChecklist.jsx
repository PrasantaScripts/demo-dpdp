import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Circle, X } from 'lucide-react';
import { normalizePurposeKey } from '../../../lib/purposeKey.js';
import { cn } from '@/lib/utils';

const DISMISSED_KEY = 'dpdp.consent.firstRunDismissed';

function readDismissed() {
  try { return window.localStorage.getItem(DISMISSED_KEY) === '1'; } catch { return false; }
}

/**
 * "Before you can publish" (docs/SCREEN_SPECS.md §5): what a screen needs from
 * other pages, with a link to each. Hidden once both are done, or when
 * dismissed (remembered in this browser).
 */
export function FirstRunChecklist({ grievance, noticeByPurpose, purposes }) {
  const [dismissed, setDismissed] = useState(readDismissed);
  const hasContact = Boolean(String(grievance?.email || '').trim() || String(grievance?.phone || '').trim());
  let hasNoticedPurpose = false;
  for (const purpose of purposes) {
    if ((noticeByPurpose[normalizePurposeKey(purpose.key)]?.version || 0) > 0 && purpose.status !== 'retired') hasNoticedPurpose = true;
  }
  if (dismissed || (hasContact && hasNoticedPurpose)) return null;

  function dismiss() {
    setDismissed(true);
    try { window.localStorage.setItem(DISMISSED_KEY, '1'); } catch { /* not remembered */ }
  }

  const items = [
    { done: hasContact, text: 'A DPO / Grievance Officer contact is set', href: '/settings/organization', link: 'Settings → Organization' },
    { done: hasNoticedPurpose, text: 'At least one purpose has a published notice', href: '/notices', link: 'Notice design' }
  ];

  return (
    <section aria-labelledby="first-run-title" data-first-run="" className="mx-6 mt-4 shrink-0 border border-border bg-card px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 id="first-run-title" className="text-sm font-medium text-foreground">Before you can publish</h3>
          <ul className="m-0 mt-2 flex flex-col gap-1.5 p-0">
            {items.map((item) => (
              <li key={item.text} className="flex list-none items-center gap-2 text-sm">
                {item.done
                  ? <Check className="size-4 text-success" aria-hidden="true" />
                  : <Circle className="size-4 text-muted-foreground" aria-hidden="true" />}
                <span className={cn(item.done ? 'text-muted-foreground' : 'text-foreground')}>
                  <span className="sr-only">{item.done ? 'Done: ' : 'To do: '}</span>{item.text}
                </span>
                {!item.done && <Link to={item.href} className="text-primary underline decoration-1 underline-offset-4 hover:decoration-2">{item.link}</Link>}
              </li>
            ))}
          </ul>
        </div>
        <button type="button" aria-label="Dismiss" onClick={dismiss}
          className="inline-flex size-7 items-center justify-center text-muted-foreground state-layer">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
