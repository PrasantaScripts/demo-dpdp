import { apiClient } from './client.js';

export const listNotices = (params) => apiClient.get('/notices', { params }).then((r) => r.data);
export const getNotice = (id) => apiClient.get(`/notices/${id}`).then((r) => r.data.data);
export const createNotice = (body) => apiClient.post('/notices', body).then((r) => r.data.data);
export const patchNotice = (id, body) => apiClient.patch(`/notices/${id}`, body).then((r) => r.data.data);
export const publishNotice = (id) => apiClient.post(`/notices/${id}/publish`).then((r) => r.data.data);
// An Organization Admin or DPO: approve their own change and publish it (2026-11-12).
export const approveAndPublishNotice = (id) => apiClient.post(`/notices/${id}/approve-and-publish`).then((r) => r.data.data);
// §3.11: machine-translate the body into the ticked languages (or the ones given).
export const translateNotice = (id, languages) => apiClient.post(`/notices/${id}/translate`, { languages }).then((r) => r.data.data);
// AI notice generation (2026-11-16): write, translate and save a draft notice
// for one purpose. Up to a few minutes: the AI writes, then every language.
export const generateNotice = (body) => apiClient.post('/notices/generate', body, { timeout: 300000 }).then((r) => r.data.data);
// A generated notice, back to how it was generated.
export const restoreOriginal = (id) => apiClient.post(`/notices/${id}/restore-original`, {}).then((r) => r.data.data);
export const noticeCoverage = (params) => apiClient.get('/notices/coverage', { params }).then((r) => r.data.data);
// §3.4 for notices: ask, then an OrgAdmin or DPO approves; publish comes after.
export const requestNoticeApproval = (id) => apiClient.post(`/notices/${id}/request-approval`).then((r) => r.data.data);
export const approveNotice = (id) => apiClient.post(`/notices/${id}/approve`).then((r) => r.data.data);
// The notice read aloud in one language (WAV). Fetched as a blob because the
// API needs the Authorization header, which an <audio src> cannot send.
export const noticeAudio = (id, language) => apiClient
  .get(`/notices/${id}/audio/${language}`, { responseType: 'blob', timeout: 120000 })
  .then((r) => r.data);
