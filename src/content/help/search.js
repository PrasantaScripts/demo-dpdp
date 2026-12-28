// Simple client-side search over the bundled help content: guides, glossary
// terms, "About this page" entries and the Help centre's own pages
// (docs/SCREEN_SPECS.md §14). No request is made; everything is in the bundle.

import { GUIDES } from './guides.js';
import { GLOSSARY } from './glossary.js';
import { PAGE_HELP } from './pages.js';

/**
 * @typedef {Object} HelpArticle
 * @property {string} id
 * @property {'guide'|'term'|'page'} kind
 * @property {string} title
 * @property {string} summary
 * @property {string} href      where the article opens
 * @property {string} keywords  extra words that match but are not shown
 * @property {string} body      the rest of the text, matched with less weight
 */

const KIND_LABELS = { guide: 'Guide', term: 'Glossary', page: 'Page help' };

/** "Guide", "Glossary" or "Page help". */
export function helpKindLabel(kind) {
  return KIND_LABELS[kind] || 'Help';
}

function guideBody(guide) {
  const parts = [];
  for (const section of guide.sections) {
    parts.push(section.heading);
    for (const paragraph of section.paragraphs || []) parts.push(paragraph);
    for (const step of section.steps || []) parts.push(step);
  }
  return parts.join(' ');
}

/** Every searchable help article, built once from the content files. */
function buildArticles() {
  const articles = [];
  for (const guide of GUIDES) {
    articles.push({
      id: `guide:${guide.id}`,
      kind: 'guide',
      title: guide.title,
      summary: guide.summary,
      href: `/help/guides/${guide.id}`,
      keywords: guide.clauses.join(' '),
      body: guideBody(guide)
    });
  }
  for (const term of GLOSSARY) {
    articles.push({
      id: `term:${term.id}`,
      kind: 'term',
      title: term.term,
      summary: term.meaning,
      href: `/help/glossary#${term.id}`,
      keywords: [term.clause || '', ...(term.also || [])].join(' '),
      body: ''
    });
  }
  for (const [path, help] of Object.entries(PAGE_HELP)) {
    // The Help centre's own pages are reached from its navigation.
    if (path === '/help' || path.startsWith('/help/')) continue;
    articles.push({
      id: `page:${path}`,
      kind: 'page',
      title: `About ${help.title}`,
      summary: help.purpose,
      href: path,
      keywords: [...help.clauses, ...help.terms.map((entry) => entry.term)].join(' '),
      body: [...help.steps, ...help.terms.map((entry) => entry.meaning)].join(' ')
    });
  }
  return articles;
}

export const HELP_ARTICLES = Object.freeze(buildArticles());

/** Lower case and NFC, so Devanagari and Bengali match as typed. */
export function normaliseForSearch(text) {
  return String(text || '').normalize('NFC').toLowerCase();
}

/**
 * Articles matching `query`, best first. Each word of the query must appear
 * somewhere in the article; a match in the title counts most, then the
 * summary and keywords, then the body.
 * @param {string} query
 * @param {HelpArticle[]} [articles]
 * @returns {HelpArticle[]}
 */
export function searchHelp(query, articles = HELP_ARTICLES) {
  const words = normaliseForSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const scored = [];
  for (const article of articles) {
    const title = normaliseForSearch(article.title);
    const summary = normaliseForSearch(`${article.summary} ${article.keywords}`);
    const body = normaliseForSearch(article.body);
    let score = 0;
    let everyWordFound = true;
    for (const word of words) {
      if (title.includes(word)) score += 3;
      else if (summary.includes(word)) score += 2;
      else if (body.includes(word)) score += 1;
      else everyWordFound = false;
    }
    if (everyWordFound) scored.push({ article, score });
  }

  // Highest score first; ties keep the content order (guides, terms, pages).
  scored.sort((left, right) => right.score - left.score);
  return scored.map((entry) => entry.article);
}
