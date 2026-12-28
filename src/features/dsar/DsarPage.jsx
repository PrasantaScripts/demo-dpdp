import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import { DataTable, useBulkAction, useDataTableState } from '@/components/data-table';
import { ScreenLayout, PageHeader, PageBody } from '@/components/layout/PageHeader.jsx';
import { ListDetailLayout } from '@/components/layout/ListDetailLayout.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { hasPermission } from '@/lib/permissions.js';
import { canRejectDsar } from '@/lib/roleAbilities.js';
import { UiScreen } from '@/features/rca/UiScreen.jsx';
import { activeViewOf, REQUEST_VIEWS, toRequestRows } from './requestRows.js';
import { buildRequestColumns, REQUEST_SEARCH_FIELDS } from './requestColumns.jsx';
import { LogRequestSheet } from './LogRequestSheet.jsx';
import { RequestDetail } from './RequestDetail.jsx';
import { requestBulkActions } from './requestBulkActions.js';

// DSAR desk (SCREEN_SPECS §4): the request queue (GET /ui/dsar) with the
// selected request pinned beside it. Search, filters, view and selection
// live in the URL. Logging a request and moving it on are real writes
// (owner decision Q8, 2026-11-28), offered to users with the DSAR permission.

// "Due this week": requests due in the next seven days, overdue ones excluded.
const DUE_THIS_WEEK = { min: 0, max: 7 };

export function DsarPage() {
  return <UiScreen page="dsar">{(data, { refresh }) => <DsarDesk data={data} refresh={refresh} />}</UiScreen>;
}

function DueThisWeekButton({ columns }) {
  const { state, setState } = useDataTableState({ columns });
  const due = state.filters.due;
  const isActive = Boolean(due && due.min === DUE_THIS_WEEK.min && due.max === DUE_THIS_WEEK.max);

  function toggle() {
    setState((current) => {
      const filters = { ...current.filters };
      if (isActive) delete filters.due;
      else filters.due = DUE_THIS_WEEK;
      return { filters, page: 1 };
    });
  }

  return (
    <Button variant="outline" size="sm" aria-pressed={isActive} onClick={toggle} className={isActive ? 'border-primary' : undefined}>
      <CalendarClock aria-hidden="true" />
      Due this week
    </Button>
  );
}

function DsarDesk({ data, refresh }) {
  usePageMeta({ title: 'DSAR desk', crumb: data.window });
  const requests = data.requests || [];
  const rows = useMemo(() => toRequestRows(requests), [requests]);
  const columns = useMemo(() => buildRequestColumns(rows), [rows]);
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useSelector((state) => state.auth?.user);
  const canAct = hasPermission(user, 'dsar');
  const canReject = canRejectDsar(user);
  const bulk = useBulkAction();
  // Without the DSAR permission nothing is selectable (no bulk actions, no checkboxes).
  const bulkActions = canAct ? requestBulkActions({ canReject, onDone: refresh }).map(bulk.actionFor) : [];
  // Only a request picked by the person (or a ?sel= link) opens the sheet on narrow screens.
  const [pickedId, setPickedId] = useState(() => searchParams.get('sel'));

  // The detail always shows a request from the current view: the picked one
  // if it is in the view, else the view's first (fixes the old desk showing a
  // request the list did not contain).
  const activeView = activeViewOf(searchParams.get('view'));
  const rowsInView = activeView.filter ? rows.filter(activeView.filter) : rows;
  const selectedRow = rowsInView.find((row) => row.id === pickedId) || rowsInView[0] || null;

  // A logged request is new, so it is in the default (Open) view: show that view with it selected.
  async function showCreated(created) {
    await refresh();
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('view');
      next.set('sel', created.code);
      return next;
    }, { replace: true });
    setPickedId(created.code);
  }

  const header = (
    <PageHeader actions={canAct ? <LogRequestSheet onCreated={showCreated} /> : null}>
      <h2 className="text-balance text-base font-semibold text-foreground">Request queue</h2>
      <p className="min-w-0 text-pretty text-sm text-muted-foreground">{data.workflow_hint}</p>
    </PageHeader>
  );

  if (rows.length === 0) {
    return (
      <ScreenLayout>
        {header}
        <PageBody className="px-6 py-5">
          <EmptyState title="No requests yet" description="Requests from data principals appear here as soon as they come in." />
        </PageBody>
      </ScreenLayout>
    );
  }

  const list = (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <DataTable
        id="dsar.requests"
        ariaLabel="Request queue"
        columns={columns}
        data={rows}
        views={REQUEST_VIEWS}
        searchFields={REQUEST_SEARCH_FIELDS}
        // Short enough to show whole; the search still covers name, ID, channel and language (R-17).
        searchPlaceholder="Search requests"
        toolbarExtra={<DueThisWeekButton columns={columns} />}
        bulkActions={bulkActions}
        selectedId={selectedRow ? selectedRow.id : null}
        onSelect={(row) => setPickedId(row.id)}
        className="min-h-0 flex-1"
      />
    </div>
  );

  const detail = selectedRow ? (
    <RequestDetail row={selectedRow} steps={data.steps || []} canAct={canAct} canReject={canReject} onChanged={refresh} />
  ) : (
    <EmptyState variant="no-results" title="No request in this view" description="Pick another view or clear the filters." className="m-6" />
  );

  return (
    <ScreenLayout>
      {header}
      <PageBody>
        <ListDetailLayout
          storageKey="dsar"
          // About 64/36 in favour of the queue: the six default columns fit at 1440 (review R-03).
          defaultDetailSize={36}
          list={list}
          detail={detail}
          detailOpen={Boolean(pickedId) && Boolean(selectedRow)}
          onDetailOpenChange={(open) => { if (!open) setPickedId(null); }}
          detailTitle={selectedRow ? `${selectedRow.name} — ${selectedRow.type} request` : 'Request'}
        />
      </PageBody>
      {bulk.dialog}
    </ScreenLayout>
  );
}
