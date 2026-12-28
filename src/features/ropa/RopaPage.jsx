import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DataTable, useDataTableState } from '@/components/data-table';
import { applySearchAndFilters, buildSearchReaders } from '@/components/data-table/filterFns.js';
import { ScreenLayout, PageHeader, PageBody } from '@/components/layout/PageHeader.jsx';
import { ListDetailLayout } from '@/components/layout/ListDetailLayout.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { UiScreen } from '@/features/rca/UiScreen.jsx';
import { toRopaRows } from './ropaRows.js';
import { buildRopaColumns, ROPA_SEARCH_FIELDS } from './ropaColumns.jsx';
import { RecordDetail } from './RecordDetail.jsx';

// RoPA register (SCREEN_SPECS §9): every processing activity the lineage
// graph found (GET /ui/ropa), with the selected record pinned beside it.
// Search, filters and the selection live in the URL.

// Marks "the person closed the detail" (as opposed to "nothing picked yet").
const CLOSED = '__closed__';

export function RopaPage() {
  return <UiScreen page="ropa">{(data) => <RopaRegister data={data} />}</UiScreen>;
}

function RopaRegister({ data }) {
  usePageMeta({ title: 'RoPA register', crumb: data.crumb });
  const records = data.records || [];
  const rows = useMemo(() => toRopaRows(records), [records]);
  const columns = useMemo(() => buildRopaColumns(rows), [rows]);
  const { state } = useDataTableState({ columns });
  const [searchParams] = useSearchParams();
  const [pickedId, setPickedId] = useState(() => searchParams.get('sel'));

  const shownCount = useMemo(
    () => applySearchAndFilters(rows, { search: state.search, filters: state.filters, columns, searchReaders: buildSearchReaders(columns, ROPA_SEARCH_FIELDS) }).length,
    [rows, columns, state.search, state.filters]
  );

  const header = (
    <PageHeader>
      <h2 className="text-balance text-base font-semibold text-foreground">Records of processing</h2>
      <p className="text-sm tabular-nums text-muted-foreground">
        {shownCount} of {rows.length} activities · built from the lineage graph
      </p>
    </PageHeader>
  );

  if (rows.length === 0) {
    return (
      <ScreenLayout>
        {header}
        <PageBody className="px-6 py-5">
          <EmptyState
            title="No processing activities in this analysis run"
            description="Activities appear here when the lineage graph finds personal data being processed."
            action={{ label: 'Open analysis runs', href: '/settings/analysis-runs' }}
          />
        </PageBody>
      </ScreenLayout>
    );
  }

  const isClosed = pickedId === CLOSED;
  const selectedRow = isClosed ? null : rows.find((row) => row.id === pickedId) || rows[0];

  const detail = selectedRow ? (
    <RecordDetail row={selectedRow} onClose={() => setPickedId(CLOSED)} />
  ) : (
    <EmptyState title="Select a record" description="Pick an activity in the register to see its record of processing." className="m-6" />
  );

  return (
    <ScreenLayout>
      {header}
      <PageBody>
        <ListDetailLayout
          storageKey="ropa"
          list={(
            <DataTable
              id="ropa.records"
              ariaLabel="Records of processing"
              columns={columns}
              data={rows}
              searchFields={ROPA_SEARCH_FIELDS}
              searchPlaceholder="Search activity, PII or datastore…"
              selectedId={selectedRow ? selectedRow.id : null}
              onSelect={(row) => setPickedId(row.id)}
              className="min-h-0 flex-1"
            />
          )}
          detail={detail}
          detailOpen={Boolean(pickedId) && !isClosed}
          onDetailOpenChange={(open) => { if (!open) setPickedId(CLOSED); }}
          detailTitle={selectedRow ? selectedRow.activityLabel : 'Record'}
        />
      </PageBody>
    </ScreenLayout>
  );
}
