import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils.js';
import { highlight } from './codeHighlight.js';

// A code sample with its language and a Copy button (SDK guide, Analysis runs).
// It follows the theme: a muted surface with foreground text, comments in the
// muted colour and quoted strings in the info colour, which both pass 4.5:1
// on that surface in light and dark (docs/DESIGN.md §2.6). The Copy button
// copies exactly what is shown: the colouring only wraps the text in spans.

const LANGUAGE_LABELS = { js: 'JavaScript', html: 'HTML', php: 'PHP', shell: 'Terminal', python: 'Python' };
const COPIED_FOR_MS = 1500;

const TOKEN_CLASS = {
  comment: 'italic text-muted-foreground',
  string: 'text-info'
};

export function CodeBlock({ code, lang, className, maxHeightClass }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    } catch {
      // No clipboard (an http page other than this machine): the code is
      // still there to select by hand.
    }
  }

  return (
    <div data-code-block="" className={cn('min-w-0 border border-border bg-muted', className)}>
      <div className="flex h-8 items-center justify-between border-b border-border px-3">
        <span className="text-xs text-muted-foreground">{LANGUAGE_LABELS[lang] || 'Code'}</span>
        <button
          type="button"
          onClick={copy}
          className="state-layer inline-flex h-6 items-center gap-1 px-1.5 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className={cn('m-0 overflow-x-auto whitespace-pre px-4 py-3 font-mono text-xs leading-5 text-foreground', maxHeightClass)}>
        {highlight(code, lang).map((piece, index) => (piece.kind === 'plain'
          // eslint-disable-next-line react/no-array-index-key
          ? <React.Fragment key={index}>{piece.text}</React.Fragment>
          // eslint-disable-next-line react/no-array-index-key
          : <span key={index} data-token={piece.kind} className={TOKEN_CLASS[piece.kind]}>{piece.text}</span>))}
      </pre>
    </div>
  );
}

/** Inline `code` in running text. */
export function InlineCode({ children }) {
  return <code className="break-words border border-border bg-muted px-1 py-px font-mono text-xs text-foreground">{children}</code>;
}
