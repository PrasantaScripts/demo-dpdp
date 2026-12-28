import { apiClient } from './client.js';

// Page-shaped read endpoints. Each returns exactly the shape documented in
// web/src/fixtures/<page>.js (the response contract of GET /api/v1/ui/*).
export async function getPage(page) {
  const { data } = await apiClient.get(`/ui/${page}`);
  return data.data; // null + meta.reason === 'no_run' when no analysis run exists
}

// The same page for a given application, not the one selected in the sidebar
// (Settings → Applications → Generate notices works on any of them).
export async function getPageFor(page, applicationId) {
  const { data } = await apiClient.get(`/ui/${page}`, { params: { application_id: applicationId } });
  return data.data;
}

// /ui/shell feeds both the rail counts and the topbar graph chip — share one
// in-flight request between the two hooks.
let shellPromise = null;
export function getShell({ fresh = false } = {}) {
  if (!shellPromise || fresh) {
    shellPromise = apiClient
      .get('/ui/shell')
      .then((r) => r.data.data)
      .catch((err) => {
        shellPromise = null;
        throw err;
      });
  }
  return shellPromise;
}

// appFilter: an application id to narrow, or '' for org-wide. The request
// interceptor injects the selected application unless the param is present,
// so '' is the explicit "all applications" escape hatch.
export function listAnalysisRuns(appFilter = '') {
  return apiClient
    .get('/analysis-runs', { params: { limit: 25, application_id: appFilter } })
    .then((r) => r.data.data);
}
