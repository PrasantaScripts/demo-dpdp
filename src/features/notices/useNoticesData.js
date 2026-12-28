import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import * as noticesApi from '../../api/notices.api.js';
import * as consentApi from '../../api/consent.api.js';
import * as appsApi from '../../api/applications.api.js';
import * as settingsApi from '../../api/settings.api.js';
import { getPage } from '../../api/ui.api.js';

// The page's last lists for each signed-in person and application
// (2026-12-09). Coming back to Notice design, or switching back to an
// application already seen, shows them at once while a fresh copy loads
// behind them, instead of the grey skeleton every time. Keyed by the user,
// so another person signing in on the same browser never sees them.
const rememberedPages = new Map();

/** Forget every remembered copy (tests start each case from an empty page). */
export function forgetRememberedNotices() {
  rememberedPages.clear();
}

// One empty list for "nothing yet", so what is memoised on it is not redone.
const NOTHING = [];

/**
 * What Notice design loads: the application list (only when the app-wide one
 * is not loaded yet), the analysis graph's notices page, the application's
 * notices and purposes, and the organization's DPO / Grievance Officer.
 * The requests are exactly the pre-redesign ones (e2e contract baselines).
 *
 * `load(true)` refreshes in place without the loading state: Generate notices
 * refreshes after each notice it makes, and swapping the page for the
 * skeleton would lose its progress (2026-11-18).
 */
export function useNoticesData() {
  const currentAppId = useSelector((state) => state.session?.currentAppId);
  const userId = useSelector((state) => state.auth?.user?.id);
  // The application list the app already holds (AppShell loads it once and
  // Settings → Applications keeps it current), so the page does not ask again
  // (2026-11-13). Fetched here only when it is not loaded yet.
  const sharedAppList = useSelector((state) => state.session?.appList);
  const sharedAppsLoaded = useSelector((state) => !!state.session?.loaded);
  const [fetchedApps, setFetchedApps] = useState(null);
  const apps = sharedAppsLoaded ? sharedAppList : (fetchedApps || []);
  // The list has arrived: [] then really means "no application yet".
  const appsLoaded = sharedAppsLoaded || fetchedApps !== null;

  useEffect(() => {
    if (sharedAppsLoaded) return;
    appsApi.listApplications()
      .then((response) => setFetchedApps(response.data || []))
      .catch(() => setFetchedApps([]));
  }, [sharedAppsLoaded]);

  // The chosen application, if it still exists; otherwise the first one.
  const appId = apps.find((app) => app.id === currentAppId)?.id || apps[0]?.id || '';
  const appName = apps.find((app) => app.id === appId)?.name || '';
  const pageKey = `${userId || ''}|${appId}`;

  // The lists on screen, with the key they belong to:
  // { key, graph, notices, purposes, grievance }.
  const [shown, setShown] = useState(() => (appId ? rememberedPages.get(pageKey) || null : null));
  const [loading, setLoading] = useState(() => !(appId && rememberedPages.has(pageKey)));
  const [error, setError] = useState('');

  // The key the page shows now. An answer that comes back after the person
  // switched application belongs to the old key: it is remembered for that
  // key, never shown here.
  const shownKey = useRef(pageKey);
  shownKey.current = pageKey;

  // Bumped each time a notice is put in the list from an action's answer
  // (putNotice). A reload that started before that change would bring back
  // the notice as it was, so its notice list is not used (2026-12-09).
  const localChanges = useRef(0);

  const load = useCallback(async (refresh = false) => {
    if (!appId) return;
    const key = pageKey;
    const remembered = rememberedPages.get(key);
    // Opening the page (or switching to an application seen before) with a
    // copy at hand: show it now and refresh quietly behind it.
    const reopening = refresh !== true && !!remembered;
    if (reopening) {
      setShown(remembered);
      setLoading(false);
      setError('');
    } else if (refresh !== true) {
      setLoading(true);
    }
    const changesWhenStarted = localChanges.current;
    try {
      // The graph page is null when the application has never had a run.
      const [graphData, noticeList, purposeList, organization] = await Promise.all([
        getPage('notices').catch(() => null),
        noticesApi.listNotices({ application_id: appId }),
        consentApi.listPurposes({ application_id: appId }),
        settingsApi.getOrganization().catch(() => null)
      ]);
      const fresh = {
        key,
        graph: graphData,
        notices: noticeList.data || [],
        purposes: purposeList || [],
        grievance: organization?.grievance_contact || null
      };
      if (shownKey.current !== key) {
        rememberedPages.set(key, fresh);
        return;
      }
      const changedMeanwhile = localChanges.current !== changesWhenStarted;
      setShown((current) => {
        if (changedMeanwhile && current?.key === key) return { ...fresh, notices: current.notices };
        return fresh;
      });
      setError('');
    } catch (loadError) {
      if (shownKey.current !== key) return;
      // A copy is on screen: a failed quiet refresh keeps it.
      if (reopening) return;
      setError(loadError?.response?.data?.error?.message || 'Failed to load notices');
    } finally {
      // An answer for another application must not end this one's loading.
      if (shownKey.current === key) setLoading(false);
    }
  }, [appId, pageKey]);

  useEffect(() => { load(); }, [load]);

  // Whatever is on screen is what the page shows when the person comes back.
  useEffect(() => {
    if (shown) rememberedPages.set(shown.key, shown);
  }, [shown]);

  // A notice as the server just answered it (made, saved, approved,
  // published …), put in the list at once instead of waiting for every list
  // to reload (2026-12-08, 2026-12-09). One already listed keeps its place;
  // a new one goes last, as the server lists notices in the order they were made.
  const putNotice = useCallback((notice) => {
    if (!notice?.id) return;
    localChanges.current += 1;
    setShown((current) => {
      if (!current) return current;
      let found = false;
      const next = [];
      for (const existing of current.notices) {
        if (existing.id === notice.id) {
          next.push(notice);
          found = true;
        } else {
          next.push(existing);
        }
      }
      if (!found) next.push(notice);
      return { ...current, notices: next };
    });
  }, []);

  // Only this application's lists: right after a switch, until its own copy
  // is shown, the page is loading rather than showing the old application.
  const current = shown && shown.key === pageKey ? shown : null;
  const waitingForLists = !!appId && current === null && !error;

  return {
    apps,
    appsLoaded,
    appId,
    appName,
    graph: current ? current.graph : null,
    notices: current ? current.notices : NOTHING,
    purposes: current ? current.purposes : NOTHING,
    grievance: current ? current.grievance : null,
    loading: loading || waitingForLists,
    error,
    load,
    putNotice
  };
}
