// Shared fixtures and a render helper for the DataTable component tests.
// Each test file mocks the popover, dropdown and toast primitives itself
// (vi.mock is hoisted per file).
import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { DataTable } from '../../../src/components/data-table/index.js';

export const TABLE_ID = 'test.incidents';

export const incidents = [
  { id: 'INC-1', title: 'Aadhaar number in logs', application: 'Payments', severity: 'high', records: 120, detected: '2026-11-17', status: 'open' },
  { id: 'INC-2', title: 'PAN shared with vendor', application: 'Lending', severity: 'critical', records: 5, detected: '2026-10-25', status: 'open' },
  { id: 'INC-3', title: 'Phone numbers exported', application: 'Payments', severity: 'low', records: 40, detected: '2026-08-01', status: 'resolved' },
  { id: 'INC-4', title: 'Address in analytics', application: 'Support', severity: 'medium', records: 900, detected: '2026-11-01', status: 'open' }
];

export const columns = [
  { accessorKey: 'id', header: 'ID', size: 120, meta: { mono: true, hideable: false } },
  { accessorKey: 'title', header: 'Title', size: 260 },
  { accessorKey: 'application', header: 'Application', meta: { filter: { type: 'single' } } },
  {
    accessorKey: 'severity',
    header: 'Severity',
    meta: {
      filter: {
        type: 'multi',
        options: [
          { value: 'critical', label: 'Critical' },
          { value: 'high', label: 'High' },
          { value: 'medium', label: 'Medium' },
          { value: 'low', label: 'Low' }
        ]
      }
    }
  },
  { accessorKey: 'records', header: 'Records', meta: { align: 'right', filter: { type: 'range' } } },
  { accessorKey: 'detected', header: 'Detected', meta: { filter: { type: 'date' } } },
  { accessorKey: 'status', header: 'Status' }
];

export const views = [
  { id: 'open', label: 'Open', filter: (row) => row.status === 'open', default: true },
  { id: 'resolved', label: 'Resolved', filter: (row) => row.status === 'resolved' },
  { id: 'all', label: 'All' }
];

/** Wednesday 18 November 2026, so date presets give fixed answers. */
export const FIXED_NOW = new Date(2026, 10, 18, 10, 30);

export function makeStore(userId = 'u1') {
  return configureStore({ reducer: { auth: () => ({ user: { id: userId } }) } });
}

let lastLocation = null;
function LocationSpy() {
  lastLocation = useLocation();
  return null;
}

/** The current MemoryRouter location (pathname + search). */
export function currentLocation() {
  return lastLocation;
}

export function currentSearchParams() {
  return new URLSearchParams(lastLocation?.search || '');
}

function Harness({ route, userId, tableProps }) {
  return (
    <Provider store={makeStore(userId)}>
      <MemoryRouter initialEntries={[route]}>
        <div style={{ height: 600 }}>
          <DataTable id={TABLE_ID} columns={columns} data={incidents} now={FIXED_NOW} {...tableProps} />
        </div>
        <LocationSpy />
      </MemoryRouter>
    </Provider>
  );
}

/** Renders a DataTable with the fixtures; any prop can be overridden. */
export function renderTable(tableProps = {}, { route = '/incidents', userId = 'u1' } = {}) {
  const utils = render(<Harness route={route} userId={userId} tableProps={tableProps} />);
  return {
    ...utils,
    rerenderTable: (nextProps) => utils.rerender(<Harness route={route} userId={userId} tableProps={{ ...tableProps, ...nextProps }} />)
  };
}

/** Ids of the data rows currently rendered, in order. */
export function renderedRowIds() {
  const ids = [];
  for (const row of screen.queryAllByRole('row')) {
    if (row.hasAttribute('data-row-id')) ids.push(row.getAttribute('data-row-id'));
  }
  return ids;
}

export function rowElement(rowId) {
  for (const row of screen.queryAllByRole('row')) {
    if (row.getAttribute('data-row-id') === rowId) return row;
  }
  return null;
}
