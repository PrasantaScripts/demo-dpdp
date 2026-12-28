import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { DataTable } from '@/components/data-table';
import { ScreenLayout, PageHeader, PageBody } from '@/components/layout/PageHeader.jsx';
import { ListDetailLayout } from '@/components/layout/ListDetailLayout.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { hasPermission } from '@/lib/permissions.js';
import { UiScreen } from '@/features/rca/UiScreen.jsx';
import { buildVendorViews, toVendorRows } from './vendorRows.js';
import { buildVendorColumns, VENDOR_SEARCH_FIELDS } from './vendorColumns.jsx';
import { VendorDetail } from './VendorDetail.jsx';
import { AddVendorSheet } from './AddVendorSheet.jsx';

// Vendor desk (SCREEN_SPECS §6): the vendor register (GET /ui/vendors) with
// the selected vendor pinned beside it. The register lists the processors
// the lineage graph sees and the vendors added by hand. "Add vendor" and
// "Mark contract active" write (owner decision Q8, 2026-11-28) for users
// with "Manage vendors"; "Generate DPA draft" stays demo-only (C-09).

export function VendorsPage() {
  return <UiScreen page="vendors">{(data, { refresh }) => <VendorDesk data={data} refresh={refresh} />}</UiScreen>;
}

function VendorDesk({ data, refresh }) {
  usePageMeta({ title: 'Vendor desk', crumb: data.crumb });
  const vendors = data.vendors || [];
  const rows = useMemo(() => toVendorRows(vendors), [vendors]);
  const columns = useMemo(() => buildVendorColumns(rows), [rows]);
  const views = useMemo(() => buildVendorViews(data.counts), [data.counts]);
  const [searchParams, setSearchParams] = useSearchParams();
  const canManage = useSelector((state) => hasPermission(state.auth?.user, 'vendors_manage'));
  // Only a vendor picked by the person (or a ?sel= link) opens the sheet on narrow screens.
  const [pickedKey, setPickedKey] = useState(() => searchParams.get('sel'));

  // The detail always shows a vendor from the current view: the picked one if
  // it is in the view, else the view's first.
  const viewParam = searchParams.get('view');
  const activeView = views.find((view) => view.id === viewParam) || views.find((view) => view.default) || views[0];
  const rowsInView = activeView.filter ? rows.filter(activeView.filter) : rows;
  const selectedRow = rowsInView.find((row) => row.key === pickedKey) || rowsInView[0] || null;

  // A vendor added by hand has no contract yet, so it is in the default view: show that view with it selected.
  async function showCreated(created) {
    await refresh();
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('view');
      next.set('sel', created.code);
      return next;
    }, { replace: true });
    setPickedKey(created.code);
  }

  const header = (
    <PageHeader actions={canManage ? <AddVendorSheet onCreated={showCreated} /> : null}>
      <h2 className="text-balance text-base font-semibold text-foreground">Vendor register</h2>
      {data.intro && <p className="min-w-0 text-pretty text-sm text-muted-foreground">{data.intro}</p>}
      {data.has_analysis_run === false && (
        <p className="min-w-0 text-pretty text-sm text-muted-foreground">No analysis run yet: only the vendors added by hand are listed.</p>
      )}
    </PageHeader>
  );

  if (rows.length === 0) {
    return (
      <ScreenLayout>
        {header}
        <PageBody className="px-6 py-5">
          <EmptyState
            title="No vendors in this analysis run"
            description="Third parties appear here when the lineage graph sees personal data leaving this application, or when you add one by hand."
            action={{ label: 'Open analysis runs', href: '/settings/analysis-runs' }}
          />
        </PageBody>
      </ScreenLayout>
    );
  }

  const detail = selectedRow ? (
    <VendorDetail row={selectedRow} canManage={canManage} onChanged={refresh} />
  ) : (
    <EmptyState variant="no-results" title="No vendor in this view" description="Pick another view or clear the filters." className="m-6" />
  );

  return (
    <ScreenLayout>
      {header}
      <PageBody>
        <ListDetailLayout
          storageKey="vendors"
          defaultDetailSize={40}
          list={(
            <DataTable
              id="vendors.register"
              ariaLabel="Vendor register"
              columns={columns}
              data={rows}
              getRowId={(row) => row.key}
              views={views}
              searchFields={VENDOR_SEARCH_FIELDS}
              searchPlaceholder="Search vendor, category or region"
              selectedId={selectedRow ? selectedRow.key : null}
              onSelect={(row) => setPickedKey(row.key)}
              className="min-h-0 flex-1"
            />
          )}
          detail={detail}
          detailOpen={Boolean(pickedKey) && Boolean(selectedRow)}
          onDetailOpenChange={(open) => { if (!open) setPickedKey(null); }}
          detailTitle={selectedRow ? selectedRow.name : 'Vendor'}
        />
      </PageBody>
    </ScreenLayout>
  );
}
