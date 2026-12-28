import { apiClient } from './client.js';

export const listRopa = (params) => apiClient.get('/ropa', { params }).then((r) => r.data.data);
export const listClauses = (params) => apiClient.get('/clauses', { params }).then((r) => r.data.data);
export const listControls = () => apiClient.get('/controls').then((r) => r.data.data);
export const listIncidents = (params) => apiClient.get('/incidents', { params }).then((r) => r.data.data);
export const getIncident = (id) => apiClient.get(`/incidents/${id}`).then((r) => r.data.data);
