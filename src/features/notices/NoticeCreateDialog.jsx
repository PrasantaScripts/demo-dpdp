import React, { useEffect, useId, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, TriangleAlert, X } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/primitives/dialog.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import * as noticesApi from '../../api/notices.api.js';
import * as consentApi from '../../api/consent.api.js';
import * as appsApi from '../../api/applications.api.js';
import * as settingsApi from '../../api/settings.api.js';
import * as aiApi from '../../api/ai.api.js';
import { SCHEDULED_LANGUAGES } from '../../fixtures/languages.js';
import { PiiPicker } from '../consent/PiiPicker.jsx';
import { OptionSelect } from './OptionSelect.jsx';
import { LanguagePicker } from '../consent/LanguagePicker.jsx';
import { LanguageTabs } from '../consent/LanguageTabs.jsx';
import { sameKey, resolvePurpose } from '../../lib/purposeKey.js';
import { hasPermission } from '../../lib/permissions.js';
import { canSelfPublish } from '../../lib/selfPublish.js';
import { useConfirmDialog } from './ConfirmDialog.jsx';
import { keepOpenWhileDropdownOpen } from './inlineDropdown.js';
import { langAttributeOf } from './noticeRows.js';

const NEW_PURPOSE = '__new__';
const FORM_ID = 'notice-create-form';
const TEXTAREA_CLASS = 'w-full resize-y border border-input bg-card px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring read-only:bg-muted';

