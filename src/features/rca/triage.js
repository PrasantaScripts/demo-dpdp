// Root-cause triage (owner decision Q7, 2026-11-28; docs/api-additions.md §4):
// the DPO's own status for an incident, kept per application and keyed by
// the incident's stable ref (INC-<hash>). PUT /incidents/:ref/triage for one,
// POST /incidents/bulk/triage for several; both need the application_id.
import { CheckCheck, Eye, RotateCcw, XCircle } from 'lucide-react';
import * as incidentsApi from '@/api/incidents.api.js';
import { mergeBulkResults } from '@/lib/bulkResult.js';

export const TRIAGE_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' }
];

export function triageLabel(status) {
  const found = TRIAGE_STATUSES.find((candidate) => candidate.value === status);
  return found ? found.label : 'Open';
}

export const PICK_APPLICATION_REASON = 'Pick an application in the sidebar first: triage is saved per application.';

/**
 * The application each row's triage is saved for: the incident's own
 * application_id when the server sends one, else the selected application.
 * null when neither is known (no single application selected).
 */
export function triageApplicationOf(row, currentAppId) {
  return row.applicationId || currentAppId || null;
}

/** Whether every ticked row can be triaged: each needs an application. */
export function canTriageRows(rows, currentAppId) {
  return rows.every((row) => Boolean(triageApplicationOf(row, currentAppId)));
}

/** One POST /incidents/bulk/triage per application, merged into one answer. */
export async function bulkTriage(rows, { currentAppId, status, note }) {
  const refsByApplication = new Map();
  for (const row of rows) {
    const applicationId = triageApplicationOf(row, currentAppId);
    if (!refsByApplication.has(applicationId)) refsByApplication.set(applicationId, []);
    refsByApplication.get(applicationId).push(row.ref);
  }
  const answers = [];
  for (const [applicationId, refs] of refsByApplication) {
    const body = { application_id: applicationId, refs, status };
    if (note) body.note = note;
    answers.push(await incidentsApi.bulkSetIncidentTriage(body));
  }
  return mergeBulkResults(answers);
}

const BULK_MOVES = [
  { status: 'acknowledged', label: 'Acknowledge', icon: Eye, effect: 'marked acknowledged: someone is on it' },
  { status: 'resolved', label: 'Resolve', icon: CheckCheck, effect: 'marked resolved' },
  { status: 'dismissed', label: 'Dismiss', icon: XCircle, effect: 'dismissed (not a real problem, or accepted)' },
  { status: 'open', label: 'Reopen', icon: RotateCcw, effect: 'back to open' }
];

function incidents(count) {
  return count === 1 ? '1 incident' : `${count.toLocaleString('en-IN')} incidents`;
}

/**
 * The bulk triage actions for useBulkAction. The note is optional: left
 * empty, each incident keeps the note it has.
 * @param {{ currentAppId: string|null, onDone: () => Promise<void>|void }} options
 */
export function triageBulkActions({ currentAppId, onDone }) {
  const actions = [];
  for (const move of BULK_MOVES) {
    actions.push({
      label: move.label,
      icon: move.icon,
      disabled: (rows) => !canTriageRows(rows, currentAppId),
      disabledReason: PICK_APPLICATION_REASON,
      title: (count) => `${move.label} ${incidents(count)}?`,
      description: () => `Each incident is ${move.effect}. This is your triage only: the analysis findings do not change, and the next run keeps it.`,
      confirmLabel: (count) => `${move.label} ${incidents(count)}`,
      field: { label: 'Note', required: false, placeholder: 'Leave empty to keep each incident\'s note' },
      run: (rows, note) => bulkTriage(rows, { currentAppId, status: move.status, note }),
      idOf: (row) => row.ref,
      labelOf: (row) => row.id,
      describeFailure: (row, error) => (error.code === 'NOT_FOUND' ? 'not in this application\'s current analysis run' : null),
      failedAction: `${move.label.toLowerCase()} the selected incidents`,
      onDone
    });
  }
  return actions;
}
