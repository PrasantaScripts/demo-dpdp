import { apiClient } from './client.js';

// "Generate with AI" for a notice body, and what it has cost (2026-11-16).

// { available, provider, model, rates } — whether the server has an AI key.
export const getAiStatus = () => apiClient.get('/ai/status').then((r) => r.data.data);

// Writes a notice's English body; nothing is saved. The model thinks first and
// may be asked twice, so this can take a minute or two.
// → { body, failing_checks: [{ id, label, why }], attempts, model, cost: { usd, inr } }
export const generateNoticeBody = (body) => apiClient
  .post('/ai/notice-body', body, { timeout: 300000 })
  .then((r) => r.data.data);

// The cost report (Organization Admin and DPO).
export const getAiUsage = () => apiClient.get('/ai/usage').then((r) => r.data.data);
