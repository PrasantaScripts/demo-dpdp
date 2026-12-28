// The API client functions of incident attachments (2026-12-02): the path,
// method and params each one sends. T-ATTACH-API-* IDs appear verbatim.
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/api/client.js', () => ({
  apiClient: {
    get: vi.fn(async () => ({ data: { data: [{ id: 'a' }] } })),
    post: vi.fn(async () => ({ data: { data: { id: 'b' } } })),
    delete: vi.fn(async () => ({ status: 204 }))
  }
}));

const { apiClient } = await import('../../src/api/client.js');
const incidentsApi = await import('../../src/api/incidents.api.js');

describe('incident attachments API', () => {
  it('T-ATTACH-API-01 lists, adds and removes with the application id, encoding the ref', async () => {
    expect(await incidentsApi.listIncidentAttachments('INC/odd', 'app-1')).toEqual([{ id: 'a' }]);
    expect(apiClient.get).toHaveBeenLastCalledWith('/incidents/INC%2Fodd/attachments', { params: { application_id: 'app-1' } });

    const body = { application_id: 'app-1', kind: 'link', title: 'DPA', url: 'https://x.example', doc_type: 'policy' };
    expect(await incidentsApi.addIncidentAttachment('INC-1', body)).toEqual({ id: 'b' });
    expect(apiClient.post).toHaveBeenLastCalledWith('/incidents/INC-1/attachments', body);

    await incidentsApi.removeIncidentAttachment('INC-1', 'att-1', 'app-1');
    expect(apiClient.delete).toHaveBeenLastCalledWith('/incidents/INC-1/attachments/att-1', { params: { application_id: 'app-1' } });
  });

  it('T-ATTACH-API-02 download asks for a blob through the API client and returns it', async () => {
    const blob = new Blob(['x']);
    apiClient.get.mockResolvedValueOnce({ data: blob });
    expect(await incidentsApi.downloadIncidentAttachment('INC-1', 'att-2', 'app-1')).toBe(blob);
    expect(apiClient.get).toHaveBeenLastCalledWith('/incidents/INC-1/attachments/att-2/download', {
      params: { application_id: 'app-1' }, responseType: 'blob'
    });
  });
});
