import React, { useMemo, useState } from 'react';
import { Archive, Copy, PencilLine, Trash2 } from 'lucide-react';
import { ScreenLayout, PageHeader, PageBody } from '../../../components/layout/PageHeader.jsx';
import { DataTable } from '../../../components/data-table/index.js';
import { useRememberScreensForSearch } from '../../../components/search/useRecordSearch.js';
import { listRows } from './screenModel.js';
import { SCREEN_COLUMNS, screenRecord } from './screenColumns.jsx';
import { NewScreenMenu } from './NewScreenMenu.jsx';
import { ArchiveScreenDialog } from './ArchiveScreenDialog.jsx';
import { FirstRunChecklist } from './FirstRunChecklist.jsx';
import { duplicateFields } from './startingPoints.js';

// The three things a first-time user does, shown while there is no screen.
const HOW_IT_WORKS = [
  'Start from a starting point, or a blank screen.',
  'Add the purposes you ask consent for. Each needs a published notice.',
  'Check the live preview, then send it for approval or publish it.'
];

function NoScreensYet({ appName, onCreateBlank }) {
  return (
    <div className="flex max-w-xl flex-col gap-4 p-6" data-empty-state="empty">
      <div>
        <p className="text-base font-medium text-foreground">No consent screens yet</p>
        <p className="mt-1 text-base text-muted-foreground">
          {`Use New consent screen to create the first consent screen for ${appName}.`}
        </p>
      </div>
      <ol className="m-0 flex flex-col gap-2 p-0">
        {HOW_IT_WORKS.map((line, index) => (
          <li key={line} className="flex list-none items-start gap-3 text-sm text-foreground">
            <span className="flex size-5 shrink-0 items-center justify-center border border-input text-xs tabular-nums text-muted-foreground">{index + 1}</span>
            {line}
          </li>
        ))}
      </ol>
      <div><button type="button" className="text-sm text-primary underline decoration-1 underline-offset-4 hover:decoration-2" onClick={onCreateBlank}>Start with a blank screen</button></div>
    </div>
  );
}

/**
 * The screens of the application chosen in the sidebar, as a table; a row
 * opens the designer. "New consent screen", Duplicate and Archive (D-08).
 */
export function ScreensList({ designer, pageData, onOpenScreen }) {
  const { allScreens, appName } = designer;
  const [archiving, setArchiving] = useState(null);

  const records = useMemo(() => {
    const list = [];
    for (const row of listRows(allScreens)) list.push(screenRecord(row.screen, row.members, appName));
    return list;
  }, [allScreens, appName]);
  // ⌘K finds these screens too, without asking the server again (D-12).
  useRememberScreensForSearch(records);

  function createScreen(fields) {
    const fresh = designer.addUnsavedScreen(fields);
    onOpenScreen(fresh);
  }

  function duplicate(record) {
    createScreen(duplicateFields(record.screen, record.members));
  }

  const rowActions = (record) => [
    { label: 'Open in designer', icon: PencilLine, onSelect: () => onOpenScreen(record.screen) },
    { label: 'Duplicate', icon: Copy, onSelect: () => duplicate(record) },
    record.unsaved
      ? { label: 'Discard', icon: Trash2, destructive: true, onSelect: () => setArchiving(record) }
      : { label: 'Archive', icon: Archive, destructive: true, onSelect: () => setArchiving(record) }
  ];

  return (
    <ScreenLayout>
      <PageHeader actions={(
        <NewScreenMenu screens={records} onCreate={createScreen} onDuplicate={duplicate} />
      )}>
        <div className="min-w-0 max-w-[900px]">
          <h2 className="text-lg font-semibold text-foreground">Consent screens</h2>
          <p className="text-sm text-muted-foreground">{pageData.intro}</p>
        </div>
      </PageHeader>
      <PageBody>
        <FirstRunChecklist grievance={designer.grievance} noticeByPurpose={designer.noticeByPurpose} purposes={designer.purposes} />
        {records.length === 0 ? (
          <NoScreensYet appName={appName} onCreateBlank={() => createScreen({})} />
        ) : (
          <DataTable
            id="consent.screens"
            columns={SCREEN_COLUMNS}
            data={records}
            getRowId={(record) => record.rowId}
            searchPlaceholder="Search screens by name or ID…"
            rowActions={rowActions}
            // No row stays selected here: a row opens the designer. A link's
            // ?sel= still opens its screen (the kit hands it to onSelect).
            selectedId={null}
            onSelect={(record) => onOpenScreen(record.screen)}
            selectionFollowsFocus={false}
            ariaLabel="Consent screens"
          />
        )}
      </PageBody>
      <ArchiveScreenDialog record={archiving} onCancel={() => setArchiving(null)}
        onConfirm={async () => {
          const done = await designer.archiveRow(archiving.members);
          if (done) setArchiving(null);
        }} />
    </ScreenLayout>
  );
}
