import React, { useCallback, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppWindow, FilePlus2, MousePointerClick } from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { useUnsavedChangesGuard } from '../../hooks/useUnsavedChangesGuard.js';
import { ScreenLayout, PageHeader, PageBody } from '@/components/layout/PageHeader.jsx';
import { ListDetailLayout } from '@/components/layout/ListDetailLayout.jsx';
import { UnsavedChangesDialog } from '@/components/layout/SaveBar.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { permissionsOf, hasPermission } from '../../lib/permissions.js';
import { tableParamKey } from '../../lib/tableUrlState.js';
import { NoticesSkeleton } from './NoticesSkeleton.jsx';
import { NoticeCreateDialog } from './NoticeCreateDialog.jsx';
import { GenerateNoticesButton, GenerateNoticesStatus, hasGenerateStatus, useGenerateNotices, useGenerationRun } from './GenerateNotices.jsx';
import { NoticeWorklist } from './NoticeWorklist.jsx';
import { GapDetail } from './GapDetail.jsx';
import { NoticeDetail } from './NoticeDetail.jsx';
import { NoticePreviewSheet } from './NoticePreviewSheet.jsx';
import { NoticeEditorSheet } from './NoticeEditorSheet.jsx';
import { NoNoticesYet } from './NoNoticesYet.jsx';
import { NoticeDesignTabs } from './NoticeDesignTabs.jsx';
import { useNoticesData } from './useNoticesData.js';
import { useNoticeWorkflow } from './useNoticeWorkflow.js';
import { CRUMB, INTRO, WORKLIST_VIEWS, buildWorklist, previewText } from './noticeRows.js';
import { loadFailedTitle } from '@/lib/errorCopy.js';

// Nothing to load without an application: say so, instead of "Loading…".
function NoApplication() {
  const navigate = useNavigate();
  const canAdd = useSelector((state) => hasPermission(state.auth?.user, 'applications_manage'));
  return (
    <EmptyState
      icon={AppWindow}
      title="No application yet"
      description={canAdd
        ? 'Notices belong to an application. Add your first application, then come back here.'
        : 'Notices belong to an application, and there is none yet. Ask an Organization Admin to add one.'}
      action={canAdd ? { label: 'Add an application', onClick: () => navigate('/settings/applications') } : undefined}
    />
  );
}

/**
 * Notice design (/notices, docs/SCREEN_SPECS.md §7): the worklist of purposes
 * without a notice and of notices, the selected one's detail, and the
 * preview, editor, New notice and Generate notices flows.
 */
