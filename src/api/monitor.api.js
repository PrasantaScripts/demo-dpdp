import { apiClient } from './client.js';

export const kpis = (params) => apiClient.get('/monitor/kpis', { params }).then((r) => r.data.data);
export const violations = (params) => apiClient.get('/monitor/violations', { params }).then((r) => r.data.data);
export const dpia = (params) => apiClient.get('/monitor/dpia', { params }).then((r) => r.data.data);
export const graphValidation = () => apiClient.get('/monitor/graph-validation').then((r) => r.data.data);
export const breachTemplates = (language) => apiClient.get('/breach-templates', { params: { language } }).then((r) => r.data.data);
