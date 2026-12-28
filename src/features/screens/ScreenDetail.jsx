import React from 'react';
import { Button } from '../../components/primitives/button.jsx';
import { DetailPanel } from '../../components/layout/DetailPanel.jsx';
import { StatusBadge } from '../../components/display/StatusBadge.jsx';
import { KeyValueList } from '../../components/display/KeyValueList.jsx';
import { TagList } from '../../components/display/TagList.jsx';
import { Checklist } from '../../components/display/ChecklistRow.jsx';
import { decodeDisplayText } from '../../lib/decodeDisplayText.js';
import { cn } from '@/lib/utils';
import { enBlocks, enName, widgetLabel } from './screensColumns.jsx';

const DEFAULT_ACCENT = '#e05a00';

function Languages({ screen }) {
  return (
    <span className="flex gap-1">
      {['en', 'hi', 'bn'].map((code) => (
        <span key={code} className={cn('inline-flex h-6 items-center border border-border px-1.5 font-mono text-xs', !screen.languages?.[code] && 'opacity-30')}>
          {code.toUpperCase()}
        </span>
      ))}
    </span>
  );
}

function PurposeBlocks({ screen }) {
  const blocks = enBlocks(screen);
  if (blocks.length === 0) return <p className="text-sm text-muted-foreground">No blocks.</p>;
  return (
    <ul className="m-0 flex flex-col gap-2 p-0">
      {blocks.map((block) => (
        <li key={block.purpose_key} className="list-none border border-border px-3 py-2.5">
          <p className="text-sm font-medium text-foreground">
            {decodeDisplayText(block.title || block.purpose_key)}
            {block.activity ? <span className="font-normal text-muted-foreground">{` — ${decodeDisplayText(block.activity)}`}</span> : null}
          </p>
          <p className={cn('mt-0.5 text-xs', block.notice_id ? 'text-muted-foreground' : 'text-critical')}>
            {block.notice_id ? `notice v${block.notice_version}` : 'no notice — publish blocked'}
          </p>
          <TagList className="mt-1.5" items={block.items || []} max={8} format={(item) => item} />
        </li>
      ))}
    </ul>
  );
}

/** One screen of /screens: its fields, purpose blocks and checks, with Archive and Publish. */
export function ScreenDetail({ screen, lint, busy, onArchive, onPublish }) {
  const results = lint?.results || [];
  let passing = 0;
  for (const result of results) if (result.pass) passing += 1;
  const canPublish = lint && results.length > 0 && passing === results.length && screen.status !== 'published';
  const accent = screen.branding?.accent_hex || DEFAULT_ACCENT;

  return (
    <DetailPanel
      eyebrow={screen.display_id}
      title={enName(screen)}
      meta={<><StatusBadge status={screen.status} /><span className="font-mono text-xs text-muted-foreground">{`v${screen.version || 0}`}</span></>}
      actions={(
        <>
          {screen.status !== 'archived' && <Button type="button" variant="outline" disabled={busy} onClick={onArchive}>Archive</Button>}
          <Button type="button" disabled={busy || !canPublish} onClick={onPublish}
            title={canPublish ? '' : 'Publish disabled until all lint passes'}>
            {`Publish v${(screen.version || 0) + 1}`}
          </Button>
        </>
      )}>
      <div className="flex flex-col gap-6" data-screen-detail="">
        <KeyValueList items={[
          { label: 'Name', value: enName(screen) },
          { label: 'Widget type', value: widgetLabel(screen.widget_type) },
          {
            label: 'Accent',
            value: (
              <span className="flex items-center gap-2">
                {/* The customer's own colour: data, not a design token. */}
                <span aria-hidden="true" className="size-4 border border-border" style={{ background: accent }} />
                <span className="font-mono text-xs">{accent}</span>
              </span>
            )
          },
          { label: 'Languages', value: <Languages screen={screen} /> }
        ]} />
        <section>
          <h3 className="mb-2 text-base font-medium text-foreground">Purpose blocks</h3>
          <PurposeBlocks screen={screen} />
        </section>
        <Checklist title="Design lint" summary={`${passing} of ${results.length} checks pass`}
          items={results.map((result, index) => ({
            id: `${result.id || index}`,
            state: result.pass ? 'pass' : (result.level === 'warn' ? 'warn' : 'fail'),
            label: result.label,
            detail: result.why || undefined,
            reference: result.ref
          }))} />
      </div>
    </DetailPanel>
  );
}
