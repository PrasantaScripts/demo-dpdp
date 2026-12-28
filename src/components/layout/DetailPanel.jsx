import React, { useId } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/primitives/tabs.jsx';
import { useDetailPresentation } from './ListDetailLayout.jsx';
import { cn } from '@/lib/utils.js';

/**
 * The detail side of a list/detail screen (docs/DESIGN.md §6): a fixed title
 * and actions bar, optional underline tabs, and a body that scrolls on its own.
 *
 *   <DetailPanel
 *     eyebrow="DSAR-2026-126 · S.11(1)"
 *     title="Access request from सुनीता शर्मा"
 *     meta={<StatusBadge status="in_progress" />}
 *     actions={<Button>Respond</Button>}
 *     tabs={[
 *       { value: 'overview', label: 'Overview', content: <Overview /> },
 *       { value: 'evidence', label: 'Evidence', count: 3, content: <Evidence /> }
 *     ]}
 *     onClose={clearSelection}
 *   />
 *
 * Without `tabs`, `children` is the scrolling body. Tabs are uncontrolled
 * unless `activeTab` and `onTabChange` are given (e.g. to mirror ?tab= in the URL).
 */
export function DetailPanel({
  eyebrow,
  title,
  meta,
  actions,
  tabs = null,
  defaultTab,
  activeTab,
  onTabChange,
  children,
  onClose,
  className
}) {
  const titleId = useId();
  const presentation = useDetailPresentation();
  const inSheet = presentation === 'sheet';
  // The sheet already has a close button in its corner, so ours would be a duplicate.
  const showCloseButton = Boolean(onClose) && !inSheet;
  const hasTabs = Array.isArray(tabs) && tabs.length > 0;

  return (
    <section
      aria-labelledby={titleId}
      data-slot="detail-panel"
      className={cn('flex h-full min-h-0 min-w-0 flex-1 flex-col', className)}
    >
      <header
        className={cn(
          'shrink-0 px-6 py-4',
          // With tabs, the tab list's own bottom border is the divider (no double border).
          !hasTabs && 'border-b border-border',
          // Keeps the actions clear of the sheet's close button.
          inSheet && 'pr-14'
        )}
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {eyebrow && <div className="mb-1 font-mono text-xs text-muted-foreground">{eyebrow}</div>}
            <h2
              id={titleId}
              className="line-clamp-2 break-words text-lg font-semibold text-foreground"
              title={typeof title === 'string' ? title : undefined}
            >
              {title}
            </h2>
            {meta && <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div>}
          </div>
          {(actions || showCloseButton) && (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              {actions}
              {showCloseButton && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Close details"
                  className="text-muted-foreground"
                  onClick={onClose}
                >
                  <X aria-hidden="true" />
                </Button>
              )}
            </div>
          )}
        </div>
      </header>

      {hasTabs ? (
        <DetailTabs
          tabs={tabs}
          defaultTab={defaultTab}
          activeTab={activeTab}
          onTabChange={onTabChange}
        />
      ) : (
        // Focusable, like a tab panel, so the keyboard can scroll a body that has
        // no links or buttons of its own (WCAG 2.1.1, axe scrollable-region-focusable).
        <div
          className="relative min-h-0 flex-1 overflow-y-auto px-6 py-5 focus-visible:outline-offset-[-2px]"
          data-scroll-region="detail"
          role="group"
          aria-labelledby={titleId}
          tabIndex={0}
        >
          {children}
        </div>
      )}
    </section>
  );
}

/** Underline tabs; only the active tab's content is mounted, and it scrolls. */
function DetailTabs({ tabs, defaultTab, activeTab, onTabChange }) {
  const isControlled = activeTab !== undefined;
  const rootProps = isControlled
    ? { value: activeTab, onValueChange: onTabChange }
    : { defaultValue: defaultTab ?? tabs[0].value, onValueChange: onTabChange };

  return (
    <Tabs {...rootProps} className="flex min-h-0 flex-1 flex-col">
      <TabsList className="flex w-full shrink-0 justify-start px-6">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
            {tab.count != null && (
              <>
                {' '}
                <span className="ml-1 text-xs tabular-nums text-muted-foreground">{tab.count}</span>
              </>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent
          key={tab.value}
          value={tab.value}
          className="relative mt-0 min-h-0 flex-1 overflow-y-auto px-6 py-5 focus-visible:ring-inset focus-visible:ring-offset-0"
          data-scroll-region="detail"
        >
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
