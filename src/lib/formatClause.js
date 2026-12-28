// One way to write a DPDP clause everywhere it is shown (docs/DESIGN.md §1,
// phase6-review R-14): a section of the Act is "S.6(1)", a rule is "Rule 3".
//
// The data writes clauses several ways:
//   agents          "DPDP-Sec-6-1", "DPDP-Sec-11-1-b", "DPDP-Sec-7a", "DPDP-Rule-3", "DPDP-Rule6"
//   the register    "6(1)", "10(2)(a)", "18–20" (Clause ↔ Control rows)
//   people / docs   "S.6(1)", "s6(1)", "S. 6 (1)", "Section 6(1)", "sec 6(1)", "rule 3"
//   several at once "S.6(7) · S.8(7)"
// Anything that is not a section or a rule ("Sch.1", "Contract", an id) is
// returned trimmed and otherwise unchanged.

const AGENT_SECTION = /^DPDP-Sec-?/i;
const AGENT_RULE = /^DPDP-Rule-?/i;

// An optional "S." / "S" / "Sec." / "Section" prefix, then the number with its
// sub-clauses: "6", "6(1)", "10(2)(a)", "7a", or a range "18–20".
const SECTION = /^(?:s(?:ec(?:tion)?)?\.?\s*)?(\d+[a-z]?(?:\s*\(\s*[0-9a-z]+\s*\))*(?:\s*[–-]\s*\d+)?)$/i;
const RULE = /^rule\s*\.?\s*(\d+(?:\s*\(\s*[0-9a-z]+\s*\))*)$/i;

/** "6-1-b" → "6(1)(b)", "7a" → "7(a)", "8" → "8" (the agents' dashed form). */
function dashedToBrackets(rest) {
  const parts = rest.split('-').filter(Boolean);
  if (parts.length === 0) return '';
  // The first part may carry a letter straight after the number ("7a").
  const firstMatch = /^(\d+)([a-z]*)$/i.exec(parts[0]);
  let label = firstMatch ? firstMatch[1] : parts[0];
  if (firstMatch && firstMatch[2]) label += `(${firstMatch[2]})`;
  for (const part of parts.slice(1)) label += `(${part})`;
  return label;
}

/** "6 ( 1 )" → "6(1)", "7a" → "7(a)", "18 - 20" → "18–20". */
function tidyNumber(number) {
  let tidy = number.replace(/\s+/g, '').replace('-', '–');
  const letterAfterNumber = /^(\d+)([a-z])(?=\(|$)/i.exec(tidy);
  if (letterAfterNumber) tidy = `${letterAfterNumber[1]}(${letterAfterNumber[2]})${tidy.slice(letterAfterNumber[0].length)}`;
  return tidy;
}

function formatOne(text) {
  if (AGENT_SECTION.test(text)) return `S.${dashedToBrackets(text.replace(AGENT_SECTION, ''))}`;
  if (AGENT_RULE.test(text)) return `Rule ${dashedToBrackets(text.replace(AGENT_RULE, ''))}`;
  const section = SECTION.exec(text);
  if (section) return `S.${tidyNumber(section[1])}`;
  const rule = RULE.exec(text);
  if (rule) return `Rule ${tidyNumber(rule[1])}`;
  return text;
}

/**
 * A clause reference in its canonical form: "S.6(1)", "Rule 3".
 * Several references joined by "·" are each formatted ("S.6(7) · S.8(7)").
 * @param {string|null|undefined} rawClause
 * @returns {string} '' for an empty value
 */
export function formatClause(rawClause) {
  const text = String(rawClause ?? '').trim();
  if (!text) return '';
  const parts = text.split('·').map((part) => part.trim()).filter(Boolean);
  return parts.map(formatOne).join(' · ');
}

/** Where a clause opens on the Clause ↔ Control page (its search box). */
export function clauseHref(rawClause) {
  return `/clauses?q=${encodeURIComponent(formatClause(rawClause))}`;
}
