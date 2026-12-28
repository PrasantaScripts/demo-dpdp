import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useStableHandlers } from '../../hooks/useStableHandlers.js';
import { toast } from '@/components/primitives/sonner.jsx';
import * as noticesApi from '../../api/notices.api.js';
import * as consentApi from '../../api/consent.api.js';
import { SCHEDULED_LANGUAGES } from '../../fixtures/languages.js';
import { publishProgress } from '../consent/publishProgress.js';
import { canSelfPublish } from '../../lib/selfPublish.js';
import { editorBlockersOf, noticeLanguageDone, noticeLanguageStale, offeredMap } from './noticeRows.js';

// Like the Consent manager (2026-11-11): each language is its own Translate
// request, a few at once, so each shows up as soon as it is ready.
const PARALLEL_LANGUAGES = 4;
export const WAIT_FOR_TRANSLATION = 'Wait for the translation to finish';

// The server's message, with its details when it gives any.
function errorMessage(error, fallback, detailLabel = (detail) => detail) {
  const serverError = error?.response?.data?.error;
  if (serverError?.details?.length) return `${serverError.message}: ${serverError.details.map(detailLabel).join(' · ')}`;
  return serverError?.message || fallback;
}

/**
 * Everything the selected notice's editor, preview and step tracker do: the
 * bodies being edited and whether they are saved, Translate (one request per
 * language, four at a time), the approval steps, Listen and the purpose
 * retention fix. The requests and their order are the pre-redesign ones.
 *
 * @param {{ selected: Object|null, load: (refresh?: boolean) => Promise, putNotice: (notice: Object) => void,
 *   me: Object, permissions: string[] }} options
 */
