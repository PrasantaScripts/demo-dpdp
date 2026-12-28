import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/primitives/dialog.jsx';
import { POLICY_TITLES } from '@/lib/policies.js';
import { SCHEDULED_LANGUAGES } from '@/fixtures/languages.js';
import { cn } from '@/lib/utils';

// Demo only: the published text as customers read it. The real app opens the
// public page its server serves; the demo has no server.

const nativeName = (code) => SCHEDULED_LANGUAGES.find((language) => language.code === code)?.native || code;

/** Blocks parted by blank lines: "- " lines are a list, a short line without punctuation is a heading. */
function TextBlock({ block }) {
  const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return null;
  if (lines.every((line) => line.startsWith('- '))) {
    return <ul className="list-disc space-y-1 pl-5">{lines.map((line) => <li key={line}>{line.slice(2)}</li>)}</ul>;
  }
  if (lines.length === 1 && lines[0].length <= 80 && !/[.:;!?।]$/.test(lines[0])) {
    return <h3 className="pt-2 font-semibold">{lines[0]}</h3>;
  }
  return <p>{lines.join(' ')}</p>;
}

export function PublishedTextDialog({ kind, published }) {
  const languages = Object.keys(published.body_by_language);
  const [chosen, setChosen] = useState('en');
  const language = languages.includes(chosen) ? chosen : 'en';
  // The first line repeats the title, which the dialog already shows.
  const blocks = published.body_by_language[language].split(/\n\s*\n/);
  const title = published.title_by_language[language] || POLICY_TITLES[kind];
  const shown = blocks[0]?.trim() === title ? blocks.slice(1) : blocks;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="ml-auto"><Eye aria-hidden="true" />View published text</Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-[720px]">
        <DialogTitle lang={language}>{title}</DialogTitle>
        <DialogDescription>{`Version ${published.version}, as customers read it.`}</DialogDescription>
        {languages.length > 1 && (
          <div role="group" aria-label="Language" className="flex gap-1">
            {languages.map((code) => (
              <button key={code} type="button" lang={code} aria-pressed={code === language} onClick={() => setChosen(code)}
                className={cn('state-layer h-7 border border-input px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', code === language && 'border-primary')}>
                {nativeName(code)}
              </button>
            ))}
          </div>
        )}
        <div lang={language} tabIndex={0} className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-2 text-sm text-foreground">
          {/* eslint-disable-next-line react/no-array-index-key */}
          {shown.map((block, index) => <TextBlock key={index} block={block} />)}
        </div>
      </DialogContent>
    </Dialog>
  );
}
