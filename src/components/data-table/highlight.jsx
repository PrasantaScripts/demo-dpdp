import React, { createContext, useContext } from 'react';

// The active search query, shared with every cell so matches can be marked
// without each column definition receiving it as a prop.
const TableSearchContext = createContext({ query: '', searchColumnIds: new Set() });

export function TableSearchProvider({ query, searchColumnIds, children }) {
  return <TableSearchContext.Provider value={{ query, searchColumnIds }}>{children}</TableSearchContext.Provider>;
}

/** `{ query, searchColumnIds }` of the table this cell sits in. */
export function useTableSearch() {
  return useContext(TableSearchContext);
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Splits `text` into plain and matching parts (case-insensitive).
 * @returns {{ text: string, match: boolean }[]}
 */
export function splitMatches(text, query) {
  const source = String(text ?? '').normalize('NFC');
  const needle = String(query ?? '').normalize('NFC').trim();
  if (!needle || !source) return [{ text: source, match: false }];

  const parts = [];
  const pattern = new RegExp(escapeRegExp(needle), 'giu');
  let lastIndex = 0;
  let found = pattern.exec(source);
  while (found) {
    if (found.index > lastIndex) parts.push({ text: source.slice(lastIndex, found.index), match: false });
    parts.push({ text: found[0], match: true });
    lastIndex = found.index + found[0].length;
    found = pattern.exec(source);
  }
  if (lastIndex < source.length) parts.push({ text: source.slice(lastIndex), match: false });
  return parts;
}

/**
 * Text with the table's search matches wrapped in <mark>. Use it in custom
 * cells: `cell: ({ getValue }) => <Highlight text={getValue()} />`.
 * Pass `query` to override the table's own search.
 */
export function Highlight({ text, query }) {
  const tableSearch = useTableSearch();
  const activeQuery = query ?? tableSearch.query;
  const parts = splitMatches(text, activeQuery);
  if (parts.length === 1 && !parts[0].match) return <>{parts[0].text}</>;
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark key={index} className="bg-primary/15 text-foreground">{part.text}</mark>
        ) : (
          <React.Fragment key={index}>{part.text}</React.Fragment>
        )
      )}
    </>
  );
}
