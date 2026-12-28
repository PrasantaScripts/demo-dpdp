import React from 'react';
import { Inbox, RotateCcw, SearchX, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Skeleton } from '@/components/primitives/skeleton.jsx';
import { cn } from '@/lib/utils';

const SKELETON_ROW_COUNT = 8;

/** Placeholder rows while the first page loads; they keep the real column widths. */
export function SkeletonRows({ columns, density }) {
  const rows = [];
  for (let rowIndex = 0; rowIndex < SKELETON_ROW_COUNT; rowIndex += 1) {
    rows.push(
      <tr key={rowIndex} data-skeleton-row="" className={density === 'compact' ? 'h-9' : 'h-11'}>
        {columns.map((column) => (
          <td key={column.id} className="border-b border-border px-3 align-middle">
            <Skeleton className={cn('h-3', column.columnDef.meta?.kit ? 'w-4' : 'w-3/4')} />
          </td>
        ))}
      </tr>
    );
  }
  return <>{rows}</>;
}

function StateBlock({ icon: Icon, title, description, children, role }) {
  return (
    <div role={role} className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {children && <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  );
}

/**
 * The table's error state. `error` may be an Error, an axios error or a string.
 */
export function ErrorState({ error, onRetry }) {
  let detail = 'Check your connection and try again.';
  if (typeof error === 'string') detail = error;
  else if (error?.response?.data?.error?.message) detail = error.response.data.error.message;
  else if (error?.message) detail = error.message;
  return (
    <StateBlock role="alert" icon={TriangleAlert} title="This list did not load" description={detail}>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          Retry
        </Button>
      )}
    </StateBlock>
  );
}

/**
 * Nothing exists yet. `emptyState` is either a node (rendered as is) or
 * `{ title, description, action: { label, onSelect } | node }`.
 */
export function EmptyState({ emptyState }) {
  if (React.isValidElement(emptyState)) return emptyState;
  const config = emptyState || {};
  const action = config.action;
  return (
    <StateBlock icon={config.icon || Inbox} title={config.title || 'Nothing here yet'} description={config.description}>
      {action && (React.isValidElement(action) ? action : (
        <Button size="sm" onClick={action.onSelect}>{action.label}</Button>
      ))}
    </StateBlock>
  );
}

/** Records exist but none match the search, filters or view. */
export function NoResultsState({ search, onClearFilters, onSearchAllViews, allViewsLabel }) {
  const title = search ? `No results for “${search}”` : 'No rows match these filters';
  return (
    <StateBlock icon={SearchX} title={title} description="Try fewer filters or a shorter search.">
      <Button variant="outline" size="sm" onClick={onClearFilters}>Clear filters</Button>
      {onSearchAllViews && (
        <Button variant="ghost" size="sm" onClick={onSearchAllViews}>{allViewsLabel || 'Search all statuses'}</Button>
      )}
    </StateBlock>
  );
}
