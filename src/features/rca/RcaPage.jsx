import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { DataTable, useBulkAction, useDataTableState } from '@/components/data-table';
import { applySearchAndFilters, buildSearchReaders } from '@/components/data-table/filterFns.js';
import { ScreenLayout, PageHeader, PageBody } from '@/components/layout/PageHeader.jsx';
import { ListDetailLayout } from '@/components/layout/ListDetailLayout.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { usePersistentState } from '@/hooks/usePersistentState.js';
import { canTriageIncidents } from '@/lib/roleAbilities.js';
import { UiScreen } from './UiScreen.jsx';
import { relatedIncidents, toSortedIncidentRows } from './incidentRows.js';
import { buildIncidentColumns, INCIDENT_SEARCH_FIELDS } from './incidentColumns.jsx';
import { RcaFacets } from './RcaFacets.jsx';
import { DetectionTimeline } from './DetectionTimeline.jsx';
import { IncidentDetail } from './IncidentDetail.jsx';
import { triageBulkActions } from './triage.js';
import { ExportViolationsButton } from './ExportViolationsDialog.jsx';
import { GROUP_PARAM, GroupByControl, NO_CLAUSE_LABEL, groupByFor, groupingFromParam, groupingParam } from './rcaGrouping.jsx';

// Root cause (SCREEN_SPECS §3): a logs explorer over GET /ui/rca. Facets on
// the left, the incident table in the centre, the selected incident pinned on
// the right. Search, filters, sort, grouping and the selection live in the URL.
// OrgAdmin, AppAdmin and DPO triage incidents, one in the detail or several
// from the bulk bar (owner decision Q7, 2026-11-28).

const FACETS_STORAGE_KEY = 'dpdp.rca.facets';

export function RcaPage() {
  return <UiScreen page="rca">{(data, { refresh }) => <RootCauseScreen data={data} refresh={refresh} />}</UiScreen>;
}

