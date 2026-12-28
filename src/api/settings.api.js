import { apiClient } from './client.js';

// Organization
export const getOrganization = () => apiClient.get('/organization').then((r) => r.data.data);
export const patchOrganization = (body) => apiClient.patch('/organization', body).then((r) => r.data.data);

// Audit
export const listAudit = (params) => apiClient.get('/audit-log', { params }).then((r) => r.data.data);

// Retention violations
export const listRetentionViolations = (params) => apiClient.get('/retention-violations', { params }).then((r) => r.data.data);
export const resolveViolation = (id, body) => apiClient.post(`/retention-violations/${id}/resolve`, body).then((r) => r.data.data);
// body: { ids: string[] (1..200), comment } → { results: [{ id, ok, record? | error? }], succeeded, failed }
export const bulkResolveRetention = (body) => apiClient.post('/retention-violations/bulk/resolve', body).then((r) => r.data.data);

// Webhook deliveries
export const listDeliveries = (params) => apiClient.get('/webhook-deliveries', { params }).then((r) => r.data.data);
