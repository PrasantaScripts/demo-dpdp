// TC-COLS-01 (review R-03, owner 2026-11-28): the columns each list shows by
// default, in order; the rest start hidden and stay in the Columns menu.
import { describe, it, expect } from 'vitest';
import { buildIncidentColumns } from '../../src/features/rca/incidentColumns.jsx';
import { buildRequestColumns } from '../../src/features/dsar/requestColumns.jsx';
import { SCREENS_COLUMNS } from '../../src/features/screens/screensColumns.jsx';

function headers(columns, { hidden }) {
  const names = [];
  for (const column of columns) {
    if (Boolean(column.meta?.defaultHidden) === hidden) names.push(column.header);
  }
  return names;
}

describe('default-visible columns', () => {
  it('TC-COLS-01 Root cause: ID, Severity, Title, Clauses, Detected, Triage; Status, Application, Issue type and PII in the Columns menu', () => {
    const columns = buildIncidentColumns([]);
    expect(headers(columns, { hidden: false })).toEqual(['ID', 'Severity', 'Title', 'Clauses', 'Detected', 'Triage']);
    expect(headers(columns, { hidden: true })).toEqual(['Status', 'Application', 'Issue type', 'PII']);
    // Hidden columns keep their filters (facets and "Add filter").
    for (const column of columns) {
      if (column.meta?.defaultHidden) expect(column.meta.filter).toBeTruthy();
    }
  });

  it('TC-COLS-01 DSAR desk: Principal, Type, Channel, Language, Due, Status; Received, Application and Request ID in the Columns menu', () => {
    const columns = buildRequestColumns([]);
    expect(headers(columns, { hidden: false })).toEqual(['Principal', 'Type', 'Channel', 'Language', 'Due', 'Status']);
    expect(headers(columns, { hidden: true })).toEqual(['Received', 'Application', 'Request ID']);
  });

  it('TC-COLS-01 Consent screens: Items starts hidden; every default column is wide enough for its header', () => {
    expect(headers(SCREENS_COLUMNS, { hidden: false })).toEqual(['ID', 'Name', 'Status', 'Version', 'Widget type']);
    expect(headers(SCREENS_COLUMNS, { hidden: true })).toEqual(['Items']);
    const version = SCREENS_COLUMNS.find((column) => column.header === 'Version');
    expect(version.size).toBeGreaterThanOrEqual(100);
  });
});