function RootCauseScreen({ data, refresh }) {
  usePageMeta({ title: 'Root cause', crumb: data.crumb });
  const incidents = data.incidents || [];
  const rows = useMemo(() => toSortedIncidentRows(incidents), [incidents]);
  const columns = useMemo(() => buildIncidentColumns(rows), [rows]);

  const [searchParams, setSearchParams] = useSearchParams();
  const canTriage = useSelector((state) => canTriageIncidents(state.auth?.user));
  const currentAppId = useSelector((state) => state.session?.currentAppId || null);
  const bulk = useBulkAction();
  // Without the triage roles nothing is selectable (no bulk actions, no checkboxes).
  const bulkActions = canTriage ? triageBulkActions({ currentAppId, onDone: refresh }).map(bulk.actionFor) : [];
  const { state, setState } = useDataTableState({ columns });
  // Only an incident picked by the person (or a ?sel= link) opens the sheet on narrow screens.
  const [pickedId, setPickedId] = useState(() => searchParams.get('sel'));
  // The facet column starts hidden, so the list's default columns fit beside
  // the detail even at 1440px (owner decision 2026-11-29); the person's
  // choice is remembered. Every facet is also in the table's Add filter.
  const [facetsPreference, setFacetsPreference] = usePersistentState(FACETS_STORAGE_KEY, null);
  const showFacets = facetsPreference === true;

  // Grouped by the primary clause unless the link says otherwise (owner decision Q10).
  const grouping = groupingFromParam(searchParams.get(GROUP_PARAM));

  function setGrouping(nextGrouping) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      const value = groupingParam(nextGrouping);
      if (value === null) next.delete(GROUP_PARAM);
      else next.set(GROUP_PARAM, value);
      return next;
    }, { replace: true });
  }

  // Read the search the same way the table does (its searchFields).
  const searchReaders = useMemo(() => buildSearchReaders(columns, INCIDENT_SEARCH_FIELDS), [columns]);
  // Rows passing everything except the date filter: what the timeline counts.
  const timelineRows = useMemo(
    () => applySearchAndFilters(rows, { search: state.search, filters: state.filters, columns, searchReaders, skipColumnId: 'detected' }),
    [rows, columns, searchReaders, state.search, state.filters]
  );
  // The rows the list shows. The detail always describes one of them, so a
  // link that opens Root cause on a search (Monitor's "Open root-cause
  // analysis") shows the incident it found, not the first of all incidents.
  const visibleRows = useMemo(
    () => applySearchAndFilters(rows, { search: state.search, filters: state.filters, columns, searchReaders }),
    [rows, columns, searchReaders, state.search, state.filters]
  );

  if (rows.length === 0) {
    return (
      <ScreenLayout>
        <PageBody className="px-6 py-5">
          <EmptyState
            title="No incidents or reported violations in the current analysis run."
            description="New findings appear here after the next analysis run for this application."
            action={{ label: 'Open analysis runs', href: '/settings/analysis-runs' }}
          />
        </PageBody>
      </ScreenLayout>
    );
  }

  const selectedRow = visibleRows.find((row) => row.id === pickedId) || visibleRows[0]
    || rows.find((row) => row.id === pickedId) || rows[0];
  const related = relatedIncidents(selectedRow, rows);

  function setDetectedRange(value) {
    setState((current) => {
      const filters = { ...current.filters };
      if (value === null) delete filters.detected;
      else filters.detected = value;
      return { filters, page: 1 };
    });
  }

  const list = (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <DetectionTimeline
        allRows={rows}
        matchingRows={timelineRows}
        value={state.filters.detected || null}
        onChange={setDetectedRange}
      />
      <DataTable
        id="rca.incidents"
        ariaLabel="Incidents & reported violations"
        columns={columns}
        data={rows}
        searchFields={INCIDENT_SEARCH_FIELDS}
        searchPlaceholder="Search ID, title, data store, PII, clause or L-…"
        groupBy={groupByFor(grouping)}
        emptyGroupLabel={grouping === 'clause' ? NO_CLAUSE_LABEL : 'None'}
        viewOptions={<GroupByControl value={grouping} onChange={setGrouping} />}
        bulkActions={bulkActions}
        selectedId={selectedRow.id}
        onSelect={(row) => setPickedId(row.id)}
        className="min-h-0 flex-1"
      />
    </div>
  );

  return (
    <ScreenLayout>
      <PageHeader
        actions={(
          <>
            <ExportViolationsButton rows={rows} applicationId={currentAppId} />
            {/* The label says the state ("Hide filters" / "Show filters"), so no aria-pressed as well (R-19). */}
            <Button variant="outline" size="sm" onClick={() => setFacetsPreference(!showFacets)}>
              {showFacets ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}
              {showFacets ? 'Hide filters' : 'Show filters'}
            </Button>
          </>
        )}
      >
        <h2 className="text-balance text-base font-semibold text-foreground">Incidents & reported violations</h2>
        <span className="text-sm tabular-nums text-muted-foreground">{rows.length.toLocaleString('en-IN')} in this run</span>
      </PageHeader>
      <PageBody className="flex-row">
        {showFacets && <RcaFacets columns={columns} rows={rows} searchFields={INCIDENT_SEARCH_FIELDS} />}
        <ListDetailLayout
          storageKey="rca"
          // 64/36 in favour of the list, so the default columns are in view at 1440 (review R-03).
          defaultDetailSize={36}
          list={list}
          detail={(
            <IncidentDetail
              row={selectedRow}
              related={related}
              onSelectIncident={(incidentId) => setPickedId(incidentId)}
              canTriage={canTriage}
              currentAppId={currentAppId}
              onTriaged={refresh}
            />
          )}
          detailOpen={Boolean(pickedId)}
          onDetailOpenChange={(open) => { if (!open) setPickedId(null); }}
          detailTitle={selectedRow.shortTitle}
        />
      </PageBody>
      {bulk.dialog}
    </ScreenLayout>
  );
}
