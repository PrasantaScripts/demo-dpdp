import React from 'react';
import { cn } from '@/lib/utils.js';

/**
 * Layout pieces for a rebuilt screen (docs/DESIGN.md §6, docs/ARCHITECTURE.md §5).
 * The shell `Header` already shows the page title, description and info
 * button, so `PageHeader` is only the toolbar row below it.
 *
 *   <ScreenLayout>
 *     <PageHeader actions={<Button>New request</Button>}>
 *       <SegmentedViews … />
 *     </PageHeader>
 *     <PageBody>
 *       <ListDetailLayout … />
 *     </PageBody>
 *   </ScreenLayout>
 */

/**
 * The root of a rebuilt screen: fills the shell's `<main>` exactly, so the
 * regions inside own their scrolling and the document never scrolls.
 */
export function ScreenLayout({ className, children, ...props }) {
  return (
    <div className={cn('flex h-full min-h-0 flex-col', className)} {...props}>
      {children}
    </div>
  );
}

/**
 * Toolbar row: views, search and filters on the left (`children`); the one
 * primary action plus secondary actions on the right (`actions`).
 * Both sides wrap onto a new line rather than overflowing sideways. The left
 * side asks for at least 20rem before sharing its line, so on a phone the
 * actions drop below it instead of squeezing a description to one word per line.
 */
export function PageHeader({ children, actions, sticky = true, className, ...props }) {
  return (
    <div
      data-slot="page-header"
      className={cn(
        'flex min-h-[52px] shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-background px-4 py-3 md:px-6',
        sticky && 'sticky top-0 z-10',
        className
      )}
      {...props}
    >
      {children && <div className="flex min-w-0 flex-[1_1_20rem] flex-wrap items-center gap-2">{children}</div>}
      {actions && <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">{actions}</div>}
    </div>
  );
}

/**
 * The region under the page header. It takes the remaining height; pass
 * `scroll` for a plain page whose content should scroll here.
 */
export function PageBody({ scroll = false, className, children, ...props }) {
  return (
    <div
      data-slot="page-body"
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col', scroll && 'overflow-y-auto', className)}
      {...props}
    >
      {children}
    </div>
  );
}
