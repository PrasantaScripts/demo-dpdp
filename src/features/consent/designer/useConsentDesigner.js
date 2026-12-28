// The consent designer's state and behaviour in one place (docs/ARCHITECTURE.md
// §13): what is loaded, the screen being edited, every edit, the saves and the
// step tracker. The view components only read from it and call its functions.
// The logic is the old ConsentManagerPage.jsx's, unchanged apart from the
// approved D-07 fixes (B-1..B-4) and B-5 / B-6.
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useStableHandlers } from '../../../hooks/useStableHandlers.js';
import { SCHEDULED_LANGUAGES } from '../../../fixtures/languages.js';
import { normalizePurposeKey } from '../../../lib/purposeKey.js';
import { lintScreen, blockingProblems } from '../../../lib/screenLint.js';
import { normalizeDesign } from '../../../lib/screenDesign.js';
import { permissionsOf } from '../../../lib/permissions.js';
import { canSelfPublish } from '../../../lib/selfPublish.js';
import { publishProgress } from '../publishProgress.js';
import { useScreenActions } from './useScreenActions.js';
import { plainCheck } from './checkWording.js';
import {
  WIDGET_API, apiBody, groupScreens, inWidgetOrder, nextDisplayId, purposeBlockFrom,
  translationState, unsavedScreen
} from './screenModel.js';