export function useNoticeWorkflow({ selected, load, putNotice, me, permissions }) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // The step action running now ('publish', 'self_publish' …): its button spins.
  const [workingKind, setWorkingKind] = useState(null);
  const [bodyLang, setBodyLang] = useState('en');
  // The body in every language, and the languages the notice is offered in.
  const [bodies, setBodies] = useState({ en: '' });
  const [offered, setOffered] = useState({ en: true });
  const [dirty, setDirty] = useState(false);
  // The last Translate run: each language's state (TranslationProgress).
  // { noticeId, languages: { [code]: { state, message } }, nothingToDo }
  const [translationRun, setTranslationRun] = useState(null);
  // Save draft has its own flag, so it says "Saving…" only when it is saving.
  const [saving, setSaving] = useState(false);
  // The language shown in Preview notice, and its audio once asked for.
  const [previewLang, setPreviewLang] = useState('en');
  const [audio, setAudio] = useState({ key: '', url: '', loading: false, error: '' });
  // null = not being edited; shows the purpose's current value until typed in.
  const [retentionDraft, setRetentionDraft] = useState(null);

  // After an action (2026-12-09): the notice as the server answered shows at
  // once, and the lists reload behind it without holding the page. Still all
  // four lists, as before — the request contract (TC-NET-01) records them —
  // but nobody waits for them any more.
  function showAnswer(notice) {
    putNotice(notice);
    load(true);
  }

  // Load a database notice's bodies and languages into the editor when it is selected.
  const selectedNotice = selected?.notice || null;
  const selectedNoticeId = selectedNotice?.id;
  const selectedNoticeVersion = selectedNotice?.version;
  function resetEditor(notice) {
    const body = notice?.body_by_language;
    setBodies({ ...(body || {}), en: body?.en || '' });
    setOffered(offeredMap(notice));
    setBodyLang('en');
    setDirty(false);
  }
  useEffect(() => {
    resetEditor(selectedNotice);
    setRetentionDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNoticeId, selectedNoticeVersion]);

  // Discard: back to the notice as it was last loaded.
  function discardChanges() {
    resetEditor(selectedNotice);
  }

  function changeBody(language, text) {
    setBodies((current) => ({ ...current, [language]: text }));
    setDirty(true);
  }

  function changeOffered(next) {
    setOffered(next);
    if (!next[bodyLang]) setBodyLang('en');
    setDirty(true);
  }

  // Restore original changed the text on the server without a new version, so
  // the editor would keep showing (and could save back) the old edit: load
  // what came back into it, then refresh the lists.
  function showRestored(restored) {
    setBodies({ ...(restored.body_by_language || {}), en: restored.body_by_language?.en || '' });
    setOffered(offeredMap(restored));
    setDirty(false);
    showAnswer(restored);
  }

  // What Save sends: the body in every offered language, and the list itself.
  function editorPatch() {
    const codes = SCHEDULED_LANGUAGES.map((language) => language.code).filter((code) => offered[code]);
    const body = {};
    for (const code of codes) body[code] = code === 'en' ? bodies.en || '' : bodies[code] || null;
    return { body_by_language: body, translation_languages: codes };
  }

  async function saveBodies(notice) {
    setSaving(true);
    try {
      const saved = await noticesApi.patchNotice(notice.id, editorPatch());
      setDirty(false);
      showAnswer(saved);
      toast(`${notice.code} saved`);
    } catch (error) {
      toast.error(error?.response?.data?.error?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  // This notice's Translate run, and whether a language is still on its way.
  const noticeRun = translationRun && translationRun.noticeId === selectedNoticeId ? translationRun : null;
  const translating = !!noticeRun && Object.values(noticeRun.languages).some((entry) => entry.state === 'waiting' || entry.state === 'working');

  // §3.11 — machine-translates the English into every offered language that
  // is not done yet (or exactly retryLanguages). Since 2026-11-11 each
  // language is its own request, PARALLEL_LANGUAGES at a time, with progress.
  // Unsaved edits are saved first: the server translates what it holds.
  async function translate(notice, retryLanguages) {
    let current = notice;
    try {
      if (dirty) {
        current = await noticesApi.patchNotice(notice.id, editorPatch());
        setDirty(false);
      }
    } catch (error) {
      toast.error(error?.response?.data?.error?.message || 'Could not save the notice before translating');
      return;
    }
    const toDo = retryLanguages || (current.translation_languages || [])
      .filter((code) => code !== 'en' && !noticeLanguageDone(current, code));
    if (toDo.length === 0) {
      setTranslationRun({ noticeId: notice.id, languages: {}, nothingToDo: true });
      return;
    }
    setTranslationRun((run) => {
      // A retry keeps the languages that already finished in the panel.
      const kept = retryLanguages && run?.noticeId === notice.id ? run.languages : {};
      const languages = { ...kept };
      for (const code of toDo) languages[code] = { state: 'waiting' };
      return { noticeId: notice.id, languages, nothingToDo: false };
    });
    const setLanguageState = (code, entry) => setTranslationRun((run) => (
      run && run.noticeId === notice.id ? { ...run, languages: { ...run.languages, [code]: entry } } : run
    ));

    const queue = [...toDo];
    // The notice as the server holds it after the last language that came back.
    let latest = current;
    async function worker() {
      while (queue.length > 0) {
        const code = queue.shift();
        setLanguageState(code, { state: 'working' });
        try {
          // eslint-disable-next-line no-await-in-loop
          const result = await noticesApi.translateNotice(notice.id, [code]);
          const failure = (result.failures || []).find((item) => item.language === code);
          const text = result.body_by_language?.[code];
          if (failure || !(text || '').trim()) {
            setLanguageState(code, { state: 'failed', message: failure?.message || 'No translation came back' });
          } else {
            // Into the editor straight away, without touching other languages.
            setBodies((currentBodies) => ({ ...currentBodies, [code]: text }));
            latest = result;
            setLanguageState(code, { state: 'done' });
          }
        } catch (error) {
          setLanguageState(code, { state: 'failed', message: error?.response?.data?.error?.message || 'Could not translate' });
        }
      }
    }
    const workers = [];
    for (let index = 0; index < Math.min(PARALLEL_LANGUAGES, toDo.length); index += 1) workers.push(worker());
    await Promise.all(workers);
    // New text cancels an approval on the server; show the notice as it is now.
    showAnswer(latest);
  }

  function retryFailedTranslations(notice) {
    const failed = Object.entries(noticeRun?.languages || {})
      .filter(([, entry]) => entry.state === 'failed')
      .map(([code]) => code);
    if (failed.length > 0) translate(notice, failed);
  }

  // Bring the purpose record in line with what the notice now says.
  async function updatePurposeRetention(purposeId) {
    setBusy(true);
    try {
      await consentApi.patchPurpose(purposeId, { retention_text: retentionDraft.trim() });
      setRetentionDraft(null);
      await load(true);
      toast('Purpose retention updated');
    } catch (error) {
      toast.error(error?.response?.data?.error?.message || 'Could not update the purpose');
    } finally {
      setBusy(false);
    }
  }

  // §3.4 — an edited notice is sent for approval, not published straight
  // away. Unsaved edits are saved first, so the approver sees them. Closes the
  // editor on success.
  async function requestApproval(notice) {
    setBusy(true);
    try {
      if (dirty) await noticesApi.patchNotice(notice.id, editorPatch());
      const requested = await noticesApi.requestNoticeApproval(notice.id);
      setDirty(false);
      setEditorOpen(false);
      showAnswer(requested);
      toast(`${notice.code} sent for approval`);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not request approval'));
    } finally {
      setBusy(false);
    }
  }

  async function approve(notice) {
    setBusy(true);
    try {
      const approved = await noticesApi.approveNotice(notice.id);
      showAnswer(approved);
      toast(`${notice.code} approved — it can be published`);
    } catch (error) {
      toast.error(error?.response?.data?.error?.message || 'Could not approve');
    } finally {
      setBusy(false);
    }
  }

  // Publishing snapshots what the server holds — the approved text.
  async function publish(notice) {
    setBusy(true);
    try {
      const published = await noticesApi.publishNotice(notice.id);
      showAnswer(published);
      toast(`${published?.code || notice.code} published as v${published?.version ?? (notice.version || 0) + 1}`);
    } catch (error) {
      toast.error(errorMessage(error, 'Publish failed'));
    } finally {
      setBusy(false);
    }
  }

  // "Approve & publish": an Organization Admin or DPO approves their own
  // change and publishes it in one step (2026-11-12).
  async function approveAndPublish(notice) {
    setBusy(true);
    try {
      const published = await noticesApi.approveAndPublishNotice(notice.id);
      showAnswer(published);
      toast(`${published?.code || notice.code} approved and published as v${published?.version ?? (notice.version || 0) + 1}`);
    } catch (error) {
      toast.error(errorMessage(error, 'Approve & publish failed', (detail) => detail.label || detail));
    } finally {
      setBusy(false);
    }
  }

  // S.5(3) — the notice read aloud in the language being previewed. Made by
  // the server the first time (Sarvam text-to-speech), then kept.
  async function listen(notice, language) {
    const key = `${notice.id}:${language}:${notice.body_by_language?.[language] || ''}`;
    if (audio.key === key && audio.url) return;
    if (audio.url) URL.revokeObjectURL(audio.url);
    setAudio({ key, url: '', loading: true, error: '' });
    try {
      const blob = await noticesApi.noticeAudio(notice.id, language);
      setAudio({ key, url: URL.createObjectURL(blob), loading: false, error: '' });
    } catch {
      setAudio({ key, url: '', loading: false, error: 'Could not make the audio — try again in a moment.' });
    }
  }

  // The step tracker (2026-11-11): ① Write → ② Translate → ③ Approval →
  // ④ Publish, who acts next, and their one button (publishProgress.js).
  // Check N7 ("every language it offers is translated") is step ②.
  // Worked out again only when the notice, the person or the translating
  // state changes — not on every key typed in the editor (2026-12-08).
  const trackedNotice = selected?.source === 'db' ? selected.notice : null;
  const progress = useMemo(() => {
    if (!trackedNotice) return null;
    const offeredOthers = (trackedNotice.translation_languages || []).filter((code) => code !== 'en');
    return publishProgress({
      flow: 'notice',
      permissions,
      myUserId: me?.id,
      canSelfPublish: canSelfPublish(me),
      lintBlockers: selected.blockers.filter((rule) => rule.id !== 'N7'),
      languagesTotal: offeredOthers.length,
      languagesDone: offeredOthers.filter((code) => noticeLanguageDone(trackedNotice, code)).length,
      languagesStale: offeredOthers.filter((code) => noticeLanguageStale(trackedNotice, code)).length,
      translating,
      approval: trackedNotice.approval,
      nothingToPublish: trackedNotice.status === 'published' && trackedNotice.has_unpublished_changes === false,
      version: trackedNotice.version || 0,
      publishLabel: trackedNotice.status === 'published' ? `Publish update (v${(trackedNotice.version || 0) + 1})` : 'Publish'
    });
  }, [selected, trackedNotice, permissions, me, translating]);

  const stepActions = {
    request: requestApproval,
    approve,
    publish,
    self_publish: approveAndPublish,
    translate
  };
  // The step button shows a spinner while its action runs (2026-11-18).
  async function runStep(kind) {
    const action = stepActions[kind];
    if (!action) return;
    setWorkingKind(kind);
    try {
      await action(trackedNotice);
    } finally {
      setWorkingKind(null);
    }
  }

  function openPreview() {
    setPreviewLang('en');
    setPreviewOpen(true);
  }

  // "Edit body" in the preview: the preview closes and the editor opens.
  function openEditorFromPreview() {
    setPreviewOpen(false);
    setEditorOpen(true);
  }

  // The actions, with one identity for the life of the page, so the parts of
  // the page that only call them are not drawn again on every key.
  const actions = useStableHandlers({
    openPreview, openEditorFromPreview,
    changeBody, changeOffered, discardChanges, saveBodies, showRestored, requestApproval,
    translate, retryFailedTranslations,
    clearTranslationRun: () => setTranslationRun(null),
    listen, updatePurposeRetention, runStep
  });

  // The editor's own checks, run on a deferred copy of the text: while
  // someone types, React draws the letters first and checks when it can.
  const checkedBodies = useDeferredValue(bodies);
  const editorBlockers = useMemo(
    () => editorBlockersOf(selected, checkedBodies, offered),
    [selected, checkedBodies, offered]
  );

  // What the detail panel and the preview use: everything except the text
  // being edited. It stays the same object while someone types, so those two
  // (React.memo) are not drawn again with every key (2026-12-08).
  const view = useMemo(() => ({
    editorOpen, setEditorOpen, previewOpen, setPreviewOpen,
    openPreview: actions.openPreview, openEditorFromPreview: actions.openEditorFromPreview,
    saving, busy,
    noticeRun, translating,
    retryFailedTranslations: actions.retryFailedTranslations, clearTranslationRun: actions.clearTranslationRun,
    previewLang, setPreviewLang, audio, listen: actions.listen,
    retentionDraft, setRetentionDraft, updatePurposeRetention: actions.updatePurposeRetention,
    progress, workingKind, runStep: actions.runStep, trackedNotice
  }), [
    editorOpen, previewOpen, saving, busy, noticeRun, translating, previewLang, audio,
    retentionDraft, progress, workingKind, trackedNotice, actions
  ]);

  return {
    ...view,
    // editor
    bodies, offered, bodyLang, setBodyLang, dirty,
    changeBody: actions.changeBody, changeOffered: actions.changeOffered, discardChanges: actions.discardChanges,
    editorBlockers,
    saveBodies: actions.saveBodies, showRestored: actions.showRestored, requestApproval: actions.requestApproval,
    translate: actions.translate,
    // The slice above, for the detail panel and the preview.
    view
  };
}
