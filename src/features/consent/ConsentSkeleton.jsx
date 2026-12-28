import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Skeleton } from '../../components/primitives/skeleton.jsx';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { cn } from '@/lib/utils';

// The Consent manager while it loads: the page's own layout in grey, so
// nothing jumps when the real page arrives. The screens list by default; the
// designer (steps, form, preview) when the address opens a screen (?screen=).

const ROW_NAME_WIDTHS = ['w-[55%]', 'w-[42%]', 'w-[63%]', 'w-[48%]'];

function ListSkeleton() {
  return (
    <>
      <div className="flex min-h-[52px] items-center gap-3 border-b border-border px-6 py-3">
        <div className="flex-1 space-y-2">
          <div className="text-base font-semibold text-foreground">Consent screens</div>
          <Skeleton className="h-3 w-[64%]" />
        </div>
        <Skeleton className="h-9 w-44" />
      </div>
      <div className="flex items-center gap-2 border-b border-border px-6 py-2.5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="px-6">
        {ROW_NAME_WIDTHS.map((width) => (
          <div key={width} data-skeleton-row="" className="flex h-11 items-center gap-6 border-b border-border">
            <Skeleton className={cn('h-3', width, 'max-w-[220px]')} />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="ml-auto h-3 w-16" />
          </div>
        ))}
      </div>
    </>
  );
}

function DesignerSkeleton() {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_440px]">
      <div className="space-y-3 border-r border-border p-4">
        {[0, 1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center gap-3">
            <Skeleton className="size-5" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="space-y-4 p-6">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-full max-w-md" />
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((card) => <Skeleton key={card} className="h-28" />)}
        </div>
      </div>
      <div className="hidden border-l border-border bg-muted p-6 xl:block">
        <div data-skeleton-preview="" className="mx-auto w-full max-w-[380px] border border-border bg-card">
          <Skeleton className="h-14 w-full" />
          <div className="space-y-2.5 p-4">
            <Skeleton className="h-3 w-[85%]" />
            <Skeleton className="h-3 w-[70%]" />
            <div className="flex items-center gap-2 pt-2">
              <Skeleton className="h-9 flex-1" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConsentSkeleton() {
  // The header names the page while it loads (the page sets its full title
  // and crumb once its data is in).
  usePageMeta({ title: 'Consent manager' });
  const [searchParams] = useSearchParams();
  const designerOpen = searchParams.has('screen');
  return (
    <div role="status" aria-live="polite" aria-busy="true" data-testid="consent-skeleton" className="flex h-full min-h-0 flex-col">
      <span className="sr-only">Loading consent screens…</span>
      {designerOpen ? <DesignerSkeleton /> : <ListSkeleton />}
    </div>
  );
}
