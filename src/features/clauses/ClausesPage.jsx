import React, { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ListTree, Search } from 'lucide-react';
import { ScreenLayout, PageHeader, PageBody } from '@/components/layout/PageHeader.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { ToggleGroup, ToggleGroupItem } from '@/components/primitives/toggle-group.jsx';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/primitives/dropdown-menu.jsx';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut.js';
import { UiScreen } from '@/features/rca/UiScreen.jsx';
import { countRows, filterChapters, MAPPING_CHOICES, OBLIGATIONS } from './clauseFilters.js';
import { ChapterSection } from './ChapterSection.jsx';
import { ClauseSheet } from './ClauseSheet.jsx';

// Clause ↔ Control (SCREEN_SPECS §8): the DPDP Act and Rules mapped to the
// control library (GET /ui/clauses), chapter by chapter in one scroll area.
// Search and filters live in the URL, so other screens can link to a clause
// (/clauses?q=S.6(1)).

export function ClausesPage() {
  return <UiScreen page="clauses">{(data) => <ClauseRegister clauses={data.clauses} controls={data.controls || {}} />}</UiScreen>;
}

const SEGMENT_CLASS = 'h-full border-l border-input px-2.5 first:border-l-0';

/** A small segmented control: the current choice is pressed, there is always one. */
function Segmented({ label, value, choices, onChange }) {
  return (
    <ToggleGroup
      type="single"
      size="sm"
      value={value}
      onValueChange={(next) => { if (next) onChange(next); }}
      aria-label={label}
      // On a phone a long control scrolls sideways inside itself.
      className="h-8 max-w-full shrink-0 gap-0 overflow-x-auto whitespace-nowrap border border-input"
    >
      {choices.map((choice) => (
        <ToggleGroupItem key={choice.value} value={choice.value} className={SEGMENT_CLASS}>{choice.label}</ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function ChapterJumpMenu({ chapters, onJump }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm"><ListTree aria-hidden="true" />Jump to chapter<ChevronDown aria-hidden="true" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {chapters.map((chapter) => (
          <DropdownMenuItem key={chapter.key} onSelect={() => onJump(chapter.key)}>{chapter.title}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ClauseRegister({ clauses, controls }) {
  usePageMeta({ title: 'Clause ↔ Control', crumb: clauses.crumb });
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') || '';
  const obligation = OBLIGATIONS.includes(searchParams.get('ob')) ? searchParams.get('ob') : 'all';
  const mapping = MAPPING_CHOICES.some((choice) => choice.value === searchParams.get('map')) ? searchParams.get('map') : 'all';
  const [selection, setSelection] = useState(null);
  const searchRef = useRef(null);
  const scrollRef = useRef(null);
  useKeyboardShortcut('/', (event) => { event.preventDefault(); searchRef.current?.focus(); });

  const allChapters = clauses.chapters || [];
  const chapters = useMemo(() => filterChapters(allChapters, { search, obligation, mapping }), [allChapters, search, obligation, mapping]);
  const totalCount = countRows(allChapters);
  const shownCount = countRows(chapters);

  // One URL parameter at a time; the defaults ("all", empty search) are left out.
  function setParam(name, value) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (!value || value === 'all') next.delete(name);
      else next.set(name, value);
      return next;
    }, { replace: true });
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams(), { replace: true });
  }

  function jumpToChapter(chapterKey) {
    const section = scrollRef.current?.querySelector(`[data-chapter="${chapterKey}"]`);
    section?.scrollIntoView({ block: 'start' });
  }

  return (
    <ScreenLayout>
      <PageHeader actions={<ChapterJumpMenu chapters={chapters} onJump={jumpToChapter} />}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(event) => setParam('q', event.target.value)}
            placeholder="Search clause, requirement or control ID…"
            aria-label="Search clauses"
            className="h-8 pl-8 text-sm"
          />
        </div>
        <Segmented
          label="Obligation"
          value={obligation}
          choices={[{ value: 'all', label: 'All obligations' }, ...OBLIGATIONS.map((value) => ({ value, label: value }))]}
          onChange={(value) => setParam('ob', value)}
        />
        <Segmented label="Mapping" value={mapping} choices={MAPPING_CHOICES} onChange={(value) => setParam('map', value)} />
        <p className="text-sm tabular-nums text-muted-foreground">{shownCount} of {totalCount} clauses shown</p>
      </PageHeader>
      <PageBody>
        {/* One scroll area for every chapter; the chapter headers stick to its top. */}
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto" data-scroll-region="clauses">
          {shownCount === 0 ? (
            <EmptyState
              variant={totalCount === 0 ? 'empty' : 'no-results'}
              title={totalCount === 0 ? 'No clauses mapped in this analysis run' : 'No clauses match these filters'}
              description={totalCount === 0 ? undefined : 'Try a shorter search or fewer filters.'}
              secondaryAction={totalCount === 0 ? undefined : { onClick: clearFilters }}
              className="m-6"
            />
          ) : (
            chapters.map((chapter) => (
              <ChapterSection
                key={chapter.key}
                chapter={chapter}
                controls={controls}
                search={search.trim().toLowerCase()}
                onOpenClause={(clauseChapter, row) => setSelection({ chapter: clauseChapter, row })}
              />
            ))
          )}
        </div>
      </PageBody>
      <ClauseSheet selection={selection} controls={controls} onClose={() => setSelection(null)} />
    </ScreenLayout>
  );
}
