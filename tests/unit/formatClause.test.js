// formatClause (web/src/lib/formatClause.js): one way to write a DPDP clause
// everywhere (phase6-review R-14). Every input shape found in the data.
import { describe, it, expect } from 'vitest';
import { clauseHref, formatClause } from '../../src/lib/formatClause.js';
import { CLAUSES } from '../../src/fixtures/clauses.js';
import { GLOSSARY } from '../../src/content/help/glossary.js';
import { GUIDES } from '../../src/content/help/guides.js';
import { PAGE_HELP } from '../../src/content/help/pages.js';
import { DPDP_ESSENTIALS } from '../../src/content/login.js';

describe('R-14 formatClause writes every clause as S.6(1)', () => {
  it('the Clause ↔ Control register form "6(1)" gains the "S." prefix', () => {
    expect(formatClause('6(1)')).toBe('S.6(1)');
    expect(formatClause('1(1)')).toBe('S.1(1)');
    expect(formatClause('2')).toBe('S.2');
    expect(formatClause('10(2)(a)')).toBe('S.10(2)(a)');
    expect(formatClause('5(1)(iii)')).toBe('S.5(1)(iii)');
    expect(formatClause('7(a)')).toBe('S.7(a)');
    expect(formatClause('18–20')).toBe('S.18–20');
    expect(formatClause('18-20')).toBe('S.18–20');
  });

  it('the canonical form is unchanged', () => {
    for (const clause of ['S.6(1)', 'S.5', 'S.8(10)', 'S.5(1)(ii)', 'S.11–14', 'S.16']) {
      expect(formatClause(clause)).toBe(clause);
    }
  });

  it('other ways people write a section: lower case, no dot, spaces, "Sec", "Section"', () => {
    expect(formatClause('s6(1)')).toBe('S.6(1)');
    expect(formatClause('S6(1)')).toBe('S.6(1)');
    expect(formatClause('s.6(1)')).toBe('S.6(1)');
    expect(formatClause('S. 6(1)')).toBe('S.6(1)');
    expect(formatClause('S.6 (1)')).toBe('S.6(1)');
    expect(formatClause(' 6 ( 1 ) ')).toBe('S.6(1)');
    expect(formatClause('Sec 8')).toBe('S.8');
    expect(formatClause('sec. 8(7)')).toBe('S.8(7)');
    expect(formatClause('Section 6(4)')).toBe('S.6(4)');
  });

  it('the agents\' dashed references', () => {
    expect(formatClause('DPDP-Sec-6-1')).toBe('S.6(1)');
    expect(formatClause('DPDP-Sec-8-7')).toBe('S.8(7)');
    expect(formatClause('DPDP-Sec-11-1-b')).toBe('S.11(1)(b)');
    expect(formatClause('DPDP-Sec-7a')).toBe('S.7(a)');
    expect(formatClause('DPDP-Sec-5')).toBe('S.5');
    expect(formatClause('dpdp-sec-6')).toBe('S.6');
  });

  it('rules are "Rule n"', () => {
    expect(formatClause('DPDP-Rule-3')).toBe('Rule 3');
    expect(formatClause('DPDP-Rule6')).toBe('Rule 6');
    expect(formatClause('Rule 13')).toBe('Rule 13');
    expect(formatClause('rule 3(1)')).toBe('Rule 3(1)');
  });

  it('several references joined by "·" are each formatted', () => {
    expect(formatClause('S.6(7) · S.8(7)')).toBe('S.6(7) · S.8(7)');
    expect(formatClause('6(7)·8(7)')).toBe('S.6(7) · S.8(7)');
    expect(formatClause('S.5(1)(ii) · (iii)')).toBe('S.5(1)(ii) · (iii)');
  });

  it('what is not a section or rule passes through, and empty is empty', () => {
    expect(formatClause('Sch.1')).toBe('Sch.1');
    expect(formatClause('Contract')).toBe('Contract');
    expect(formatClause('V-2026-014')).toBe('V-2026-014');
    expect(formatClause('CTRL-001')).toBe('CTRL-001');
    expect(formatClause('C11')).toBe('C11');
    expect(formatClause('lint.name')).toBe('lint.name');
    expect(formatClause('')).toBe('');
    expect(formatClause('   ')).toBe('');
    expect(formatClause(null)).toBe('');
    expect(formatClause(undefined)).toBe('');
  });

  it('clauseHref searches the register for the canonical form', () => {
    expect(clauseHref('6(1)')).toBe('/clauses?q=S.6(1)');
    expect(clauseHref('DPDP-Rule-3')).toBe('/clauses?q=Rule%203');
  });

  it('every clause in the register fixture comes out as S.n, or unchanged when it is not a section', () => {
    for (const chapter of CLAUSES.chapters) {
      for (const row of chapter.rows) {
        const shown = formatClause(row.clause);
        if (row.clause === 'Sch.1') expect(shown).toBe('Sch.1');
        else expect(shown, row.clause).toMatch(/^S\.\d/);
      }
    }
  });

  it('the help content and the sign-in page already write clauses canonically', () => {
    const written = [];
    for (const term of GLOSSARY) if (term.clause) written.push(term.clause);
    for (const guide of GUIDES) written.push(...guide.clauses);
    for (const help of Object.values(PAGE_HELP)) written.push(...help.clauses);
    for (const item of DPDP_ESSENTIALS) written.push(item.clause);
    for (const clause of written) expect(formatClause(clause)).toBe(clause);
  });
});
