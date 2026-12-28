// Loads what the consent designer works on, for the application chosen in the
// sidebar: the application list (only when the app shell has not loaded it),
// the purposes, notices, organization (the DPO contact) and the saved
// screens. Same requests, in the same rounds, as the old page (N-02..N-06 in
// docs/redesign-notes/inventory-consent-designer.md).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import * as consentApi from '../../../api/consent.api.js';
import * as noticesApi from '../../../api/notices.api.js';
import * as appsApi from '../../../api/applications.api.js';
import * as settingsApi from '../../../api/settings.api.js';
import * as policiesApi from '../../../api/policies.api.js';
import { normalizePurposeKey } from '../../../lib/purposeKey.js';
import { screenFromServer } from './screenModel.js';

// `pageData` is the /ui/consent answer: undefined while it loads. The requests
// start at once, without waiting for it (2026-12-08); only turning the saved
// screens into editor screens waits, because that needs the brand colours.
export function useConsentData(pageData) {
  const brandAccentsFromPage = pageData?.brand_accents;
  const pageReady = !!pageData;
  const currentAppId = useSelector((s) => s.session?.currentAppId);
  // The application list the app already holds (AppShell loads it once and
  // Settings → Applications keeps it current), so the page does not ask again
  // (2026-11-13). Fetched here only when it is not loaded yet.
  const sharedAppList = useSelector((s) => s.session?.appList);
  const sharedAppsLoaded = useSelector((s) => !!s.session?.loaded);
  const [fetchedApps, setFetchedApps] = useState(null);
  const apps = sharedAppsLoaded ? sharedAppList : (fetchedApps || []);
  // The list has arrived: [] then really means "no application yet".
  const appsLoaded = sharedAppsLoaded || fetchedApps !== null;

  // The application's screens: the ones saved in the database plus any new
  // screen not saved yet. Demo screens from /ui/consent are not shown.
  const [screens, setScreens] = useState([]);
  // The latest list, for the selection check after a load.
  const screensRef = useRef(screens);
  screensRef.current = screens;
  // The application whose saved screens have arrived. Until then the page
  // shows its skeleton — not "No consent screens yet" (2026-11-17).
  const [screensLoadedFor, setScreensLoadedFor] = useState(null);
  // Rows are identified by a key that never changes; display ids are labels.
  const [selectedKey, setSelectedKey] = useState(null);
  const [purposes, setPurposes] = useState([]);
  // The DPO / Grievance Officer (Settings → Organization) — lint C15, S.6(3).
  const [grievance, setGrievance] = useState(null);
  const [noticeByPurpose, setNoticeByPurpose] = useState({});
  // The application's policy documents (2026-12-22): Branding lists them and
  // the preview draws them. null until they arrive, or when they cannot load.
  const [policyDocuments, setPolicyDocuments] = useState(null);

  useEffect(() => {
    if (sharedAppsLoaded) return;
    appsApi.listApplications()
      .then((r) => setFetchedApps(r.data || []))
      .catch(() => setFetchedApps([]));
  }, [sharedAppsLoaded]);

  // The chosen application, if it still exists (a remembered one may belong
  // to another database); otherwise the first one.
  const appId = apps.find((a) => a.id === currentAppId)?.id || apps[0]?.id || '';
  const appName = apps.find((a) => a.id === appId)?.name || 'application';

  const loadCatalogue = useCallback(async () => {
    if (!appId) return {};
    const [ps, ns, org, documents] = await Promise.all([
      consentApi.listPurposes({ application_id: appId }).catch(() => []),
      noticesApi.listNotices({ application_id: appId }).catch(() => ({ data: [] })),
      settingsApi.getOrganization().catch(() => null),
      policiesApi.listPolicies(appId).catch(() => null)
    ]);
    setPolicyDocuments(documents);
    setPurposes(ps);
    setGrievance(org?.grievance_contact || null);
    const map = {};
    // Keyed by the normalised purpose key: older notices were saved with
    // CamelCase keys, and must still bind to a snake_case purpose.
    for (const n of ns.data || []) map[normalizePurposeKey(n.purpose_key)] = n;
    setNoticeByPurpose(map);
    return map;
  }, [appId]);

  // The brand colours, as one value that changes only when the colours do. A
  // fresh copy of the page data is a new object every time; depending on it
  // directly made the page load its screens again with each copy (2026-11-13).
  const brandAccentsKey = JSON.stringify(brandAccentsFromPage || []);
  const brandAccents = useMemo(() => JSON.parse(brandAccentsKey), [brandAccentsKey]);

  // Saved screens come back from the database every time the page opens, so a
  // refresh never loses them. New screens that are not saved yet are kept.
  const loadScreens = useCallback(async (noticeMap, fetched) => {
    if (!appId) return;
    const loaded = fetched
      .filter((s) => s.status !== 'archived')
      .map((s) => screenFromServer(s, { brandAccents, noticeByPurpose: noticeMap }));
    setScreens((current) => [...loaded, ...current.filter((c) => !c.server_id && c.application_id === appId)]);
    // After an application switch the old selection belongs to the other
    // application: select this one's first screen instead of leaving the
    // editor blank (bug B-6).
    setSelectedKey((key) => {
      const savedHere = loaded.some((s) => s.rowKey === key);
      const unsavedHere = screensRef.current.some((s) => s.rowKey === key && !s.server_id && s.application_id === appId);
      return key && (savedHere || unsavedHere) ? key : loaded[0]?.rowKey || null;
    });
  }, [appId, brandAccents]);

  // What the server sent for an application: its notices by purpose and its
  // saved screens, before they are turned into editor screens.
  const [fetched, setFetched] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // One round instead of two: the screens are asked for together with the
      // purposes, notices and organization (2026-11-13).
      const [noticeMap, rows] = await Promise.all([
        loadCatalogue(),
        appId ? consentApi.listScreens({ application_id: appId }).catch(() => []) : Promise.resolve([])
      ]);
      if (cancelled) return;
      setFetched({ appId, noticeMap: noticeMap || {}, rows });
    })();
    return () => { cancelled = true; };
  }, [loadCatalogue, appId]);

  // Once both the saved screens and the page's brand colours are in, the
  // screens are shown. A change of colours redraws them without asking the
  // server again.
  useEffect(() => {
    if (!pageReady || !fetched || fetched.appId !== appId) return;
    loadScreens(fetched.noticeMap, fetched.rows);
    setScreensLoadedFor(appId);
  }, [pageReady, fetched, appId, loadScreens]);

  return {
    apps, appsLoaded, appId, appName,
    // Loaded: the application list is in, and this application's screens too.
    screens, setScreens, screensLoaded: appsLoaded && (!appId || screensLoadedFor === appId),
    selectedKey, setSelectedKey,
    purposes, grievance, noticeByPurpose, brandAccents, policyDocuments
  };
}
