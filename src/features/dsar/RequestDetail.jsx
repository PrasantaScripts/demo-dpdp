import React from 'react';
import { Mic } from 'lucide-react';
import { Badge } from '@/components/primitives/badge.jsx';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { ScriptText } from '@/components/display/ScriptText.jsx';
import { LocatedTab, RequestTab, ResponseTab } from './RequestTabs.jsx';
import { DueText } from './requestColumns.jsx';
import { RequestActions } from './RequestActions.jsx';

// The selected request, pinned beside the queue (SCREEN_SPECS §4).

function HeaderMeta({ row }) {
  return (
    <>
      <StatusBadge status={row.status} />
      {row.hasAudio && (
        <Badge variant="outline"><Mic className="size-3" aria-hidden="true" />Audio request</Badge>
      )}
      <Badge variant="outline" lang={row.languageCode}>{row.language}</Badge>
      <DueText row={row} />
      <span className="basis-full text-xs text-muted-foreground">
        <ScriptText text={[row.application, row.channel].filter(Boolean).join(' · ')} />
      </span>
    </>
  );
}

/**
 * @param {{
 *   row: Object, steps: string[],
 *   canAct: boolean,        the user has the DSAR permission (writes are offered)
 *   canReject: boolean,     the user's role may reject (a Support Agent may not)
 *   onChanged: () => Promise<void> | void   refetch the desk after a write
 * }} props
 */
export function RequestDetail({ row, steps, canAct = false, canReject = false, onChanged }) {
  const { request } = row;
  const locatedCount = (request.located || []).length;

  return (
    <DetailPanel
      eyebrow={<span>{row.id}</span>}
      title={(
        <>
          <span lang={row.languageCode}>{row.name}</span> — {row.type} request
        </>
      )}
      meta={<HeaderMeta row={row} />}
      actions={canAct ? <RequestActions key={row.id} row={row} canReject={canReject} onChanged={onChanged} /> : null}
      tabs={[
        { value: 'request', label: 'Request', content: <RequestTab row={row} steps={steps} /> },
        { value: 'located', label: 'Data located', count: locatedCount > 0 ? locatedCount : null, content: <LocatedTab request={request} /> },
        { value: 'response', label: 'Response', content: <ResponseTab row={row} /> }
      ]}
    />
  );
}
