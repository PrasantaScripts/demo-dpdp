import { apiClient } from './client.js';

export const listDsars = (params) => apiClient.get('/dsars', { params }).then((r) => r.data);
export const getDsar = (id) => apiClient.get(`/dsars/${id}`).then((r) => r.data.data);
export const createDsar = (body) => apiClient.post('/dsars', body).then((r) => r.data.data);
export const patchDsar = (id, body) => apiClient.patch(`/dsars/${id}`, body).then((r) => r.data.data);
export const transitionDsar = (id, body) => apiClient.post(`/dsars/${id}/transition`, body).then((r) => r.data.data);
export const respondDsar = (id, body) => apiClient.post(`/dsars/${id}/respond`, body).then((r) => r.data.data);
// body: { ids: record_id[] (1..200), to, comment? } → { results: [{ id, ok, record? | error? }], succeeded, failed }
export const bulkTransitionDsars = (body) => apiClient.post('/dsars/bulk/transition', body).then((r) => r.data.data);
export const dsarPerformance = (params) => apiClient.get('/dsars/performance', { params }).then((r) => r.data.data);
export const dsarLocate = (id) => apiClient.get(`/dsars/${id}/locate`).then((r) => r.data.data);
export const dsarDraft = (id, language) => apiClient.get(`/dsars/${id}/draft`, { params: { language } }).then((r) => r.data.data);
export const dsarTranscription = (id) => apiClient.get(`/dsars/${id}/transcription`).then((r) => r.data.data);
