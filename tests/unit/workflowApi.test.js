// The API client functions of the workflow endpoints (2026-11-28,
// docs/api-additions.md): the path, method and body each one sends, and the
// part of the response each returns. T-WF-API-* IDs appear verbatim in titles.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const BULK_OUTCOME = { results: [{ id: 'a', ok: true, record: {} }], succeeded: 1, failed: 0 };

vi.mock('../../src/api/client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(async () => ({ data: { data: BULK_OUTCOME } })),
    put: vi.fn(async () => ({ data: { data: { ref: 'INC-1', status: 'resolved' } } })),
    patch: vi.fn()
  }
}));

const { apiClient } = await import('../../src/api/client.js');
const dsarApi = await import('../../src/api/dsar.api.js');
const settingsApi = await import('../../src/api/settings.api.js');
const vendorsApi = await import('../../src/api/vendors.api.js');
const incidentsApi = await import('../../src/api/incidents.api.js');

beforeEach(() => {
  apiClient.post.mockClear();
  apiClient.put.mockClear();
});

describe('bulk endpoints', () => {
  it('T-WF-API-01 bulkTransitionDsars posts the ids and target status and returns the outcome', async () => {
    const body = { ids: ['a', 'b'], to: 'in_progress', comment: 'verified' };
    expect(await dsarApi.bulkTransitionDsars(body)).toEqual(BULK_OUTCOME);
    expect(apiClient.post).toHaveBeenCalledWith('/dsars/bulk/transition', body);
  });

  it('T-WF-API-02 bulkResolveRetention posts the ids and comment', async () => {
    const body = { ids: ['a'], comment: 'purged' };
    expect(await settingsApi.bulkResolveRetention(body)).toEqual(BULK_OUTCOME);
    expect(apiClient.post).toHaveBeenCalledWith('/retention-violations/bulk/resolve', body);
  });
});

describe('incident triage', () => {
  it('T-WF-API-03 setIncidentTriage puts one incident\'s triage by its stable ref', async () => {
    const body = { application_id: 'app-1', status: 'resolved', note: 'fixed' };
    expect(await incidentsApi.setIncidentTriage('INC-7f3a9c21', body)).toEqual({ ref: 'INC-1', status: 'resolved' });
    expect(apiClient.put).toHaveBeenCalledWith('/incidents/INC-7f3a9c21/triage', body);
    await incidentsApi.setIncidentTriage('INC/odd ref', body);
    expect(apiClient.put).toHaveBeenLastCalledWith('/incidents/INC%2Fodd%20ref/triage', body);
  });

  it('T-WF-API-04 bulkSetIncidentTriage posts the refs', async () => {
    const body = { application_id: 'app-1', refs: ['INC-1', 'INC-2'], status: 'dismissed' };
    expect(await incidentsApi.bulkSetIncidentTriage(body)).toEqual(BULK_OUTCOME);
    expect(apiClient.post).toHaveBeenCalledWith('/incidents/bulk/triage', body);
  });
});

describe('single-record actions the desks call', () => {
  it('T-WF-API-05 DSAR transition and respond, vendor create and activate keep their request shapes', async () => {
    await dsarApi.transitionDsar('rec-1', { to: 'in_progress' });
    expect(apiClient.post).toHaveBeenLastCalledWith('/dsars/rec-1/transition', { to: 'in_progress' });
    await dsarApi.respondDsar('rec-1', { response_text: 'Done' });
    expect(apiClient.post).toHaveBeenLastCalledWith('/dsars/rec-1/respond', { response_text: 'Done' });
    await vendorsApi.createVendor({ application_id: 'app-1', name: 'Freshdesk' });
    expect(apiClient.post).toHaveBeenLastCalledWith('/vendors', { application_id: 'app-1', name: 'Freshdesk' });
    await vendorsApi.activateVendor('rec-2');
    expect(apiClient.post).toHaveBeenLastCalledWith('/vendors/rec-2/activate');
  });
});
