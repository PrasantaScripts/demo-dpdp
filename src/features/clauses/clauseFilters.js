// Search and filters of the Clause ↔ Control register (SCREEN_SPECS §1).
// Pure functions; the state lives in the URL (?q=, ?ob=, ?map=).
import { formatClause } from '@/lib/formatClause.js';

export const OBLIGATIONS = ['Fiduciary', 'Principal', 'Institutional'];
export const MAPPING_CHOICES = [
  { value: 'all', label: 'All' },
  { value: 'mapped', label: 'Mapped' },
  { value: 'unmapped', label: 'Unmapped' }
];

/** Search: clause, requirement, its text and control IDs, ignoring case. */
function matchesSearch(row, needle) {
  if (!needle) return true;
  // The clause as shown ("S.6(1)") and as the register sends it (some say
  // just "6(1)"), so "S.6(1)", "6(1)" and "s.6" all find it.
  if (formatClause(row.clause).toLowerCase().includes(needle)) return true;
  if (String(row.clause).toLowerCase().includes(needle)) return true;
  if (String(row.req).toLowerCase().includes(needle)) return true;
  if (String(row.desc).toLowerCase().includes(needle)) return true;
  for (const control of row.controls || []) {
    if (String(control).toLowerCase().includes(needle)) return true;
  }
  return false;
}

/**
 * The chapters with only the rows that pass the search and filters; chapters
 * left without rows are dropped. Chapter headers keep their own totals.
 * @param {{ search: string, obligation: string, mapping: string }} filters
 */
export function filterChapters(chapters, { search, obligation, mapping }) {
  const needle = String(search || '').trim().toLowerCase();
  const result = [];
  for (const chapter of chapters || []) {
    const rows = [];
    for (const row of chapter.rows || []) {
      const controlCount = (row.controls || []).length;
      if (obligation && obligation !== 'all' && row.ob !== obligation) continue;
      if (mapping === 'mapped' && controlCount === 0) continue;
      if (mapping === 'unmapped' && controlCount > 0) continue;
      if (!matchesSearch(row, needle)) continue;
      rows.push(row);
    }
    if (rows.length > 0) result.push({ ...chapter, rows });
  }
  return result;
}

export function countRows(chapters) {
  let total = 0;
  for (const chapter of chapters || []) total += (chapter.rows || []).length;
  return total;
}

/** "Chapter IV — Special Provisions" → "IV — Special Provisions"; the Rules "chapter" stays as is. */
export function chapterShortTitle(chapter) {
  return String(chapter?.title || '').replace(/^Chapter\s+/, '');
}

/** The line under a clause sheet's title: the Act and chapter, or the Rules on their own. */
export function clauseSource(chapter) {
  if (chapter?.key === 'R') return chapterShortTitle(chapter);
  return `DPDP Act, 2023 · ${chapterShortTitle(chapter)}`;
}
