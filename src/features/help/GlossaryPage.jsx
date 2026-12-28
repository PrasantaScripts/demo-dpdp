import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input } from '@/components/primitives/input.jsx';
import { GLOSSARY } from '@/content/help/glossary.js';
import { normaliseForSearch } from '@/content/help/search.js';
import { cn } from '@/lib/utils.js';
import { ClauseLink, HelpPageTitle } from './helpUi.jsx';

function matchesTerm(term, normalisedQuery) {
  if (!normalisedQuery) return true;
  const text = normaliseForSearch([term.term, term.meaning, term.clause || '', ...(term.also || [])].join(' '));
  return text.includes(normalisedQuery);
}

export function GlossaryPage() {
  const { hash } = useLocation();
  const [query, setQuery] = useState('');
  const targetId = decodeURIComponent(hash.replace(/^#/, ''));
  const normalisedQuery = normaliseForSearch(query.trim());
  const terms = GLOSSARY.filter((term) => matchesTerm(term, normalisedQuery));

  // A link such as /help/glossary#withdrawal scrolls its term into view.
  useEffect(() => {
    if (!targetId) return;
    const element = document.getElementById(targetId);
    if (element) element.scrollIntoView({ block: 'start' });
  }, [targetId]);

  return (
    <div className="max-w-[720px]">
      <HelpPageTitle title="Glossary" description="The DPDP words this desk uses, in plain language, with the clause each one comes from." />

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter terms" aria-label="Filter terms" className="h-8 pl-9 text-sm" />
      </div>

      {terms.length === 0 ? (
        <p className="border-y border-border py-6 text-base text-muted-foreground" role="status">No term matches "{query.trim()}".</p>
      ) : (
        <dl className="divide-y divide-border border-y border-border">
          {terms.map((term) => (
            <div
              key={term.id}
              id={term.id}
              aria-current={term.id === targetId ? 'true' : undefined}
              className={cn('grid scroll-mt-4 gap-1 px-2 py-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6', term.id === targetId && 'bg-[var(--state-hover)]')}
            >
              <dt className="self-start text-base font-medium text-foreground">
                {term.term}
              </dt>
              <dd className="grid gap-2">
                <p className="text-base text-foreground">{term.meaning}</p>
                {term.clause && <div><ClauseLink clause={term.clause} /></div>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
