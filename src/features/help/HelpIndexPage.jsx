import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { Input } from '@/components/primitives/input.jsx';
import { GUIDES } from '@/content/help/guides.js';
import { helpKindLabel, searchHelp } from '@/content/help/search.js';
import { supportContactAction } from '@/config/deploymentConfig.js';
import { guideIcon, HELP_PAGES } from './helpNav.js';
import { ExternalLink, HelpBlock, HelpPageTitle } from './helpUi.jsx';
import { useGettingStarted } from './useGettingStarted.js';

const ROW_LINK_CLASS = 'state-layer flex items-center gap-3 px-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring';

function SearchResults({ query }) {
  const results = searchHelp(query);
  if (results.length === 0) {
    return (
      <p className="border-y border-border py-6 text-base text-muted-foreground" role="status">
        No help matches "{query}". Try a shorter word, such as "consent" or "notice".
      </p>
    );
  }
  return (
    <section aria-label="Search results">
      <p className="mb-2 text-sm text-muted-foreground" role="status">
        <span className="tabular-nums">{results.length}</span> {results.length === 1 ? 'article matches' : 'articles match'} "{query}"
      </p>
      <ul className="divide-y divide-border border-y border-border">
        {results.map((article) => (
          <li key={article.id}>
            <Link to={article.href} className={ROW_LINK_CLASS}>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex items-baseline gap-2">
                  <span className="text-base font-medium text-foreground">{article.title}</span>
                  <span className="text-xs text-muted-foreground">{helpKindLabel(article.kind)}</span>
                </span>
                <span className="line-clamp-2 text-sm text-muted-foreground">{article.summary}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GettingStartedSummary() {
  const { doneCount, total } = useGettingStarted();
  return (
    <Link to="/help/getting-started" className={`${ROW_LINK_CLASS} border border-border`}>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-base font-medium text-foreground">Getting started</span>
        <span className="text-sm text-muted-foreground">
          Connect sources · Build the lineage graph · Review your RoPA · Fix violations · Run requests and consent
        </span>
      </span>
      <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{doneCount} of {total} done</span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}

export function HelpIndexPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const contact = supportContactAction();
  const referencePages = HELP_PAGES.filter((page) => !['/help', '/help/getting-started'].includes(page.path));

  function onQueryChange(event) {
    const next = new URLSearchParams(searchParams);
    if (event.target.value) next.set('q', event.target.value);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="max-w-[720px]">
      <HelpPageTitle title="How can we help?" description="Guides for each module, the DPDP glossary and the keyboard shortcuts. Everything here is bundled with the desk and works offline." />

      <div className="relative mb-8">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          value={query}
          onChange={onQueryChange}
          placeholder='Search help, e.g. "withdraw" or "DSAR"'
          aria-label="Search help"
          className="h-10 pl-9 text-base"
        />
      </div>

      {query.trim() ? <SearchResults query={query.trim()} /> : (
        <>
          <HelpBlock title="Start here">
            <GettingStartedSummary />
          </HelpBlock>

          <HelpBlock title="Guides">
            <ul className="grid border-t border-border sm:grid-cols-2">
              {GUIDES.map((guide) => {
                const Icon = guideIcon(guide);
                return (
                  <li key={guide.id} className="border-b border-border sm:odd:border-r">
                    <Link to={`/help/guides/${guide.id}`} className={`${ROW_LINK_CLASS} h-full items-start`}>
                      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="grid min-w-0 gap-0.5">
                        <span className="text-sm font-medium text-foreground">{guide.title}</span>
                        <span className="text-sm text-muted-foreground">{guide.summary}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </HelpBlock>

          <HelpBlock title="Reference">
            <ul className="divide-y divide-border border-y border-border">
              {referencePages.map((page) => {
                const Icon = page.icon;
                return (
                  <li key={page.path}>
                    <Link to={page.path} className={ROW_LINK_CLASS}>
                      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="text-sm font-medium text-foreground">{page.label}</span>
                      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{page.description}</span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </HelpBlock>

          <HelpBlock title="Contact Humaineeti">
            <p className="text-base text-muted-foreground">
              For access to a module, a question about your deployment, or a problem you cannot solve here:{' '}
              {contact.kind === 'link'
                ? <ExternalLink href={contact.href}>{contact.label}</ExternalLink>
                : <span className="text-foreground">{contact.label}</span>}
            </p>
          </HelpBlock>
        </>
      )}
    </div>
  );
}
