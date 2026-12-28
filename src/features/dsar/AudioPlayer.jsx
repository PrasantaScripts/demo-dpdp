import React from 'react';
import { Play, Volume2 } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';

/**
 * The voice-request audio card, restyled (SCREEN_SPECS §4). As before, the
 * desk has no audio file to play yet, so the player shows its controls but
 * playback is not available: the button says so instead of doing nothing,
 * and no 0:00 / 0:00 counter or scrubber suggests otherwise (review R-24).
 */
export function AudioPlayer({ audio, languageCode }) {
  if (!audio) return null;
  return (
    <section className="border border-border bg-card p-4" aria-label={audio.title}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
        <Volume2 className="size-4 shrink-0 self-center text-muted-foreground" aria-hidden="true" />
        <span className="font-medium text-foreground">{audio.title}</span>
        {audio.lang && <span lang={languageCode} className="text-muted-foreground">· {audio.lang}</span>}
        {audio.length && <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">{audio.length}</span>}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Button variant="outline" size="icon-sm" aria-label="Play" title="Playback is not available yet" disabled>
          <Play aria-hidden="true" />
        </Button>
        <span className="text-sm text-muted-foreground">Playback not available yet</span>
      </div>
      {audio.note && <p className="mt-3 text-pretty text-sm text-muted-foreground">{audio.note}</p>}
    </section>
  );
}
