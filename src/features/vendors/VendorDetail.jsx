import React from 'react';
import { TriangleAlert } from 'lucide-react';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import { IdentifierText } from '@/components/display/IdentifierText.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { CrossBorderBadge, ManualVendorBadge } from './vendorColumns.jsx';
import { ContractChecklist } from './ContractChecklist.jsx';
import { VendorContractActions } from './VendorContractActions.jsx';
import { checklistLine, checklistSummary } from './vendorRows.js';

// The selected vendor, pinned beside the register (SCREEN_SPECS §6).

// Where a row comes from (docs/api-additions.md §5.3).
const SOURCE_TEXT = {
  analysis: 'Lineage graph (a processor edge in the latest analysis run)',
  manual: 'Added by hand (a vendor record the lineage graph does not see)'
};

function SectionTitle({ children }) {
  return <h3 className="mb-2 text-balance text-sm font-medium text-muted-foreground">{children}</h3>;
}

function LinkedViolations({ refs }) {
  if (!refs || refs.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {refs.map((ref) => <IdentifierText key={ref} value={ref} href={`/rca?q=${encodeURIComponent(ref)}`} />)}
    </span>
  );
}

/**
 * @param {{ row: Object, canManage?: boolean, onChanged?: () => Promise<void> | void }} props
 *   canManage: the user has "Manage vendors" (vendors_manage), so contract writes are offered
 */
export function VendorDetail({ row, canManage = false, onChanged }) {
  const { vendor } = row;
  const checklistText = `Contract checklist: ${checklistLine(checklistSummary(vendor.checklist))}.`;
  const isManual = row.source === 'manual';
  return (
    <DetailPanel
      eyebrow={<span>{row.id}</span>}
      title={row.name}
      meta={(
        <>
          <StatusBadge status={row.status} />
          {row.crossBorder && <CrossBorderBadge />}
          {isManual && <ManualVendorBadge />}
          {vendor.headline && <span className="basis-full text-sm text-muted-foreground">{decodeDisplayText(vendor.headline)}</span>}
        </>
      )}
    >
      <div className="flex flex-col gap-6">
        {/* In the body, not the header: two buttons would squeeze the vendor name in a narrow panel. */}
        <VendorContractActions row={row} checklistText={checklistText} canManage={canManage} onChanged={onChanged} />
        {vendor.warning && (
          <p className="flex gap-2 border border-border bg-muted p-3 text-pretty text-sm text-foreground">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            <span>{decodeDisplayText(vendor.warning)}</span>
          </p>
        )}
        <KeyValueList
          items={[
            { label: 'Owner', value: row.owner },
            { label: 'Category', value: row.category },
            { label: 'Region', value: row.country },
            { label: 'Contract dates', value: row.dates },
            { label: 'Application', value: row.application },
            { label: 'Source', value: SOURCE_TEXT[row.source] },
            { label: 'Linked violations', value: (vendor.violation_refs || []).length > 0 ? <LinkedViolations refs={vendor.violation_refs} /> : null }
          ]}
        />
        <section>
          <SectionTitle>PII received</SectionTitle>
          <TagList items={vendor.pii} max={12} emptyLabel={isManual ? 'No PII recorded for this vendor' : 'No PII received in the lineage graph'} />
        </section>
        <section>
          <SectionTitle>Received through these activities</SectionTitle>
          <TagList items={row.activities} max={12} emptyLabel="No sharing activity in this application" />
          <p className="mt-2 text-xs text-muted-foreground">
            {isManual ? 'As recorded with the vendor; the lineage graph does not see this vendor.' : 'From the processor edges in the lineage graph.'}
          </p>
        </section>
        <ContractChecklist checklist={vendor.checklist} />
      </div>
    </DetailPanel>
  );
}
