// What the designer sends to the server: Save draft, Translate (one request
// per language, four at a time), Request approval, Approve, Publish, Approve &
// publish, and Archive. Moved unchanged from the old ConsentManagerPage.jsx
// (docs/ARCHITECTURE.md §13), with the D-07 fixes; Archive is new on this page
// (D-08) and is the same request as /screens.
import { useState } from 'react';
import * as consentApi from '../../../api/consent.api.js';
import { toast } from '../../../components/primitives/sonner.jsx';
import { normalizeDesign } from '../../../lib/screenDesign.js';
import { actionFailed } from '@/lib/errorCopy.js';
import {
  WIDGET_LABEL, apiBody, createBody, isTranslatedOnServer, publishError, screenFromServer
} from './screenModel.js';

// How many languages are translated at the same time. Each is its own
// request; the server queues Sarvam calls (SARVAM_MAX_PARALLEL), so this only
// keeps the browser from opening 22 requests at once.
const PARALLEL_LANGUAGES = 4;

/**
 * @param {object} input
 * @param {object|null} input.screen        the working copy being edited
 * @param {Function} input.setScreens       the list's state setter
 * @param {string[]} input.brandAccents
 * @param {object} input.noticeByPurpose
 * @param {object[]} input.chosenLanguages  the languages the screen offers
 */
