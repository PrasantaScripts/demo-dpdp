import { apiClient } from './client.js';

export const listApplications = (params) => apiClient.get('/applications', { params }).then((r) => r.data);
export const createApplication = (body) => apiClient.post('/applications', body).then((r) => r.data.data);
export const patchApplication = (id, body) => apiClient.patch(`/applications/${id}`, body).then((r) => r.data.data);
export const archiveApplication = (id) => apiClient.post(`/applications/${id}/archive`).then((r) => r.data.data);
// Creates the starter purposes + published notices a screen needs before it can
// be published. Idempotent — existing records are left untouched.
export const seedConsentCatalogue = (id) => apiClient.post(`/applications/${id}/seed-consent-catalogue`).then((r) => r.data.data);

export const listUsers = () => apiClient.get('/users').then((r) => r.data.data);
// Add a user with a first password; they choose their own at first sign-in.
export const createUser = (body) => apiClient.post('/users', body).then((r) => r.data.data);
// A new first password for someone; they are signed out and choose their own again.
export const resetUserPassword = (id, body) => apiClient.post(`/users/${id}/reset-password`, body).then((r) => r.data.data);
export const changeUserRoles = (id, body) => apiClient.put(`/users/${id}/roles`, body).then((r) => r.data.data);

export const listApiKeys = (appId) => apiClient.get(`/applications/${appId}/api-keys`).then((r) => r.data.data);
export const createApiKey = (appId, body) => apiClient.post(`/applications/${appId}/api-keys`, body).then((r) => r.data.data);
export const rotateApiKey = (id, body) => apiClient.post(`/api-keys/${id}/rotate`, body).then((r) => r.data.data);
export const revokeApiKey = (id) => apiClient.post(`/api-keys/${id}/revoke`).then((r) => r.data.data);

export const listWebhookEndpoints = (params) => apiClient.get('/webhook-endpoints', { params }).then((r) => r.data.data);
export const createWebhookEndpoint = (body) => apiClient.post('/webhook-endpoints', body).then((r) => r.data.data);
export const deleteWebhookEndpoint = (id) => apiClient.delete(`/webhook-endpoints/${id}`);
