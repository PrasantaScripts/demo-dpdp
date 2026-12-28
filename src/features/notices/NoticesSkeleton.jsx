import React from 'react';
import { Skeleton } from '@/components/primitives/skeleton.jsx';

// Notice design while it loads (2026-11-17): the page's own layout in grey —
// the worklist (views and search, the header row, six rows) and the detail
// panel (title, badges, the four-step tracker, the design checks) — so
// nothing jumps when the real page arrives.

// Varied widths, so the rows read as text rather than a barcode.
const ROW_TITLE_WIDTHS = ['w-[58%]', 'w-[44%]', 'w-[66%]', 'w-[38%]', 'w-[52%]', 'w-[47%]'];
const CHECK_WIDTHS = ['w-[52%]', 'w-[64%]', 'w-[48%]', 'w-[58%]', 'w-[70%]', 'w-[55%]'];

function WorklistRow({ titleWidth }) {
  return (
    <div className="flex h-11 items-center gap-4 border-b border-border px-3" data-skeleton-row="">
      <div className="flex-[3]"><Skeleton className={`h-3 ${titleWidth}`} /></div>
      <div className="flex-[2]"><Skeleton className="h-5 w-24" /></div>
      <div className="flex-[2]"><Skeleton className="h-3 w-20" /></div>
      <div className="flex-[2]"><Skeleton className="h-3 w-16" /></div>
    </div>
  );
}

export function NoticesSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" data-testid="notices-skeleton" className="flex min-h-0 flex-1">
      <span className="sr-only">Loading notices…</span>
      <span className="sr-only">Notice worklist</span>
      {/* Worklist */}
      <div aria-hidden="true" className="flex min-w-0 flex-[56] flex-col border-r border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="flex h-9 items-center gap-4 border-b border-border bg-muted/50 px-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-16" />
        </div>
        {ROW_TITLE_WIDTHS.map((width) => <WorklistRow key={width} titleWidth={width} />)}
      </div>

      {/* Detail */}
      <div aria-hidden="true" className="flex min-w-0 flex-[44] flex-col gap-5 px-6 py-4" data-skeleton-detail="">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-56" />
          <div className="flex gap-2">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-24" />
          </div>
        </div>
        <Skeleton className="h-3 w-3/4" />
        <div className="grid grid-cols-4 gap-2 border border-border p-3">
          {[0, 1, 2, 3].map((step) => (
            <div key={step} className="flex flex-col items-center gap-2">
              <Skeleton className="size-7" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
        <div className="border border-border">
          {CHECK_WIDTHS.map((width) => (
            <div key={width} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
              <Skeleton className="size-4" />
              <Skeleton className={`h-3 ${width}`} />
              <Skeleton className="ml-auto h-3 w-12" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