// `purposeKey`/`applicationId` pre-select the row the caller came from, so
// "Create notice for this purpose" lands on a form that is already filled in.
// `seedPurpose` is the purpose as the analysis graph defines it (key, title,
// pii, retention_text) — passed when the dialog is opened from a gap, so the
// Purpose created behind the notice carries the graph's data items. The body
// is never prefilled: Generate with AI writes it, or the user does (2026-11-16).
// `knownApps`, `knownGrievance` and `knownAiAvailable` are what the page
// already holds (null when it does not know yet): the dialog shows them the
// moment it opens, instead of an empty Application box and a greyed-out
// Generate with AI, while its own requests bring the fresh answers (N7).
export function NoticeCreateDialog({
  open, onClose, onCreated,
  purposeKey = null, applicationId = null, seedPurpose = null,
  knownApps = null, knownGrievance = null, knownAiAvailable = null
}) {
  const [apps, setApps] = useState([]);
  const [purposes, setPurposes] = useState([]);
  const [existingNotices, setExistingNotices] = useState([]);
  const [form, setForm] = useState({
    application_id: '', purpose_key: '', title: '', body_en: '',
    // English is written here; Translate fills the other ticked languages in.
    translation_languages: ['en']
  });
  // The notice once it has been saved (Translate saves it as a draft first).
  // From then on the dialog edits that notice instead of creating another.
  const [draft, setDraft] = useState(null);
  // The other languages' text, filled in by Translate and editable here.
  const [bodies, setBodies] = useState({});
  const [bodyLang, setBodyLang] = useState('en');
  const [translating, setTranslating] = useState(false);
  // The DPO / Grievance Officer from Settings → Organization, named in the draft.
  const [grievance, setGrievance] = useState(null);
  // Inline purpose creation, for when the application has none yet.
  const [newPurpose, setNewPurpose] = useState({ key: '', title: '', pii_types: [], retention_text: '' });
  // Title and body follow the selected purpose until the user types in them;
  // after that their text is theirs and is never overwritten.
  const [titleTouched, setTitleTouched] = useState(false);
  const [bodyTouched, setBodyTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  // Generate with AI (2026-11-16). `aiAvailable` is null while asking the
  // server whether it has an AI key. `aiResult` describes the AI text in the
  // body — which purpose it was written for, its cost, the checks it misses.
  const [aiAvailable, setAiAvailable] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const { confirm, confirmDialog } = useConfirmDialog();
  // Whoever may ask for approval (request_approval: by default an App Admin
  // or Support Agent; access control of 2026-11-12).
  const canRequest = useSelector((state) => hasPermission(state.auth?.user, 'request_approval'));
  // An Organization Admin or DPO approves and publishes it themselves later.
  const selfPublisher = useSelector((state) => canSelfPublish(state.auth?.user));
  const navigate = useNavigate();
  const contentRef = useRef(null);
  const fieldId = useId();
  // Read when the dialog opens. Kept in a ref so the page learning something
  // new while the dialog is open does not send the requests again.
  const knownRef = useRef(null);
  knownRef.current = { apps: knownApps, grievance: knownGrievance, aiAvailable: knownAiAvailable };

  useEffect(() => {
    if (!open) return;
    // What the page already knows, shown at once (N7, 2026-12-10). The three
    // requests below still go out on every open (behaviour inventory
    // INV-NOT-54), and their answers replace these.
    const known = knownRef.current;
    if (known.apps && known.apps.length > 0) {
      setApps(known.apps);
      const knownFallback = applicationId || known.apps[0].id;
      setForm((current) => ({ ...current, application_id: current.application_id || knownFallback }));
    }
    if (known.grievance) setGrievance(known.grievance);
    if (known.aiAvailable !== null) setAiAvailable(known.aiAvailable);

    // {} once loaded with nothing saved; null only while it is loading.
    settingsApi.getOrganization().then((organization) => setGrievance(organization?.grievance_contact || {})).catch(() => {});
    aiApi.getAiStatus().then((status) => setAiAvailable(!!status?.available)).catch(() => setAiAvailable(false));
    appsApi.listApplications().then((response) => {
      setApps(response.data || []);
      const fallback = applicationId || response.data?.[0]?.id || '';
      setForm((current) => ({ ...current, application_id: current.application_id || fallback }));
    }).catch(() => {});
  }, [open, applicationId]);

  // Re-seed the form each time the dialog opens for a particular purpose.
  useEffect(() => {
    if (!open) return;
    setErr('');
    setNewPurpose({ key: '', title: '', pii_types: [], retention_text: '' });
    setTitleTouched(false);
    setBodyTouched(false);
    setDraft(null);
    setBodies({});
    setBodyLang('en');
    setAiResult(null);
    setGenerating(false);
    setForm((current) => ({
      ...current,
      application_id: applicationId || current.application_id,
      purpose_key: purposeKey || '',
      title: '',
      body_en: ''
    }));
  }, [open, purposeKey, applicationId]);

  useEffect(() => {
    if (!form.application_id) return;
    consentApi.listPurposes({ application_id: form.application_id })
      .then(setPurposes)
      .catch(() => setPurposes([]));
    // Needed to tell "already has a notice" apart from "can create a notice".
    noticesApi.listNotices({ application_id: form.application_id })
      .then((response) => setExistingNotices(response.data || []))
      .catch(() => setExistingNotices([]));
  }, [form.application_id]);

  const creatingPurpose = form.purpose_key === NEW_PURPOSE;
  // The application's own Purpose records — the real activities imported from
  // the analysis graph (2026-11-13; the static catalogue is gone) — plus the
  // graph purpose this dialog was opened from, when it has no record yet.
  const seedIsReal = seedPurpose && purposes.some((purpose) => sameKey(purpose.key, seedPurpose.key));
  const seedOption = seedPurpose && !seedIsReal
    ? { key: seedPurpose.key, title: `${seedPurpose.title} (from the graph)`, real: false, static: seedPurpose }
    : null;
  const realOptions = purposes.map((purpose) => ({ key: purpose.key, title: purpose.title || purpose.key, real: true }));
  const catalogue = [...(seedOption ? [seedOption] : []), ...realOptions];

  // A purpose can have only one notice. Compared through sameKey because older
  // notices were saved under CamelCase keys ("CustomerAccountRegistration") —
  // an exact match would offer a second notice for the same purpose.
  const noticeFor = (key) => existingNotices.find((notice) => sameKey(notice.purpose_key, key));
  const canCreate = catalogue.filter((option) => !noticeFor(option.key));
  const alreadyHasNotice = catalogue.filter((option) => noticeFor(option.key));

  // Everything the draft needs about whichever purpose is selected right now:
  // the graph's definition when opened from a gap, else the real Purpose
  // record, else what is typed into "New purpose".
  function describeSelection() {
    if (creatingPurpose) {
      const label = newPurpose.title || newPurpose.key;
      if (!label) return null;
      return {
        key: newPurpose.key, title: label, pii: newPurpose.pii_types,
        retention: newPurpose.retention_text, purposeText: label, fromSeed: false
      };
    }
    if (!form.purpose_key) return null;
    if (seedPurpose && !seedIsReal && sameKey(seedPurpose.key, form.purpose_key)) {
      return {
        key: seedPurpose.key, title: seedPurpose.title, pii: seedPurpose.pii,
        retention: seedPurpose.retention_text,
        purposeText: seedPurpose.activity || seedPurpose.title, fromSeed: true
      };
    }
    const found = resolvePurpose(form.purpose_key, purposes);
    if (!found) return null;
    return {
      key: found.key, title: found.title, pii: found.pii, retention: found.retention,
      purposeText: found.activity ? `${found.title} (${found.activity})` : found.title,
      fromSeed: false
    };
  }

  const selection = describeSelection();
  // A string, so the effect below re-runs when the selection's content changes
  // rather than on every render (the object is rebuilt each time).
  const selectionSignature = selection ? JSON.stringify(selection) : '';

  // Picking a purpose names the notice after it. The body is not filled from
  // a template (2026-11-16): Generate with AI writes it, or the user types it.
  // AI text belongs to the purpose it was written for: picking another purpose
  // clears it (text the user typed is kept).
  useEffect(() => {
    if (!open || !selection) return;
    const aiTextStands = !!aiResult && aiResult.signature === selectionSignature;
    if (aiResult && !aiTextStands) setAiResult(null);
    setForm((current) => ({
      ...current,
      title: titleTouched ? current.title : `${selection.title} notice`,
      body_en: bodyTouched || aiTextStands ? current.body_en : ''
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectionSignature, titleTouched, bodyTouched, aiResult]);

  // Generate with AI: the server asks the AI model to write the English body
  // for the selected purpose and checks it. Nothing is saved — the text lands
  // in the box like a typed one, and Save draft / Request approval work as usual.
  async function generateWithAi() {
    if (!selection) return;
    // Text the user typed is theirs: replace it only when they say so.
    if (bodyTouched && form.body_en.trim()) {
      const sure = await confirm({
        title: 'Replace your text?',
        description: 'The AI writes a new notice for this purpose, and it replaces the text you typed in the body.',
        confirmLabel: 'Replace with AI text',
        tone: 'danger'
      });
      if (!sure) return;
    }
    setGenerating(true); setErr('');
    try {
      const request = { application_id: form.application_id, purpose_key: selection.key };
      // A purpose with no saved record yet (a new one, or one from the graph)
      // is described, since the server cannot look it up.
      const saved = !creatingPurpose && !(selection.fromSeed && !seedIsReal);
      if (!saved) {
        request.purpose = { title: selection.title, pii_types: selection.pii || [], retention_text: selection.retention || '' };
        if (selection.fromSeed && (seedPurpose?.activity || '').trim()) request.purpose.activity = seedPurpose.activity;
      }
      const result = await aiApi.generateNoticeBody(request);
      setForm((current) => ({ ...current, body_en: result.body }));
      // Not the user's own text: picking another purpose may replace it.
      setBodyTouched(false);
      setAiResult({
        signature: selectionSignature, model: result.model, cost: result.cost || { inr: 0, usd: 0 },
        failing: result.failing_checks || []
      });
    } catch (error) {
      setErr(error?.response?.data?.error?.message || error.message || 'The AI could not write the notice');
    } finally {
      setGenerating(false);
    }
  }

  // The picker works with { code: true }; the form keeps a list.
  const languageMap = Object.fromEntries(form.translation_languages.map((code) => [code, true]));
  function pickLanguages(map) {
    const codes = SCHEDULED_LANGUAGES.map((language) => language.code).filter((code) => code === 'en' || map[code]);
    setForm((current) => ({ ...current, translation_languages: codes }));
    if (!map[bodyLang]) setBodyLang('en');
  }

  function togglePii(label) {
    setNewPurpose((current) => ({
      ...current,
      pii_types: current.pii_types.includes(label)
        ? current.pii_types.filter((item) => item !== label)
        : [...current.pii_types, label]
    }));
  }

  // The first save creates the purpose (when needed) and the notice, as a
  // draft; every later save updates that same notice.
  async function saveNotice() {
    if (draft) {
      const body_by_language = { en: form.body_en };
      for (const code of form.translation_languages) {
        if (code !== 'en') body_by_language[code] = bodies[code] || null;
      }
      const saved = await noticesApi.patchNotice(draft.id, {
        title: form.title, body_by_language, translation_languages: form.translation_languages
      });
      setDraft(saved);
      return saved;
    }
    return createNotice();
  }

  // §3.11 — saves the notice, then machine-translates the English into every
  // ticked language; the results appear as tabs above the text.
  async function translate() {
    if (!document.getElementById(FORM_ID).reportValidity()) return;
    setBusy(true); setTranslating(true); setErr('');
    try {
      const saved = await saveNotice();
      const updated = await noticesApi.translateNotice(saved.id);
      setDraft(updated);
      const others = { ...(updated.body_by_language || {}) };
      delete others.en;
      setBodies(others);
      const failed = updated.failures || [];
      if (failed.length) setErr(`Not translated: ${failed.map((failure) => `${failure.language} (${failure.message})`).join(', ')}`);
      else toast(`Translated into ${(updated.translated || []).length} language${(updated.translated || []).length === 1 ? '' : 's'}`);
    } catch (error) {
      setErr(error?.response?.data?.error?.message || error.message || 'Could not translate');
    } finally {
      setBusy(false); setTranslating(false);
    }
  }

  async function saveDraft() {
    if (!document.getElementById(FORM_ID).reportValidity()) return;
    setBusy(true); setErr('');
    try {
      const saved = await saveNotice();
      toast(`${saved.code} saved as a draft`);
      onCreated?.(saved);
      onClose();
    } catch (error) {
      setErr(error?.response?.data?.error?.message || error.message || 'Failed to save');
    } finally {
      setBusy(false);
    }
  }

  // §3.4 — a notice is not created straight into use: it is saved and sent
  // for approval. An OrgAdmin or DPO approves it, then anyone may publish.
  async function onSubmit(event) {
    event.preventDefault();
    // An approver's form only saves (option A); an App Admin sends it on.
    if (!canRequest) { await saveDraft(); return; }
    setBusy(true); setErr('');
    try {
      const saved = await saveNotice();
      const asked = await noticesApi.requestNoticeApproval(saved.id);
      toast(`${asked.code || saved.code} sent for approval`);
      onCreated?.(asked);
      onClose();
    } catch (error) {
      setErr(error?.response?.data?.error?.message || error.message || 'Failed to request approval');
    } finally {
      setBusy(false);
    }
  }

  async function createNotice() {
    let purpose_key = form.purpose_key;

    // Create the purpose first when the user chose "New purpose…".
    if (creatingPurpose) {
      if (!/^[a-z0-9_]{2,40}$/.test(newPurpose.key)) {
        throw new Error('Purpose key must be 2–40 characters of a–z, 0–9 or _');
      }
      await consentApi.createPurpose({
        application_id: form.application_id,
        key: newPurpose.key,
        title: newPurpose.title || newPurpose.key,
        pii_types: newPurpose.pii_types,
        retention_text: newPurpose.retention_text || ''
      });
      purpose_key = newPurpose.key;
    } else {
      // A graph purpose has no Purpose record yet — create it first, so the
      // notice binds to something a consent screen can also carry.
      const chosen = catalogue.find((option) => option.key === form.purpose_key);
      if (chosen && !chosen.real) {
        await consentApi.createPurpose({
          application_id: form.application_id,
          key: chosen.static.key,
          title: chosen.static.title,
          pii_types: chosen.static.pii,
          retention_text: chosen.static.retention_text || ''
        });
      }
    }

    const created = await noticesApi.createNotice({
      application_id: form.application_id,
      purpose_key,
      title: form.title,
      // English is written here; Translate fills the ticked languages in.
      body_by_language: { en: form.body_en },
      translation_languages: form.translation_languages
    });
    setDraft(created);
    return created;
  }

  const pending = form.translation_languages.filter((code) => code !== 'en');

  // No DPO / Grievance Officer email or phone in Settings → Organization: no
  // notice can be created (the server refuses it too; 2026-11-13). Same test
  // as design check C15.
  const missingContact = grievance !== null
    && ![grievance.email, grievance.phone].some((value) => (value || '').trim() !== '');
  const NEEDS_CONTACT = 'Add the DPO / Grievance Officer in Settings → Organization first';
  function openOrganizationSettings() {
    onClose();
    navigate('/settings/organization');
  }

  // Why Generate with AI cannot be used right now, if it cannot.
  let aiBlockedReason = '';
  if (!selection) aiBlockedReason = 'Pick a purpose first';
  else if (missingContact) aiBlockedReason = NEEDS_CONTACT;
  else if (aiAvailable === false) aiBlockedReason = 'The AI writer is not set up — add the Amazon Bedrock settings to the server’s .env';
  // Point at Generate with AI while it can be used and the body is still empty.
  const suggestAi = aiAvailable === true && !aiBlockedReason && !generating && !busy && !form.body_en.trim();
  const saveDisabled = busy || generating || missingContact;

  let bodyHelper = 'Then save it: an App Admin or Support Agent sends it for approval, and an Organization Admin or DPO approves it.';
  if (pending.length === 0) bodyHelper = 'English only — tick more languages in the dropdown; S.5(3) expects the ones your principals read.';
  else if (canRequest) bodyHelper = 'Then Request approval: an Organization Admin or DPO approves it, and it can be published.';
  else if (selfPublisher) bodyHelper = 'Then save it, and use Approve & publish on the notice.';

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent
        ref={contentRef}
        data-notice-dialog="create"
        onEscapeKeyDown={keepOpenWhileDropdownOpen(contentRef)}
        // One size whatever is inside: the form scrolls, the title and the buttons stay put.
        className="flex h-[min(760px,92dvh)] w-[min(780px,94vw)] max-w-none flex-col gap-0 overflow-hidden p-0"
      >
        <div className="shrink-0 border-b border-border px-6 py-4 pr-14">
          <DialogTitle>New notice</DialogTitle>
          <DialogDescription className="mt-1">
            One notice per purpose, in English first; translate it into the languages your principals read.
          </DialogDescription>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {missingContact && (
            <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 border border-warning/40 bg-warning-soft px-3 py-2.5">
              <TriangleAlert className="size-4 shrink-0 text-warning" aria-hidden="true" />
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-medium text-foreground">Add the DPO / Grievance Officer first</div>
                <div className="text-muted-foreground">
                  A notice must say how people can reach your DPO / Grievance Officer. Add their email or phone in
                  Settings → Organization, then come back to create the notice.
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" className="bg-card" onClick={openOrganizationSettings}>Open Settings → Organization</Button>
            </div>
          )}

          <form id={FORM_ID} onSubmit={onSubmit} className="grid grid-cols-2 gap-x-4 gap-y-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-foreground">Application</span>
              <OptionSelect value={form.application_id} disabled={!!draft} ariaLabel="Application" testId="application-select"
                onChange={(value) => setForm({ ...form, application_id: value })}
                options={apps.map((app) => ({ value: app.id, label: app.name }))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-foreground">Purpose *</span>
              {/* Fixed once Translate has saved the notice: it belongs to this purpose now.
                  A purpose that already has a notice is shown greyed out, with its code. */}
              <OptionSelect value={form.purpose_key} disabled={!!draft} required ariaLabel="Purpose" testId="purpose-select"
                placeholder="Select purpose…"
                onChange={(value) => setForm({ ...form, purpose_key: value })}
                options={[
                  ...canCreate.map((option) => ({ value: option.key, label: option.title, group: 'Can create a notice' })),
                  { value: NEW_PURPOSE, label: '+ New purpose…', group: 'Can create a notice' },
                  ...alreadyHasNotice.map((option) => ({
                    value: option.key, label: option.title, hint: noticeFor(option.key).code, disabled: true, group: 'Already has a notice'
                  }))
                ]} />
            </div>

            {/* The picked purpose's personal data, so the notice's subject is in
                view while it is written (2026-11-16). A new purpose has its own
                data-item picker below instead. */}
            {selection && !creatingPurpose && (
              <div data-testid="purpose-summary" className="col-span-2 flex flex-col gap-2 border border-border bg-muted px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-foreground">Personal data this notice covers</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {selection.pii.length} data item{selection.pii.length === 1 ? '' : 's'}
                    {selection.retention ? ` · kept ${selection.retention}` : ''}
                  </span>
                </div>
                {selection.pii.length > 0 ? (
                  <TagList items={selection.pii} max={40} className="[&>li]:bg-card" />
                ) : (
                  <p className="text-sm text-muted-foreground">This purpose lists no data items yet.</p>
                )}
              </div>
            )}

            {creatingPurpose && (
              <fieldset className="col-span-2 flex flex-col gap-3 border border-border p-3">
                <legend className="px-1 text-sm font-medium text-foreground">New purpose</legend>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${fieldId}-key`}>Key * <span className="font-normal text-muted-foreground">(a–z, 0–9, _)</span></Label>
                    <Input id={`${fieldId}-key`} value={newPurpose.key} required
                      placeholder="marketing_emails"
                      onChange={(event) => setNewPurpose({ ...newPurpose, key: event.target.value })} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${fieldId}-title`}>Title</Label>
                    <Input id={`${fieldId}-title`} value={newPurpose.title} placeholder="Marketing emails"
                      onChange={(event) => setNewPurpose({ ...newPurpose, title: event.target.value })} />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-foreground">Data items</span>
                  {/* Selected items, plus the same searchable picker the screen
                      builder uses — a flat list would be 136 chips. */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {newPurpose.pii_types.length === 0 && (
                      <span className="text-sm text-muted-foreground">None yet.</span>
                    )}
                    {newPurpose.pii_types.map((label) => (
                      <button type="button" key={label} onClick={() => togglePii(label)} title="Remove"
                        className="inline-flex h-6 items-center gap-1 border border-primary/40 bg-primary/10 px-1.5 text-xs text-foreground state-layer">
                        {label}
                        <X className="size-3" aria-label="Remove" />
                      </button>
                    ))}
                    <PiiPicker taken={newPurpose.pii_types} onPick={togglePii} />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`${fieldId}-retention`}>Retention</Label>
                  <Input id={`${fieldId}-retention`} value={newPurpose.retention_text} placeholder="Until you close your account"
                    onChange={(event) => setNewPurpose({ ...newPurpose, retention_text: event.target.value })} />
                </div>
              </fieldset>
            )}

            {/* The languages the notice is offered in and Translate, left of the
                title (§3.11). Translate saves the notice as a draft first. */}
            <div className="col-span-2 flex flex-col gap-1.5">
              <span className="text-sm font-medium text-foreground">Languages &amp; title *</span>
              <div className="flex flex-wrap items-center gap-2">
                <LanguagePicker selected={languageMap} disabled={busy} onChange={pickLanguages} />
                <Button type="button" variant="outline" size="sm"
                  disabled={busy || pending.length === 0 || missingContact}
                  title={missingContact ? NEEDS_CONTACT : pending.length === 0 ? 'Tick a language first' : 'Translate the English into the ticked languages'}
                  onClick={translate}>
                  {translating ? 'Translating…' : 'Translate'}
                </Button>
                <div data-title-field="" className="min-w-[200px] flex-1">
                  <Input value={form.title} required aria-label="Title" className="h-8"
                    onChange={(event) => { setTitleTouched(true); setForm({ ...form, title: event.target.value }); }} />
                </div>
              </div>
            </div>

            <div className="col-span-2 flex flex-col gap-1.5">
              {/* Which language's text is shown: one small dropdown instead of a
                  row of chips, so 22 languages take no more room than one. English
                  is the one that is written; the others come from Translate and
                  can be corrected here. Only once another language is ticked. */}
              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor={`${fieldId}-body`}>Body *</Label>
                {pending.length > 0 && (
                  <LanguageTabs max={0} small label="Body language" value={bodyLang} onChange={setBodyLang}
                    items={SCHEDULED_LANGUAGES.filter((language) => language.code === 'en' || languageMap[language.code]).map((language) => ({
                      code: language.code,
                      note: language.code !== 'en' && !(bodies[language.code] || '').trim() ? 'empty' : ''
                    }))} />
                )}
                {bodyLang === 'en' && (
                  <div className="ml-auto flex items-center gap-2">
                    {/* While there is nothing to read yet, an arrow points at the
                        AI: the usual way to fill the body. */}
                    {suggestAi && (
                      <span data-testid="ai-hint" className="inline-flex items-center text-primary">
                        <span className="sr-only">Start here</span>
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </span>
                    )}
                    <Button type="button" size="sm"
                      variant={suggestAi ? 'default' : 'outline'}
                      data-variant={suggestAi ? 'default' : 'outline'}
                      disabled={busy || generating || aiAvailable === null || !!aiBlockedReason}
                      title={aiBlockedReason || 'Write this notice with AI. Nothing is saved until you save it.'}
                      onClick={generateWithAi}>
                      <Sparkles aria-hidden="true" />
                      {generating ? 'Generating…' : 'Generate with AI'}
                    </Button>
                  </div>
                )}
              </div>
              {bodyLang === 'en' ? (
                <textarea id={`${fieldId}-body`} rows={15} required value={form.body_en} className={TEXTAREA_CLASS} readOnly={generating}
                  placeholder="Pick a purpose, then press “Generate with AI” to write the notice — or write it yourself."
                  onChange={(event) => { setBodyTouched(true); setForm({ ...form, body_en: event.target.value }); }} />
              ) : (
                <textarea id={`${fieldId}-body`} rows={15} value={bodies[bodyLang] || ''} className={TEXTAREA_CLASS}
                  lang={langAttributeOf(bodyLang)}
                  placeholder="Empty — press Translate to fill it in from English, or write it here by hand."
                  onChange={(event) => setBodies({ ...bodies, [bodyLang]: event.target.value })} />
              )}
              {aiResult && bodyLang === 'en' && (
                <div data-testid="ai-note" className="flex flex-col gap-0.5 border border-border bg-muted px-3 py-2 text-xs text-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    Written by AI. Read it before you send it for approval.
                  </span>
                  {aiResult.failing.length > 0 && (
                    <span className="font-medium text-warning">
                      Still to fix: {aiResult.failing.map((check) => `${check.id} ${check.label}`).join('; ')}
                    </span>
                  )}
                </div>
              )}
              <p className="text-xs text-muted-foreground">{bodyHelper}</p>
            </div>

            {err && <p role="alert" className="col-span-2 text-sm text-critical">{err}</p>}
          </form>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-6 py-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          {canRequest ? (
            <>
              <Button type="button" variant="outline" disabled={saveDisabled}
                title={missingContact ? NEEDS_CONTACT : undefined} onClick={saveDraft}>Save draft</Button>
              <Button type="submit" form={FORM_ID} disabled={saveDisabled}
                title={missingContact ? NEEDS_CONTACT : undefined}>
                Request approval
              </Button>
            </>
          ) : (
            // An approver never asks (option A): they save it, an App Admin
            // sends it for approval, and they approve it.
            <Button type="submit" form={FORM_ID} disabled={saveDisabled}
              title={missingContact ? NEEDS_CONTACT : undefined}>
              Save draft
            </Button>
          )}
        </div>
        {confirmDialog}
      </DialogContent>
    </Dialog>
  );
}
