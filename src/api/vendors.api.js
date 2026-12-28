import { apiClient } from './client.js';

export const listVendors = (params) => apiClient.get('/vendors', { params }).then((r) => r.data);
export const getVendor = (id) => apiClient.get(`/vendors/${id}`).then((r) => r.data.data);
export const createVendor = (body) => apiClient.post('/vendors', body).then((r) => r.data.data);
export const patchVendor = (id, body) => apiClient.patch(`/vendors/${id}`, body).then((r) => r.data.data);
export const activateVendor = (id) => apiClient.post(`/vendors/${id}/activate`).then((r) => r.data.data);
export const listDocs = (vendorId) => apiClient.get(`/vendors/${vendorId}/documents`).then((r) => r.data.data);
export const uploadDoc = (vendorId, body) => apiClient.post(`/vendors/${vendorId}/documents`, body).then((r) => r.data.data);
export const deleteDoc = (id) => apiClient.delete(`/vendor-documents/${id}`).then((r) => r.data);
export const draftClauses = (id) => apiClient.get(`/vendors/${id}/draft-clauses`).then((r) => r.data.data);
