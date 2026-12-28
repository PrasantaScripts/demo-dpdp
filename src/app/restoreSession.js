import { store, setSession } from './store.js';
import { refreshSession } from '../api/client.js';
import { fetchMe } from '../api/auth.api.js';

// After a page refresh the access token (kept in memory only) is gone, but the
// httpOnly sign-in cookie is still there: trade it for a new access token and
// load who is signed in (2026-11-12). Resolves true when signed in again,
// false otherwise (no cookie, signed out, expired). Several callers at once
// share one attempt.
let restoring = null;

export function restoreSession() {
  if (!restoring) {
    restoring = (async () => {
      try {
        const { access_token, refresh_token } = await refreshSession();
        store.dispatch(setSession({ access_token, refresh_token }));
        const me = await fetchMe();
        store.dispatch(setSession({ user: me.user, organization: me.organization }));
        return true;
      } catch {
        return false;
      } finally {
        restoring = null;
      }
    })();
  }
  return restoring;
}
