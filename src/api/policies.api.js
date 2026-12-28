import { apiClient } from './client.js';

// Policy documents, per application (2026-12-22; server/src/routes/policies.js).
// `application_id` always travels with the request: the documents are the
// application's, never the organisation's.

export const listPolicies = (applicationId) =>
  apiClient.get('/policies', { params: { application_id: applicationId } }).then((r) => r.data.data);
export const savePolicy = (kind, applicationId, fields) =>
  apiClient.put(`/policies/${kind}`, { application_id: applicationId, ...fields }).then((r) => r.data.data);
export const translatePolicy = (kind, applicationId, languages) =>
  apiClient.post(`/policies/${kind}/translate`, { application_id: applicationId, languages }).then((r) => r.data.data);
export const generatePolicy = (kind, applicationId) =>
  apiClient.post(`/policies/${kind}/generate`, { application_id: applicationId }).then((r) => r.data.data);
export const restorePolicy = (kind, applicationId) =>
  apiClient.post(`/policies/${kind}/restore-original`, { application_id: applicationId }).then((r) => r.data.data);
export const publishPolicy = (kind, applicationId) =>
  apiClient.post(`/policies/${kind}/publish`, { application_id: applicationId }).then((r) => r.data.data);
