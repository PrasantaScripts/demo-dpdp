import React from 'react';
import { scriptRuns } from '@/lib/scriptRuns.js';

/**
 * Text that may mix English with Devanagari or Bengali: each Indic part is
 * wrapped in a span with its lang, so screen readers switch voice and the
 * :lang(hi) / :lang(bn) line-height applies (docs/DESIGN.md §4).
 *
 *   <ScriptText text="via Voice line (IVR, हिन्दी)" />
 *   <ScriptText text={row.channel} renderText={(part) => <Highlight text={part} />} />
 *
 * @param {{ text: string, renderText?: (part: string) => React.ReactNode }} props
 */
export function ScriptText({ text, renderText = (part) => part }) {
  const runs = scriptRuns(text);
  return runs.map((run, index) => (
    run.lang
      ? <span key={index} lang={run.lang}>{renderText(run.text)}</span>
      : <React.Fragment key={index}>{renderText(run.text)}</React.Fragment>
  ));
}