// `data` is useConsentData's answer. The page starts it before /ui/consent has
// answered, so the two load side by side.
export function useConsentDesigner(pageData, data) {
  const { appId, screens, setScreens, selectedKey, setSelectedKey, purposes, noticeByPurpose, grievance } = data;
  const me = useSelector((st) => st.auth?.user);
  const myPermissions = useMemo(() => permissionsOf(me), [me]);

  const [previewLang, setPreviewLang] = useState('en');
  // Which widget type of the screen the preview draws ("Preview as").
  const [previewWidget, setPreviewWidget] = useState(null);
  // The purposes ticked in the Add purpose list, added together (2026-11-17).
  const [addChoices, setAddChoices] = useState([]);

  const allScreens = useMemo(() => screens.filter((s) => s.application_id === appId), [screens, appId]);
  // A group is one screen (2026-11-17): whichever of its screens was picked,
  // the editor works on the group's first one.
  // Worked out again only when the screens or the selection change, not on
  // every render (2026-12-08).
  const { screen, groupMembers } = useMemo(() => {
    const picked = allScreens.find((s) => s.rowKey === selectedKey);
    const editing = picked?.group_id ? (groupScreens(allScreens, picked.group_id)[0] || picked) : picked;
    const members = editing?.group_id ? groupScreens(allScreens, editing.group_id) : [];
    return { screen: editing, groupMembers: members };
  }, [allScreens, selectedKey]);
  // The widget types this screen covers: ticked on a new screen, or its group's.
  const screenTypes = useMemo(
    () => screen?.widgets || (groupMembers.length > 1 ? groupMembers.map((s) => s.widget) : [screen?.widget].filter(Boolean)),
    [screen, groupMembers]
  );
  const screenLanguages = screen?.languages;
  const chosenLanguages = useMemo(
    () => SCHEDULED_LANGUAGES.filter((l) => screenLanguages?.[l.code]),
    [screenLanguages]
  );

  const actions = useScreenActions({
    screen, setScreens, brandAccents: data.brandAccents, noticeByPurpose, chosenLanguages
  });

  // This screen's Translate run, and whether a language is still on its way.
  const run = actions.translationRun && actions.translationRun.screenKey === screen?.rowKey ? actions.translationRun : null;
  let translating = false;
  for (const entry of Object.values(run?.languages || {})) {
    if (entry.state === 'waiting' || entry.state === 'working') translating = true;
  }

  // The preview starts in English on every screen it shows, and goes back to
  // English when its language is unticked (bug B-5).
  const screenKey = screen?.rowKey;
  useEffect(() => { setPreviewLang('en'); }, [screenKey]);
  const previewLanguage = chosenLanguages.some((language) => language.code === previewLang) ? previewLang : 'en';

  // A change made by the person editing. The screen now has unsaved edits, and
  // an approval — requested or granted — no longer matches what is on screen,
  // so it is cancelled here, exactly as the server does when the edit is saved
  // (consent_screen_flow.md §3.4).
  function editScreen(patch) {
    setScreens((list) => list.map((d) => {
      if (d.rowKey !== screen?.rowKey) return d;
      // dirty: the server copy is behind (Save is needed); edited: the person
      // changed something (the unsaved mark and the leave guard, D-09).
      const next = { ...d, ...patch, dirty: true, edited: true };
      const approval = d.approval?.status;
      if (approval === 'approved' || approval === 'pending') {
        next.approval = { status: 'none' };
        if (d.status === 'approved' || d.status === 'pending_approval') next.status = 'draft';
        next.approvalClearedByEdit = true;
      }
      return next;
    }));
  }

  // Adds a screen that is not saved yet and selects it. Starting points and
  // duplicates fill in some fields; the rest is a blank screen (D-08).
  function addUnsavedScreen(fields = {}) {
    const fresh = unsavedScreen({
      appId,
      displayId: nextDisplayId(allScreens),
      accentHex: data.brandAccents[0],
      ...fields
    });
    setScreens((list) => [...list, fresh]);
    setSelectedKey(fresh.rowKey);
    actions.setErr('');
    return fresh;
  }

  // Adds every ticked purpose in one go (2026-11-17), in the list's order.
  function addPurposes(keys) {
    if (!screen || keys.length === 0) return;
    const added = [];
    for (const key of keys) {
      if (screen.purposes.some((p) => p.key === key)) continue;
      // The application's own Purpose record; there is no static fallback.
      const real = purposes.find((x) => x.key === key);
      if (!real) continue;
      added.push(purposeBlockFrom(real, noticeByPurpose));
    }
    if (added.length > 0) editScreen({ purposes: [...screen.purposes, ...added] });
    setAddChoices([]);
  }

  // The widget types ticked on a new screen; one always stays ticked.
  function chooseWidgetTypes(labels) {
    if (!screen?.widgets || labels.length === 0) return;
    const next = inWidgetOrder(labels);
    editScreen({ widgets: next, widget: next[0] });
  }

  function removePurpose(key) {
    if (!screen) return;
    editScreen({ purposes: screen.purposes.filter((p) => p.key !== key) });
  }

  function addItem(purposeKey, label) {
    if (!screen) return;
    editScreen({
      purposes: screen.purposes.map((p) => (p.key !== purposeKey || p.items.some((i) => i.label === label)
        ? p
        : { ...p, items: [...p.items, { label, on: true }] }))
    });
  }

  function toggleItem(purposeKey, label) {
    if (!screen) return;
    editScreen({
      purposes: screen.purposes.map((p) => (p.key !== purposeKey ? p : {
        ...p,
        items: p.items.map((i) => (i.label === label ? { ...i, on: !i.on } : i))
      }))
    });
  }

  // The server's own rules (lib/screenLint.js — the very same file), run on
  // exactly what Save draft would send, with what the server adds from the
  // database: the design, the DPO contact, and whether the application has a
  // published preference centre. So what passes here passes on the server.
  const hasPrefcenter = useMemo(
    () => allScreens.some((s) => s.widget === 'Preference center' && s.version > 0 && s.status !== 'archived'),
    [allScreens]
  );
  // C7: the application's published notices (a draft does not count).
  const publishedNoticeIds = useMemo(() => {
    const ids = new Set();
    for (const notice of Object.values(noticeByPurpose)) {
      if (notice.version > 0) ids.add(String(notice.id));
    }
    return ids;
  }, [noticeByPurpose]);

  // The checks run on a deferred copy of the screen (2026-12-08): while
  // someone types, React shows the letters first and checks when it can, and
  // a render that changes nothing on the screen (a step change, a click in
  // the preview) does not check again. When another screen is opened the
  // checks follow it at once, never showing the previous screen's.
  const deferredScreen = useDeferredValue(screen);
  const checkedScreen = deferredScreen?.rowKey === screen?.rowKey ? deferredScreen : screen;
  const lintResults = useMemo(() => {
    if (!checkedScreen) return [];
    const results = lintScreen(apiBody(checkedScreen), purposes, {
      design: checkedScreen.design, grievance, hasPrefcenter, publishedNoticeIds
    });
    // plainCheck: developer terms in a few check labels become plain words (R-11).
    return results.map(plainCheck);
  }, [checkedScreen, purposes, grievance, hasPrefcenter, publishedNoticeIds]);
  // C16 (a published preference centre, S.6(4)) is never shown as a warning
  // (product owner, 2026-11-13): listed with its tick once a preference centre
  // is published, left out until then.
  const checks = useMemo(() => lintResults.filter((r) => !(r.id === 'C16' && !r.pass)), [lintResults]);
  const lintBlockers = useMemo(() => blockingProblems(lintResults), [lintResults]);

  // Add purpose: the application's own purposes, grouped by whether a
  // published notice exists. A retired purpose is not offered (2026-11-27).
  const screenPurposes = screen?.purposes;
  const { candidates, withNotice, withoutNotice } = useMemo(() => {
    const onScreen = new Set((screenPurposes || []).map((p) => normalizePurposeKey(p.key)));
    const offered = purposes
      .filter((p) => p.status !== 'retired')
      .map((p) => ({ key: p.key, title: p.title || p.key }))
      .filter((c) => !onScreen.has(normalizePurposeKey(c.key)));
    const hasPublishedNotice = (c) => (noticeByPurpose[normalizePurposeKey(c.key)]?.version || 0) > 0;
    return {
      candidates: offered,
      withNotice: offered.filter(hasPublishedNotice),
      withoutNotice: offered.filter((c) => !hasPublishedNotice(c))
    };
  }, [screenPurposes, purposes, noticeByPurpose]);
  // Only ticks that can still be added count (one may have been added since).
  const addKeys = useMemo(
    () => addChoices.filter((key) => withNotice.some((c) => c.key === key)),
    [addChoices, withNotice]
  );

  const approvalState = screen?.approval?.status || 'none';
  // A published screen keeps its approval record, so "approved" alone no
  // longer means there is something to publish: it must also have changed
  // since the live version (saved changes, or edits not saved yet).
  const nothingToPublish = !!screen && screen.version > 0 && !screen.has_unpublished_changes && !screen.dirty;

  // The step tracker: where this screen is, and the one next action for the
  // signed-in user (publishProgress.js).
  const otherLanguages = chosenLanguages.filter((language) => language.code !== 'en');
  let languagesDone = 0;
  let languagesStale = 0;
  for (const language of otherLanguages) {
    const state = translationState(screen, language.code);
    if (state === 'approved') languagesDone += 1;
    if (state === 'stale') languagesStale += 1;
  }
  const progress = useMemo(() => (screen ? publishProgress({
    permissions: myPermissions,
    myUserId: me?.id,
    canSelfPublish: canSelfPublish(me),
    lintBlockers,
    languagesTotal: otherLanguages.length,
    languagesDone,
    languagesStale,
    translating,
    approval: screen.approval,
    clearedByEdit: !!screen.approvalClearedByEdit && approvalState === 'none',
    nothingToPublish,
    version: screen.version || 0,
    publishLabel: screen.publish_label
  }) : null), [
    screen, myPermissions, me, lintBlockers, otherLanguages.length, languagesDone, languagesStale,
    translating, approvalState, nothingToPublish
  ]);

  // The design the preview and the SDK both draw; complete even for a screen
  // saved before design settings existed. The same object until the design changes.
  const screenDesign = screen?.design;
  const design = useMemo(() => normalizeDesign(screenDesign), [screenDesign]);
  // The widget type the preview draws: the one picked under "Preview as",
  // else the screen's own.
  const shownWidget = screenTypes.includes(previewWidget) ? previewWidget : screen?.widget;

  // The edits, with one identity for the life of the designer, so a
  // memoised part (a purpose card) is not drawn again just because the
  // designer re-rendered (2026-12-08). They still act on the latest screen.
  const edits = useStableHandlers({
    editScreen, addUnsavedScreen, addPurposes, chooseWidgetTypes, removePurpose, addItem, toggleItem
  });

  return {
    ...data,
    allScreens, screen, groupMembers, screenTypes, chosenLanguages, otherLanguages,
    languagesDone, languagesStale, run, translating,
    previewLanguage, setPreviewLang, shownWidget, setPreviewWidget, widgetKind: WIDGET_API[shownWidget] || 'modal', design,
    checks, lintBlockers, progress, nothingToPublish,
    candidates, withNotice, withoutNotice, addKeys, setAddChoices,
    ...edits,
    ...actions
  };
}
