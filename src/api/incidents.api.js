import { apiClient } from './client.js';

// Triage of root-cause incidents (2026-11-28). `ref` is the incident's stable
// id from /ui/rca (`incident.ref`, INC-<hash>), not its display id.
// status: 'open' | 'acknowledged' | 'resolved' | 'dismissed'. An omitted note
// keeps the stored one; '' clears it.

// body: { application_id, status, note? } → { ref, application_id, status, note, updated_at, updated_by, updated_by_name }
export const setIncidentTriage = (ref, body) =>
  apiClient.put(`/incidents/${encodeURIComponent(ref)}/triage`, body).then((r) => r.data.data);

// body: { application_id, refs: string[] (1..200), status, note? } → { results: [{ id: ref, ok, record? | error? }], succeeded, failed }
export const bulkSetIncidentTriage = (body) => apiClient.post('/incidents/bulk/triage', body).then((r) => r.data.data);

// Evidence on an incident (2026-12-02): links, and files the server keeps in
// S3. Every call names the application the incident belongs to.

// → [{ id, ref, application_id, kind: 'link'|'file', doc_type, title, note, url, filename, mime, size_bytes, uploaded_by_name, created_at }], newest first
export const listIncidentAttachments = (ref, applicationId) =>
  apiClient.get(`/incidents/${encodeURIComponent(ref)}/attachments`, { params: { application_id: applicationId } })
    .then((r) => r.data.data);

// body: { application_id, kind: 'link', title, url, doc_type, note? }
//     | { application_id, kind: 'file', title?, doc_type, note?, filename, mime, content_base64 }
// A file while the server has no storage set up → 503 STORAGE_NOT_CONFIGURED.
export const addIncidentAttachment = (ref, body) =>
  apiClient.post(`/incidents/${encodeURIComponent(ref)}/attachments`, body).then((r) => r.data.data);

export const removeIncidentAttachment = (ref, id, applicationId) =>
  apiClient.delete(`/incidents/${encodeURIComponent(ref)}/attachments/${encodeURIComponent(id)}`, { params: { application_id: applicationId } });

// The file's bytes as a Blob, through the signed-in client (no external URL is fetched).
export const downloadIncidentAttachment = (ref, id, applicationId) =>
  apiClient.get(`/incidents/${encodeURIComponent(ref)}/attachments/${encodeURIComponent(id)}/download`, {
    params: { application_id: applicationId },
    responseType: 'blob'
  }).then((r) => r.data);

// Violations export (2026-12-02). params: { application_id, format: 'xlsx' | 'pdf',
// kind?, severity?, triage? }, each filter a comma-separated list, absent for all.
// → the axios response: `data` is the file (a Blob), `headers['content-disposition']` names it.
export const exportViolations = (params) => apiClient.get('/incidents/export', { params, responseType: 'blob' });
