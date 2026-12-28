import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils.js';
import { clauseHref, formatClause } from '@/lib/formatClause.js';

// Small pieces shared by the Help centre pages.

/** The page's own title and one line under it (the shell header shows "Help centre"). */
export function HelpPageTitle({ title, description, children }) {
  return (
    <div className="mb-6 flex flex-col gap-1">
      <h2 className="text-balance text-xl font-semibold text-foreground">{title}</h2>
      {description && <p className="max-w-[68ch] text-pretty text-base text-muted-foreground">{description}</p>}
      {children}
    </div>
  );
}

/** A block inside a help page: a heading and its content, 32px from the last. */
export function HelpBlock({ title, children, className }) {
  return (
    <section className={cn('mt-8 first:mt-0', className)}>
      {title && <h3 className="mb-3 text-sm font-semibold text-foreground">{title}</h3>}
      {children}
    </section>
  );
}

/** A DPDP clause in mono, linked to Clause ↔ Control filtered to it. */
export function ClauseLink({ clause }) {
  return (
    <Link
      to={clauseHref(clause)}
      className="inline-flex h-6 items-center border border-border px-1.5 font-mono text-xs text-foreground state-layer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {formatClause(clause)}
    </Link>
  );
}

/** The trailing arrow every external link carries (docs/DESIGN.md §10). */
export function ExternalLinkIcon({ className }) {
  return <ArrowUpRight className={cn('size-3.5 shrink-0', className)} aria-hidden="true" data-icon="external" />;
}

/** A link that leaves the app: a new tab, no opener, and the arrow. */
export function ExternalLink({ href, children, className }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('inline-flex items-center gap-1 text-primary underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
    >
      {children}
      <ExternalLinkIcon />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/** One key cap, as in the keyboard shortcuts dialog. */
export function KeyCap({ children }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center border border-input bg-card px-1.5 font-mono text-xs text-foreground">
      {children}
    </kbd>
  );
}
