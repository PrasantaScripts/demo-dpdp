import React from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, CirclePlay, Inbox, Lock, SearchX } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Skeleton } from '@/components/primitives/skeleton.jsx';
import { cn } from '@/lib/utils';
import { LOAD_ERROR_HINT } from '@/lib/errorCopy.js';

const DEFAULT_ICON_BY_VARIANT = {
  empty: Inbox,
  error: CircleAlert,
  'no-results': SearchX,
  locked: Lock,
  'no-run': CirclePlay
};

const DEFAULT_ACTION_LABEL = { error: 'Try again' };
const DEFAULT_SECONDARY_LABEL = { 'no-results': 'Clear filters' };

// Inviting the first step uses the primary button; recovering stays quiet.
const ACTION_BUTTON_VARIANT = { empty: 'default', 'no-run': 'default' };

/** A Button that is a router link when the action has an href, otherwise a button. */
function ActionButton({ action, label, variant }) {
  if (action.href) {
    return (
      <Button asChild variant={variant} size="sm">
        <Link to={action.href}>{label}</Link>
      </Button>
    );
  }
  return <Button type="button" variant={variant} size="sm" onClick={action.onClick}>{label}</Button>;
}

/**
 * What a region shows when it has nothing to show (docs/DESIGN.md §8, §11):
 * an icon in a square muted tile, one short title, an optional sentence and
 * at most one main action. Calm and left-aligned.
 *
 * Variants: `empty` (nothing yet), `error` (role="alert", action defaults to
 * "Try again"), `no-results` (secondary action defaults to "Clear filters"),
 * `locked` (module not enabled) and `no-run` (analysis has not run yet).
 * An error also says what to do if Retry keeps failing (`hint`, DESIGN.md §11).
 *
 * @example
 * <EmptyState variant="no-results" title="No requests match these filters"
 *   secondaryAction={{ onClick: clearFilters }} />
 *
 * @param {object} props
 * @param {'empty'|'error'|'no-results'|'locked'|'no-run'} [props.variant='empty']
 * @param {React.ComponentType<{className?: string}>} [props.icon] overrides the variant's icon
 * @param {string} props.title
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.hint] a muted next-step line; errors default to LOAD_ERROR_HINT, pass null for none
 * @param {{ label?: string, onClick?: () => void, href?: string }} [props.action]
 * @param {'default'|'outline'} [props.actionVariant] overrides the variant's button style (e.g. outline inside a panel that has its own primary)
 * @param {{ label?: string, onClick?: () => void, href?: string }} [props.secondaryAction]
 * @param {string} [props.className]
 */
export function EmptyState({ variant = 'empty', icon, title, description, hint, action, actionVariant, secondaryAction, className }) {
  const Icon = icon || DEFAULT_ICON_BY_VARIANT[variant] || Inbox;
  const actionLabel = action?.label || DEFAULT_ACTION_LABEL[variant];
  const secondaryLabel = secondaryAction?.label || DEFAULT_SECONDARY_LABEL[variant];
  const shownHint = hint === undefined && variant === 'error' ? LOAD_ERROR_HINT : hint;

  return (
    <div
      role={variant === 'error' ? 'alert' : undefined}
      data-empty-state={variant}
      className={cn('flex max-w-md flex-col items-start gap-3 p-6', className)}
    >
      <span className="flex size-10 items-center justify-center bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-base font-medium text-foreground">{title}</p>
        {description && <p className="text-base text-muted-foreground">{description}</p>}
        {shownHint && <p className="text-pretty text-sm text-muted-foreground">{shownHint}</p>}
      </div>
      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center gap-2">
          {action && actionLabel && (
            <ActionButton action={action} label={actionLabel} variant={actionVariant || ACTION_BUTTON_VARIANT[variant] || 'outline'} />
          )}
          {secondaryAction && secondaryLabel && (
            <ActionButton action={secondaryAction} label={secondaryLabel} variant="ghost" />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton rows shaped like a 44px table row, for lists that are loading.
 * Announced once as "Loading" to screen readers.
 *
 * @param {object} props
 * @param {number} [props.rows=8]
 * @param {number} [props.columns=5]
 * @param {string} [props.className]
 */
export function LoadingRows({ rows = 8, columns = 5, className }) {
  const rowIndexes = Array.from({ length: rows }, (_, index) => index);
  const columnIndexes = Array.from({ length: columns }, (_, index) => index);
  return (
    <div role="status" aria-busy="true" data-loading-rows="" className={cn('w-full', className)}>
      <span className="sr-only">Loading</span>
      {rowIndexes.map((rowIndex) => (
        <div key={rowIndex} aria-hidden="true" className="flex h-11 items-center gap-4 border-b border-border px-3">
          {columnIndexes.map((columnIndex) => (
            // The first column is wider, like a name column; the others vary a little so it reads as data.
            <Skeleton key={columnIndex} className={cn('h-3', columnIndex === 0 ? 'flex-[2]' : 'flex-1', (rowIndex + columnIndex) % 3 === 0 && 'opacity-70')} />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * A loading placeholder for a panel or a block of text.
 *
 * @param {object} props
 * @param {number} [props.lines=3]
 * @param {string} [props.className]
 */
export function LoadingBlock({ lines = 3, className }) {
  const lineIndexes = Array.from({ length: lines }, (_, index) => index);
  return (
    <div role="status" aria-busy="true" data-loading-block="" className={cn('flex flex-col gap-2', className)}>
      <span className="sr-only">Loading</span>
      {lineIndexes.map((lineIndex) => (
        // The last line is shorter, like the end of a paragraph.
        <Skeleton key={lineIndex} aria-hidden="true" className={cn('h-3', lineIndex === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}
