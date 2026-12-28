// Colours for the code blocks (CodeBlock.jsx): comments and quoted strings,
// nothing else. The pieces join back into exactly the original text, so the
// Copy button copies what is on screen.

// A quoted string ('…' or "…") or a comment (// to the end of the line, or
// an HTML comment). Strings come first in the alternation, but the earliest
// match wins: "// it's" is a comment, and "https://…" inside quotes a string.
const TOKEN = /('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|(\/\/.*|<!--.*?(?:-->|$))/g;

/**
 * @param {string} code
 * @param {string} lang  'js' | 'html' | 'php' | 'shell' | 'python' — shell and python lines starting
 *                       with # are comments
 * @returns {{ text: string, kind: 'plain' | 'string' | 'comment' }[]}
 */
export function highlight(code, lang) {
  const pieces = [];
  const lines = String(code).split('\n');
  lines.forEach((line, index) => {
    if (index > 0) pieces.push({ text: '\n', kind: 'plain' });
    if ((lang === 'shell' || lang === 'python') && /^\s*#/.test(line)) {
      pieces.push({ text: line, kind: 'comment' });
      return;
    }
    let last = 0;
    for (const match of line.matchAll(TOKEN)) {
      if (match.index > last) pieces.push({ text: line.slice(last, match.index), kind: 'plain' });
      pieces.push({ text: match[0], kind: match[1] ? 'string' : 'comment' });
      last = match.index + match[0].length;
    }
    if (last < line.length) pieces.push({ text: line.slice(last), kind: 'plain' });
  });
  return pieces;
}
