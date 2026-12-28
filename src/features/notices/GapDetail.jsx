import React from 'react';
import { FilePlus2 } from 'lucide-react';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { DesignChecklist } from './DesignChecklist.jsx';
import { DetailSection } from './DetailSection.jsx';

/**
 * A purpose that has no notice yet: what the notice must cover (from the
 * analysis graph when the purpose comes from there) and the S.5 elements it
 * lacks, with "Create notice for this purpose".
 */
export function GapDetail({ row, onCreate }) {
  return (
    <DetailPanel
      eyebrow={row.ropa ? `${row.ropa} · S.5(1)` : 'S.5(1)'}
      title={row.title}
      meta={(
        <>
          <StatusBadge status="missing" label="Needs a notice" />
          {row.rawKey && row.rawKey !== row.title && (
            <span className="font-mono text-xs text-muted-foreground">{row.rawKey}</span>
          )}
        </>
      )}
      actions={(
        <Button type="button" size="sm" onClick={onCreate}>
          <FilePlus2 aria-hidden="true" />
          Create notice for this purpose
        </Button>
      )}
    >
      <div className="flex flex-col gap-6">
        {row.about && <p className="max-w-prose text-pretty text-base text-muted-foreground">{row.about}</p>}

        <DetailSection title={`What the notice must cover${row.source === 'graph' ? ' (from the graph)' : ''}`}>
          <KeyValueList
            showEmpty
            items={[
              { label: 'Personal data', value: <TagList items={row.pii} max={12} emptyLabel="None recorded" /> },
              { label: 'Purpose', value: row.purposeText || null },
              { label: 'Datastores', value: row.datastores === '—' ? null : row.datastores, mono: true },
              { label: 'Recipients', value: row.recipients === '—' ? null : row.recipients }
            ]}
          />
        </DetailSection>

        <DetailSection title="Required elements it currently lacks">
          <DesignChecklist items={row.lacks} label="Required elements it currently lacks" />
        </DetailSection>
      </div>
    </DetailPanel>
  );
}
