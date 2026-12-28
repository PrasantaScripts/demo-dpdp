import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as appsApi from '../api/applications.api.js';
import { setAppList } from '../app/store.js';

// Loads the org's application list once per authenticated session and
// mirrors it into the session slice. Called from AppShell to be app-wide.
export function useApplicationsLoader() {
  const dispatch = useDispatch();
  const token = useSelector((s) => s.auth.accessToken);
  const loaded = useSelector((s) => s.session.loaded);
  useEffect(() => {
    if (!token || loaded) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await appsApi.listApplications({ limit: 100 });
        if (!cancelled) dispatch(setAppList(r.data || []));
      } catch {
        if (!cancelled) dispatch(setAppList([]));
      }
    })();
    return () => { cancelled = true; };
  }, [token, loaded, dispatch]);
}