export function useScreenActions({ screen, setScreens, brandAccents, noticeByPurpose, chosenLanguages }) {
  // The last Translate run: each language's state, shown by
  // TranslationProgress. { screenKey, languages: { [code]: { state, message } }, nothingToDo }
  const [translationRun, setTranslationRun] = useState(null);
  // Save draft has its own flag, so its button says "Saving…" only when it
  // really is saving.
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  // The step action running now ('publish', 'self_publish' …): its button spins.
  const [workingKind, setWorkingKind] = useState(null);
  const [err, setErr] = useState('');

  // State that came back from the server (ids, status, approval, version).
  function updateScreen(patch) {
    setScreens((list) => list.map((d) => (d.rowKey === screen?.rowKey ? { ...d, ...patch } : d)));
  }

  // The server made the screen — and, for several widget types, one more per
  // type: those join the list beside it.
  function takeCreated(created) {
    updateScreen({
      server_id: created.id, id: created.display_id, status: created.status,
      approval: created.approval, dirty: false, edited: false,
      group_id: created.group_id || null, widgets: undefined,
      ...(created.widget_type ? { widget: WIDGET_LABEL[created.widget_type] } : {})
    });
    const others = (created.group_screens || [])
      .map((other) => screenFromServer(other, { brandAccents, noticeByPurpose }));
    if (others.length > 0) setScreens((list) => [...list, ...others]);
  }

  async function saveDraft() {
    if (!screen) return;
    setSaving(true); setErr('');
    try {
      let saved;
      if (screen.server_id) {
        saved = await consentApi.patchScreen(screen.server_id, apiBody(screen));
        // The row keeps its key; only the label becomes the server's display id.
        updateScreen({
          server_id: saved.id, id: saved.display_id, status: saved.status,
          approval: saved.approval, has_unpublished_changes: !!saved.has_unpublished_changes, dirty: false, edited: false,
          // Changed English makes a translation "stale" on the server, so the
          // step tracker must not keep calling it done (D-07, bug B-4).
          ...(saved.translations ? { translations: saved.translations } : {})
        });
      } else {
        saved = await consentApi.createScreen(createBody(screen));
        takeCreated(saved);
      }
      const madeTogether = saved.group_screens?.length || 0;
      toast(madeTogether > 0
        ? `${saved.display_id} saved, with ${madeTogether} more screen${madeTogether === 1 ? '' : 's'} — one per widget type`
        : `${saved.display_id} saved`);
    } catch (e) {
      setErr(e?.response?.data?.error?.message || 'Failed to save draft');
    } finally { setSaving(false); }
  }

  // Saves the screen when the server's copy is behind the page, and returns
  // the server's answer — or null when nothing needed saving.
  async function saveIfNeeded() {
    if (!screen.server_id) {
      const created = await consentApi.createScreen(createBody(screen));
      takeCreated(created);
      return created;
    }
    if (screen.dirty) {
      const saved = await consentApi.patchScreen(screen.server_id, apiBody(screen));
      updateScreen({
        status: saved.status, approval: saved.approval,
        has_unpublished_changes: !!saved.has_unpublished_changes, dirty: false, edited: false,
        // Changed English makes a translation "stale" on the server.
        ...(saved.translations ? { translations: saved.translations } : {})
      });
      return saved;
    }
    return null;
  }

  // The server must hold exactly what is on screen before approval is
  // requested or the screen is published.
  async function ensureSaved() {
    const saved = await saveIfNeeded();
    return saved ? saved.id : screen.server_id;
  }

  // One language's answer, into the editor. Answers arrive in any order, so
  // only that language is taken from each — never the whole screen, which
  // could put back an older copy of a language that finished earlier.
  function mergeTranslation(screenKey, code, result) {
    setScreens((list) => list.map((d) => {
      if (d.rowKey !== screenKey) return d;
      const design = normalizeDesign(d.design);
      const answeredDesign = normalizeDesign(result.design);
      return {
        ...d,
        translations: { ...(d.translations || {}), [code]: result.translations?.[code] },
        translated_blocks: { ...(d.translated_blocks || {}), [code]: result.purpose_blocks[code] },
        translated_names: [
          ...(d.translated_names || []).filter((entry) => !(entry && code in entry)),
          ...(result.name || []).filter((entry) => entry && code in entry)
        ],
        design: { ...design, strings: { ...design.strings, [code]: answeredDesign.strings[code] } }
      };
    }));
  }

  // §3.11 — the server machine-translates each language and marks it ready.
  // Each language is its own request, PARALLEL_LANGUAGES at a time, so each
  // appears as soon as it is ready and one that fails does not stop the
  // others. The screen is saved first: the server translates what it holds.
  //
  // retryLanguages: translate exactly these again (the "Retry failed" button);
  // otherwise every ticked language that is not done yet.
  async function runTranslation(retryLanguages) {
    if (!screen) return;
    const screenKey = screen.rowKey;
    setErr('');

    let id;
    let toDo;
    try {
      const saved = await saveIfNeeded();
      id = saved ? saved.id : screen.server_id;
      const serverCopy = saved || { translations: screen.translations, purpose_blocks: screen.translated_blocks };
      toDo = retryLanguages || chosenLanguages
        .map((language) => language.code)
        .filter((code) => code !== 'en' && !isTranslatedOnServer(serverCopy, code));
    } catch (e) {
      setErr(e?.response?.data?.error?.message || 'Could not save the screen before translating');
      return;
    }

    if (toDo.length === 0) {
      setTranslationRun({ screenKey, languages: {}, nothingToDo: true });
      return;
    }
    setTranslationRun((current) => {
      // A retry keeps the languages that already finished in the panel.
      const kept = retryLanguages && current?.screenKey === screenKey ? current.languages : {};
      const languages = { ...kept };
      for (const code of toDo) languages[code] = { state: 'waiting' };
      return { screenKey, languages, nothingToDo: false };
    });
    const setLanguageState = (code, entry) => setTranslationRun((current) => (
      current && current.screenKey === screenKey
        ? { ...current, languages: { ...current.languages, [code]: entry } }
        : current
    ));

    // A few workers take languages off the list until it is empty.
    const queue = [...toDo];
    async function worker() {
      while (queue.length > 0) {
        const code = queue.shift();
        setLanguageState(code, { state: 'working' });
        try {
          // eslint-disable-next-line no-await-in-loop
          const result = await consentApi.translateScreen(id, [code]);
          const failure = (result.failures || []).find((f) => f.language === code);
          if (failure || !Array.isArray(result.purpose_blocks?.[code])) {
            setLanguageState(code, { state: 'failed', message: failure?.message || 'No translation came back' });
          } else {
            mergeTranslation(screenKey, code, result);
            setLanguageState(code, { state: 'done' });
          }
        } catch (e) {
          setLanguageState(code, { state: 'failed', message: e?.response?.data?.error?.message || 'Could not translate' });
        }
      }
    }
    const workers = [];
    for (let i = 0; i < Math.min(PARALLEL_LANGUAGES, toDo.length); i += 1) workers.push(worker());
    await Promise.all(workers);
  }

  function retryFailedTranslations(run) {
    const failed = [];
    for (const [code, entry] of Object.entries(run?.languages || {})) {
      if (entry.state === 'failed') failed.push(code);
    }
    if (failed.length > 0) runTranslation(failed);
  }

  async function requestApproval() {
    setBusy(true); setErr('');
    try {
      const id = await ensureSaved();
      const updated = await consentApi.requestApproval(id);
      updateScreen({ status: updated.status, approval: updated.approval, approvalClearedByEdit: false });
      toast('Approval requested');
    } catch (e) {
      const error = e?.response?.data?.error;
      setErr(error?.details?.length
        ? `${error.message}: ${error.details.map((d) => (d.id ? `${d.id} ${d.label}` : d)).join(', ')}`
        : error?.message || 'Could not request approval');
    } finally { setBusy(false); }
  }

  async function approve() {
    setBusy(true); setErr('');
    try {
      const updated = await consentApi.approveScreen(screen.server_id);
      updateScreen({ status: updated.status, approval: updated.approval });
      toast('Screen approved — Publish unlocked');
    } catch (e) {
      setErr(e?.response?.data?.error?.message || 'Could not approve');
    } finally { setBusy(false); }
  }

  // The rest of the group went live with this screen (2026-11-17): their rows
  // take the server's copy.
  function takeGroupPublished(published) {
    const fresh = published.group_published || [];
    if (fresh.length === 0) return;
    setScreens((list) => list.map((row) => {
      const match = fresh.find((other) => String(other.id) === String(row.server_id));
      if (!match) return row;
      return { ...screenFromServer(match, { brandAccents, noticeByPurpose }), rowKey: row.rowKey };
    }));
  }

  function takePublished(published) {
    updateScreen({
      status: published.status,
      approval: published.approval,
      version: published.version,
      approvalClearedByEdit: false,
      has_unpublished_changes: false,
      publish_label: `Publish update (v${(published.version || 0) + 1})`
    });
    takeGroupPublished(published);
  }

  async function publish() {
    if (!screen) return;
    setBusy(true); setErr('');
    try {
      const id = await ensureSaved();
      const published = await consentApi.publishScreen(id);
      takePublished(published);
      toast(`Published v${published.version}`);
    } catch (e) {
      setErr(publishError(e, actionFailed('publish this screen')));
    } finally { setBusy(false); }
  }

  // "Approve & publish": an Organization Admin or DPO approves their own
  // change and publishes it in one step (2026-11-12).
  async function approveAndPublish() {
    if (!screen) return;
    setBusy(true); setErr('');
    try {
      const id = await ensureSaved();
      const published = await consentApi.approveAndPublishScreen(id);
      takePublished(published);
      toast(`Approved and published v${published.version}`);
    } catch (e) {
      setErr(publishError(e, actionFailed('approve and publish this screen')));
    } finally { setBusy(false); }
  }

  const runAction = {
    request: requestApproval,
    approve,
    publish,
    self_publish: approveAndPublish,
    translate: () => runTranslation()
  };

  // The step button shows a spinner while its action runs (2026-11-18).
  async function runStep(kind) {
    setWorkingKind(kind);
    try {
      await runAction[kind]();
    } finally {
      setWorkingKind(null);
    }
  }

  /**
   * Archives every saved screen a row stands for (one request each, the same
   * POST /consent-screens/:id/archive as /screens), or drops a screen that was
   * never saved. Returns true when it worked.
   */
  async function archiveRow(members) {
    const saved = members.filter((member) => member.server_id);
    const keys = new Set(members.map((member) => member.rowKey));
    try {
      for (const member of saved) {
        // One after the other, so a refusal stops before the next one.
        // eslint-disable-next-line no-await-in-loop
        await consentApi.archiveScreen(member.server_id);
      }
    } catch (e) {
      toast.error(e?.response?.data?.error?.message || actionFailed('archive this screen'));
      return false;
    }
    setScreens((list) => list.filter((row) => !keys.has(row.rowKey)));
    toast(saved.length > 0 ? 'Archived' : 'Discarded');
    return true;
  }

  return {
    translationRun, setTranslationRun, saving, busy, workingKind, err, setErr,
    saveDraft, runTranslation, retryFailedTranslations, runStep, archiveRow
  };
}
