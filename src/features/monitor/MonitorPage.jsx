// Monitor (/monitor): the operations console people land on after signing in
// (docs/SCREEN_SPECS.md §2).
//
// Served by GET /api/v1/ui/monitor (same shape as web/src/fixtures/monitor.js).
// An application with no analysis run yet still gets the full page, with
// zeros (EMPTY_MONITOR) under a note saying why. The Consent record vault is
// the exception: it reads the consent tables, so it shows real records from
// the first consent onwards.
//
// Layout: the greeting across the top, then two columns that each scroll on
// their own from 1280px up (one scroll below that). Left: the headline
// figures, "Needs attention", DPIA, notices and the breach template. Right:
// DSAR SLA, vendors, the vault and graph validation.
//
// The vault card keeps its place in the tree while /ui/monitor loads or
// fails, so its own read starts with the page and survives a reload of the
// analysis data (an application switch refreshes it through its own effect).
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { Skeleton } from '@/components/primitives/skeleton.jsx';
import { EmptyState, LoadingRows } from '@/components/display/EmptyState.jsx';
import { ScreenLayout, PageBody } from '@/components/layout/PageHeader.jsx';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { useUiData } from '@/hooks/useUiData.js';
import { EMPTY_MONITOR } from './emptyMonitor.js';
import { attentionSummary, primaryMetrics, secondaryMetrics } from './metrics.js';
import { MonitorGreeting } from './MonitorGreeting.jsx';
import { PrimaryMetrics, SecondaryMetrics } from './MonitorMetrics.jsx';
import { NeedsAttentionPanel } from './NeedsAttentionPanel.jsx';
import { ViolationSheet } from './ViolationSheet.jsx';
import { DpiaPanel } from './DpiaPanel.jsx';
import { NoticesPanel } from './NoticesPanel.jsx';
import { BreachTemplatePanel } from './BreachTemplatePanel.jsx';
import { DsarSlaPanel, GraphValidationPanel, VendorsPanel } from './SidePanels.jsx';
import { ConsentVaultCard, VAULT_ELEMENT_ID } from './ConsentVaultCard.jsx';
import { DeskLink } from './MonitorPanel.jsx';
import { loadFailedTitle } from '@/lib/errorCopy.js';

/** Skeleton in the shape of the left column, until /ui/monitor answers. */
function MainColumnLoading() {
  const tiles = [0, 1, 2, 3];
  return (
    <div className="flex flex-col gap-4" data-monitor-loading="">
      <Skeleton className="h-7 w-64" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => <Skeleton key={tile} className="h-[104px]" />)}
      </div>
      <LoadingRows rows={6} columns={4} />
    </div>
  );
}

/** Moves focus to the vault card, which holds the people behind its figures. */
function openVault() {
  const vault = document.getElementById(VAULT_ELEMENT_ID);
  if (!vault) return;
  vault.scrollIntoView({ block: 'nearest' });
  vault.focus({ preventScroll: true });
}

export function MonitorPage() {
  usePageMeta({ title: 'Monitor', crumb: 'Live compliance posture' });
  const { data, loading, error, retry } = useUiData('monitor');
  const userName = useSelector((state) => state.auth?.user?.name);
  const [vault, setVault] = useState({ status: 'loading', summary: null });
  const [selectedViolation, setSelectedViolation] = useState(null);
  const [violationSheetOpen, setViolationSheetOpen] = useState(false);

  const ready = !loading && !error;
  // data === null: the server answered, but this application has no run.
  const hasRun = data !== null && data !== undefined;
  const monitor = hasRun ? data : EMPTY_MONITOR;

  function openViolation(violation) {
    setSelectedViolation(violation);
    setViolationSheetOpen(true);
  }

  // A link with ?sel=<violation id> (⌘K) opens that violation once the data is in.
  const [searchParams] = useSearchParams();
  const linkedViolationId = searchParams.get('sel');
  useEffect(() => {
    if (!ready || !linkedViolationId) return;
    const linked = (monitor.violations || []).find((violation) => violation.id === linkedViolationId);
    if (linked) openViolation(linked);
    // Only a new link (or the data arriving) opens the sheet, not every render.
  }, [ready, linkedViolationId]);

  let mainColumn = <MainColumnLoading />;
  if (!loading && error) {
    mainColumn = (
      <EmptyState variant="error" title={loadFailedTitle('Monitor')} description={error} action={{ label: 'Retry', onClick: retry }} />
    );
  } else if (ready) {
    mainColumn = (
      <>
        <PrimaryMetrics metrics={primaryMetrics(monitor, { hasRun })} />
        <SecondaryMetrics metrics={secondaryMetrics(monitor, vault, { onOpenVault: openVault })} />
        <NeedsAttentionPanel violations={monitor.violations} onOpen={openViolation} />
        <DpiaPanel groups={monitor.dpia} />
        <NoticesPanel notices={monitor.notices} />
        <BreachTemplatePanel templates={monitor.breach_templates} />
      </>
    );
  }

  return (
    <ScreenLayout>
      {ready && (
        <div className="shrink-0 border-b border-border px-6 py-4">
          <MonitorGreeting userName={userName} summaryParts={attentionSummary(monitor)} hasRun={hasRun} />
        </div>
      )}

      <PageBody className="overflow-y-auto xl:grid xl:grid-cols-[minmax(0,1fr)_360px] xl:overflow-hidden min-[1400px]:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-4 p-6 xl:min-h-0 xl:overflow-y-auto" data-scroll-region="monitor-main">
          {mainColumn}
        </div>

        {/* Each child keeps its position, so the vault card is never remounted. */}
        <div className="flex min-w-0 flex-col gap-4 px-6 pb-6 xl:min-h-0 xl:overflow-y-auto xl:py-6 xl:pl-0" data-scroll-region="monitor-side">
          <DsarSlaPanel />
          {ready ? <VendorsPanel vendors={monitor.vendors} /> : <Skeleton className="h-[148px]" />}
          {/* Real consent records, shown with or without an analysis run. */}
          <ConsentVaultCard onSummaryChange={setVault} actions={<DeskLink to="/vault" label="Open vault" />} />
          {ready ? <GraphValidationPanel validation={monitor.graph_validation} /> : <Skeleton className="h-[168px]" />}
        </div>
      </PageBody>

      <ViolationSheet violation={selectedViolation} open={violationSheetOpen} onOpenChange={setViolationSheetOpen} />
    </ScreenLayout>
  );
}
