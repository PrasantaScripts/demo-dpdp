import axios from 'axios';
import { store } from '../app/store.js';
import { demoAdapter } from '../demo/api/adapter.js';

// Demo build: every call is answered in the browser by the demo adapter
// (src/demo/api). No request leaves the page.
export const apiClient = axios.create({
  baseURL: '/api/v1',
  adapter: demoAdapter
});

// Paths that must NOT be auto-scoped by application_id. These operate at
// org level (users, org settings) or manage the applications themselves.
const APP_SCOPE_SKIP = [
  /^\/applications(\/|$|\?)/,
  /^\/organization(\/|$|\?)/,
  /^\/users(\/|$|\?)/,
  /^\/auth(\/|$|\?)/,
  /^\/setup(\/|$|\?)/,
  /^\/webhook-endpoints(\/|$|\?)/,
  /^\/webhook-deliveries(\/|$|\?)/,
  /^\/audit(\/|$|\?)/,
  /^\/api-keys(\/|$|\?)/
];

function shouldScope(url = '') {
  return !APP_SCOPE_SKIP.some((rx) => rx.test(url));
}

apiClient.interceptors.request.use((config) => {
  const appId = store.getState().session?.currentAppId;
  if (appId && shouldScope(config.url || '')) {
    config.params = config.params || {};
    if (config.params.application_id === undefined) {
      config.params.application_id = appId;
    }
  }
  return config;
});

// POST /auth/refresh → { access_token, refresh_token }. In the demo this
// succeeds while this browser tab is signed in (see src/demo/api/handlers).
export function refreshSession() {
  return apiClient.post('/auth/refresh', {}).then((res) => res.data.data);
}
