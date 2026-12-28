import React from 'react';
import { FileText } from 'lucide-react';
import { GenerateNoticesButton, GenerateNoticesStatus } from './GenerateNotices.jsx';

/**
 * An application with purposes but no notice at all: one message and the two
 * ways to make notices (Generate notices here, New notice in the page header),
 * instead of a "Needs a notice" row per purpose (2026-11-16).
 */
export function NoNoticesYet({ gapCount, appName, generator }) {
  const purposeWord = gapCount === 1 ? 'purpose' : 'purposes';
  const needWord = gapCount === 1 ? 'needs' : 'need';
  return (
    <div data-testid="no-notices-yet" className="flex max-w-2xl flex-col items-start gap-4 px-6 py-10">
      <span className="flex size-10 items-center justify-center bg-muted text-muted-foreground" aria-hidden="true">
        <FileText className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="text-balance text-lg font-semibold text-foreground">No notices created yet</h2>
        <p className="max-w-prose text-pretty text-base text-muted-foreground">
          {gapCount} {purposeWord} in {appName} {needWord} a notice.
          AI writes each one, translates it and saves it as a draft for you to review —
          or use New notice to write one yourself.
        </p>
      </div>
      <GenerateNoticesButton generator={generator} size="default" />
      <GenerateNoticesStatus generator={generator} className="w-full" />
    </div>
  );
}
