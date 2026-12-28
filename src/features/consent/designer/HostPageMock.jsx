import React from 'react';
import { cn } from '@/lib/utils';

// A customer's page behind the widget, drawn from blocks, so the preview reads
// as "your app" rather than a widget floating in a void. It is decoration:
// every part is hidden from screen readers. The widget is drawn over it.

function Bar({ className }) {
  return <div aria-hidden="true" className={cn('h-2 bg-border', className)} />;
}

function NavBar({ appName, wide }) {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">
      <span className="size-5 shrink-0 bg-foreground" />
      <span className="truncate text-sm font-semibold text-foreground">{appName || 'Your app'}</span>
      <span className="ml-auto flex items-center gap-3">
        {wide && <Bar className="w-12" />}
        {wide && <Bar className="w-12" />}
        <Bar className="w-8" />
      </span>
    </div>
  );
}

function PageBody({ wide }) {
  return (
    <div aria-hidden="true" className={cn('grid gap-4 p-4', wide && 'grid-cols-[1.4fr_1fr] p-6')}>
      <div className="flex flex-col gap-3">
        <div className={cn('bg-muted', wide ? 'h-56' : 'h-32')} />
        <Bar className="w-3/4" />
        <Bar className="w-1/2" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((tile) => (
          <div key={tile} className="flex flex-col gap-2">
            <div className={cn('bg-muted', wide ? 'h-24' : 'h-16')} />
            <Bar className="w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * @param {boolean} wide  a desktop-width stage (the large preview)
 */
export function HostPageMock({ appName, wide = false }) {
  return (
    <div className="min-h-full bg-background">
      <NavBar appName={appName} wide={wide} />
      <PageBody wide={wide} />
    </div>
  );
}