export function NoticesPage() {
  usePageMeta({ title: 'Notice design', crumb: CRUMB });

  const orgName = useSelector((state) => state.auth?.organization?.name);
  // §3.4 for notices, by permission (2026-11-12): content_edit writes and
  // publishes, request_approval asks, final_approval approves — never a
  // request of one's own (the server refuses it; the tracker says so).
  const me = useSelector((state) => state.auth?.user);
  // One array per signed-in person, so what depends on it is not redone on every key.
  const permissions = useMemo(() => permissionsOf(me), [me]);
  const canWrite = permissions.includes('content_edit');
  const canRequest = permissions.includes('request_approval');

  const data = useNoticesData();
  const { apps, appsLoaded, appId, appName, graph, notices, purposes, grievance, loading, error, load } = data;
  const { gaps, published, rows, counts } = useMemo(
    () => buildWorklist({ graph, notices, purposes, appName }),
    [graph, notices, purposes, appName]
  );

  // The selected row: the one clicked (or in the link's ?sel=), else the first
  // row of the view shown, else the first row.
  const [searchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(() => searchParams.get(tableParamKey('sel')));
  const viewParam = searchParams.get(tableParamKey('view'));
  const viewIsShown = WORKLIST_VIEWS.some((view) => view.id === viewParam && counts[view.id] > 0);
  const activeView = viewIsShown ? viewParam : 'all';
  const viewRows = activeView === 'all' ? rows : rows.filter((row) => row.stateKey === activeView);
  const selected = rows.find((row) => row.id === selectedId) || viewRows[0] || rows[0] || null;

  // Below 1280px the detail opens in a sheet when a row is chosen.
  const [narrowDetailOpen, setNarrowDetailOpen] = useState(false);
  const [grouped, setGrouped] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createFor, setCreateFor] = useState(null);

  const workflow = useNoticeWorkflow({ selected, load, putNotice: data.putNotice, me, permissions });
  // Kept here, not in the button: the run survives the page switching from
  // "No notices created yet" to the worklist when the first notice is made.
  const generationRun = useGenerationRun();
  const generator = useGenerateNotices({
    applicationId: appId, gaps, contact: grievance, canWrite, runState: generationRun,
    // Each new notice is listed from the server's answer at once; the lists
    // are reloaded once, after the run, not after every notice (2026-12-08).
    onGenerated: data.putNotice,
    onFinished: () => load(true)
  });
  // Unsaved edits in the notice editor: leaving the page asks first.
  const guard = useUnsavedChangesGuard(workflow.dirty);

  // The same function every render, so the memoised worklist is not drawn
  // again while someone types in the editor (2026-12-08).
  const chooseRow = useCallback((row) => {
    setSelectedId(row.id);
    setNarrowDetailOpen(true);
  }, []);

  // The preview's text, built only while the preview is open, and only again
  // when the notice changes — not with every key typed in the editor.
  const previewOpen = workflow.previewOpen;
  const shownPreviewText = useMemo(() => {
    if (!previewOpen || selected?.kind !== 'notice') return '';
    return previewText(selected, orgName, appName);
  }, [previewOpen, selected, orgName, appName]);

  function openCreate(forRow) {
    setCreateFor(forRow ? { key: forRow.createKey, seedPurpose: forRow.seedPurpose || null } : null);
    setCreateOpen(true);
  }

  if (appsLoaded && apps.length === 0) return <NoApplication />;

  const ready = !loading && !error;
  const showWorklist = ready && published.length > 0;
  const showNoNoticesYet = ready && published.length === 0 && gaps.length > 0;
  const showGenerate = canWrite && showWorklist && (gaps.length > 0 || !!generator.run);

  let detail = (
    <EmptyState icon={MousePointerClick} title="Select a notice" description="Its checks, languages and the way to going live show here." />
  );
  if (selected?.kind === 'gap') detail = <GapDetail row={selected} onCreate={() => openCreate(selected)} />;
  else if (selected) detail = <NoticeDetail row={selected} workflow={workflow.view} />;

  return (
    <ScreenLayout>
      <PageHeader
        actions={(
          <>
            {/* A selected purpose without a notice has its own primary, "Create notice for this purpose". */}
            {showGenerate && <GenerateNoticesButton generator={generator} variant={selected?.kind === 'gap' ? 'outline' : 'default'} />}
            <Button type="button" size="sm" variant={showGenerate ? 'outline' : 'default'} onClick={() => openCreate(null)}>
              <FilePlus2 aria-hidden="true" />
              New notice
            </Button>
          </>
        )}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <NoticeDesignTabs />
          <p className="max-w-[900px] text-sm text-muted-foreground">{graph?.intro || INTRO}</p>
        </div>
      </PageHeader>

      {/* Only when there is something to say; "you pick the languages next" is said in the chooser (R-13). */}
      {showGenerate && hasGenerateStatus(generator) && (
        <div className="shrink-0 border-b border-border bg-background px-4 py-2 md:px-6">
          <GenerateNoticesStatus generator={generator} showHelper={false} />
        </div>
      )}

      <PageBody>
        {/* The first load: the page's shape in grey (a refresh keeps the page). */}
        {loading && <NoticesSkeleton />}
        {error && (
          <EmptyState variant="error" title={loadFailedTitle('Notice design')} description={error} action={{ label: 'Retry', onClick: () => load() }} />
        )}
        {ready && rows.length === 0 && (
          <EmptyState
            title="No purposes or notices yet"
            description="Push an analysis run for this application, or create a notice with New notice — its purpose is created with it."
            action={{ label: 'Create a notice', onClick: () => openCreate(null) }}
          />
        )}
        {showNoNoticesYet && <NoNoticesYet gapCount={gaps.length} appName={appName} generator={generator} />}
        {showWorklist && (
          <ListDetailLayout
            storageKey="notices"
            defaultDetailSize={44}
            list={(
              <NoticeWorklist
                rows={rows}
                counts={counts}
                selectedId={selected?.id}
                onSelect={chooseRow}
                grouped={grouped}
                onGroupedChange={setGrouped}
              />
            )}
            detail={detail}
            // The preview and editor are sheets of their own: the narrow-screen
            // detail sheet steps aside while one is open, and comes back after.
            detailOpen={narrowDetailOpen && !workflow.previewOpen && !workflow.editorOpen}
            onDetailOpenChange={setNarrowDetailOpen}
            detailTitle={selected?.title || 'Notice'}
          />
        )}
      </PageBody>

      {generator.chooser}
      <NoticeCreateDialog
        open={createOpen}
        purposeKey={createFor?.key || null}
        seedPurpose={createFor?.seedPurpose || null}
        applicationId={appId}
        // What this page already loaded: the dialog shows it at once (N7).
        knownApps={appsLoaded ? apps : null}
        knownGrievance={grievance}
        knownAiAvailable={generator.aiAvailable}
        onClose={() => setCreateOpen(false)}
        onCreated={async (created) => { await load(true); setSelectedId(`notice:db:${created.id}`); }}
      />
      <NoticePreviewSheet
        row={selected?.kind === 'notice' ? selected : null}
        text={shownPreviewText}
        canWrite={canWrite}
        workflow={workflow.view}
      />
      <NoticeEditorSheet row={selected} me={me} canRequest={canRequest} workflow={workflow} />
      <UnsavedChangesDialog blocker={guard.blocker} />
    </ScreenLayout>
  );
}
