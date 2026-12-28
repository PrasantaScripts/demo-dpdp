import { apiClient } from './client.js';

// Purposes
export const listPurposes = (params) => apiClient.get('/purposes', { params }).then((r) => r.data.data);
export const createPurpose = (body) => apiClient.post('/purposes', body).then((r) => r.data.data);
export const retirePurpose = (id) => apiClient.post(`/purposes/${id}/retire`).then((r) => r.data.data);
export const patchPurpose = (id, body) => apiClient.patch(`/purposes/${id}`, body).then((r) => r.data.data);

// Screens
export const listScreens = (params) => apiClient.get('/consent-screens', { params }).then((r) => r.data.data);
export const createScreen = (body) => apiClient.post('/consent-screens', body).then((r) => r.data.data);
export const patchScreen = (id, body) => apiClient.patch(`/consent-screens/${id}`, body).then((r) => r.data.data);
export const getScreen = (id) => apiClient.get(`/consent-screens/${id}`).then((r) => r.data.data);
export const lintScreen = (id) => apiClient.get(`/consent-screens/${id}/lint`).then((r) => r.data.data);
// Approval gate — consent_screen_flow.md §3.4
export const requestApproval = (id) => apiClient.post(`/consent-screens/${id}/request-approval`).then((r) => r.data.data);
export const approveScreen = (id) => apiClient.post(`/consent-screens/${id}/approve`).then((r) => r.data.data);
export const translateScreen = (id, languages) => apiClient.post(`/consent-screens/${id}/translate`, { languages }).then((r) => r.data.data);
// §3.11 — a reviewer corrects one language, then OrgAdmin or DPO approves it.
export const updateTranslation = (id, language, body) =>
  apiClient.patch(`/consent-screens/${id}/translations/${language}`, body).then((r) => r.data.data);
export const approveTranslation = (id, language) =>
  apiClient.post(`/consent-screens/${id}/translations/${language}/approve`).then((r) => r.data.data);
export const publishScreen = (id) => apiClient.post(`/consent-screens/${id}/publish`).then((r) => r.data.data);
// An Organization Admin or DPO: approve their own change and publish it (2026-11-12).
export const approveAndPublishScreen = (id) => apiClient.post(`/consent-screens/${id}/approve-and-publish`).then((r) => r.data.data);
export const archiveScreen = (id) => apiClient.post(`/consent-screens/${id}/archive`).then((r) => r.data.data);

// Vault
export const consentSummary = (params) => apiClient.get('/consent/summary', { params }).then((r) => r.data.data);
export const principalSearch = (q) => apiClient.get('/consent/principals/search', { params: { q } }).then((r) => r.data.data);
export const principalHistory = (id) => apiClient.get(`/consent/principals/${id}/history`).then((r) => r.data.data);
// The person's signed receipt, as the text a person reads (?format=text): the
// Consent vault page saves it as a .txt file.
export const principalReceiptText = (id) =>
  apiClient.get(`/consent/principals/${id}/receipt`, { params: { format: 'text' }, responseType: 'text' }).then((r) => r.data);
export const adminEvent = (body) => apiClient.post('/consent/admin-event', body).then((r) => r.data.data);
// The two drill-downs: the people behind one purpose, and behind one PII type.
export const purposePrincipals = (purposeKey, params) =>
  apiClient.get(`/consent/purposes/${encodeURIComponent(purposeKey)}/principals`, { params }).then((r) => r.data.data);
export const piiPrincipals = (code, params) =>
  apiClient.get(`/consent/pii/${encodeURIComponent(code)}/principals`, { params }).then((r) => r.data.data);
export const consentRecommendations = () => apiClient.get('/consent/recommendations').then((r) => r.data.data);
