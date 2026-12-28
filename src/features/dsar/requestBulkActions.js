// The DSAR desk's bulk actions (owner decision Q7, 2026-11-28): "Start work"
// and "Reject" on the ticked requests, through POST /dsars/bulk/transition
// { ids: record_id[], to, comment? }. Each request moves on its own; one the
// workflow does not allow is reported, not changed. Run by useBulkAction.
import { Ban, Play } from 'lucide-react';
import { statusLabel } from '@/lib/statusTone.js';
import * as dsarApi from '@/api/dsar.api.js';

const TARGET_WORDS = { in_progress: 'in progress', rejected: 'rejected' };

function requests(count) {
  return count === 1 ? '1 request' : `${count.toLocaleString('en-IN')} requests`;
}

/** "can't move from responded to in progress", from the row's status as the desk shows it. */
export function transitionFailure(to) {
  return (row, error) => {
    if (error.code === 'STATE_TRANSITION_INVALID' && row) {
      return `can't move from ${statusLabel(row.status).toLowerCase()} to ${TARGET_WORDS[to]}`;
    }
    if (error.code === 'NOT_FOUND') return 'not found (it may have been removed, or belongs to an application you cannot see)';
    return null;
  };
}

function transitionAll(rows, to, comment) {
  const ids = [];
  for (const row of rows) ids.push(row.request.record_id);
  const body = { ids, to };
  if (comment) body.comment = comment;
  return dsarApi.bulkTransitionDsars(body);
}

/**
 * @param {{ canReject: boolean, onDone: () => Promise<void>|void }} options
 * @returns {import('@/components/data-table/useBulkAction.jsx').BulkActionConfig[]}
 */
export function requestBulkActions({ canReject, onDone }) {
  const shared = {
    idOf: (row) => row.request.record_id,
    labelOf: (row) => row.id,
    // A row without a record id (an older server) cannot be addressed by the bulk route.
    disabled: (rows) => rows.some((row) => !row.request.record_id),
    disabledReason: 'Some ticked requests cannot be changed from the desk.',
    onDone
  };
  const actions = [
    {
      ...shared,
      label: 'Start work',
      icon: Play,
      title: (count) => `Start work on ${requests(count)}?`,
      description: () => 'Each new request moves to in progress. A request that cannot move (already in progress, responded or rejected) is left as it is and listed.',
      confirmLabel: (count) => `Start work on ${requests(count)}`,
      run: (rows) => transitionAll(rows, 'in_progress'),
      describeFailure: transitionFailure('in_progress'),
      failedAction: 'start work on the selected requests'
    }
  ];
  if (canReject) {
    actions.push({
      ...shared,
      label: 'Reject',
      icon: Ban,
      destructive: true,
      title: (count) => `Reject ${requests(count)}?`,
      description: () => 'Each request is closed as rejected, with your reason in the audit log. A request already responded or rejected is left as it is and listed.',
      confirmLabel: (count) => `Reject ${requests(count)}`,
      field: { label: 'Reason', required: true },
      run: (rows, reason) => transitionAll(rows, 'rejected', reason),
      describeFailure: transitionFailure('rejected'),
      failedAction: 'reject the selected requests'
    });
  }
  return actions;
}
