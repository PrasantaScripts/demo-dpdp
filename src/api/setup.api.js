import { apiClient } from './client.js';

// First-run setup (2026-11-12). Both work before anyone has signed in.
// → { registered: boolean }
export const getSetupStatus = () => apiClient.get('/setup/status').then((r) => r.data.data);
// → { organization, user }; 403 once the app is registered.
export const registerOrganization = (body) => apiClient.post('/setup/register', body).then((r) => r.data.data);
