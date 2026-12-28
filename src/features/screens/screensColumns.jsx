import React from 'react';
import { StatusBadge } from '../../components/display/StatusBadge.jsx';
import { Highlight } from '../../components/data-table/index.js';
import { statusLabel } from '../../lib/statusTone.js';
import { WIDGET_LABEL } from '../consent/designer/screenModel.js';

// `name` is a list of single-key objects and `purpose_blocks` is keyed by
// language (consent_screen_flow.md §3.1-§3.3). English is always present.
export function enName(screen) {
  const entry = (screen?.name || []).find((n) => n && typeof n.en === 'string');
  return entry ? entry.en : '';
}

export function enBlocks(screen) {
  const blocks = screen?.purpose_blocks || {};
  return Array.isArray(blocks.en) ? blocks.en : [];
}

export const widgetLabel = (widgetType) => WIDGET_LABEL[widgetType] || widgetType;

const STATUS_OPTIONS = ['draft', 'pending_approval', 'approved', 'published', 'archived']
  .map((value) => ({ value, label: statusLabel(value) }));

/**
 * Every screen of the application, archived ones included (GET /consent-screens).
 * Review R-03: the default columns fit the default split at 1440 with no
 * clipped header; Items starts hidden (the Columns menu shows it).
 */
export const SCREENS_COLUMNS = [
  {
    accessorKey: 'display_id', header: 'ID', size: 100,
    meta: { mono: true, hideable: false }
  },
  {
    id: 'name', accessorFn: (screen) => enName(screen), header: 'Name', size: 180,
    cell: ({ getValue }) => <span className="truncate font-medium"><Highlight text={getValue()} /></span>
  },
  {
    accessorKey: 'status', header: 'Status', size: 144,
    meta: { searchable: false, filter: { type: 'multi', options: STATUS_OPTIONS } },
    cell: ({ getValue }) => <StatusBadge status={getValue()} />
  },
  {
    accessorKey: 'version', header: 'Version', size: 100,
    meta: { align: 'right', searchable: false },
    cell: ({ getValue }) => `v${getValue() || 0}`
  },
  {
    id: 'widget', accessorFn: (screen) => widgetLabel(screen.widget_type), header: 'Widget type', size: 150,
    meta: { searchable: false, filter: { type: 'single' } }
  },
  {
    accessorKey: 'item_count', header: 'Items', size: 92,
    meta: { align: 'right', searchable: false, defaultHidden: true },
    cell: ({ getValue }) => `${getValue() || 0} items`
  }
];
