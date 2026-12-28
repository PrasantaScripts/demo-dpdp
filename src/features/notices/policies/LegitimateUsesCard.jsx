import React, { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Checkbox } from '@/components/primitives/checkbox.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/primitives/select.jsx';
import { ToneBadge } from '@/components/display/ToneBadge.jsx';
import { serverErrorText, serverMessage } from '@/lib/errorCopy.js';
import { normalizePurposeKey } from '@/lib/purposeKey.js';
import { LEGITIMATE_USE_CLAUSES, POLICY_DESCRIPTIONS, POLICY_TITLES, policyStatus, publishBlockers } from '@/lib/policies.js';
import * as policiesApi from '@/api/policies.api.js';
import * as consentApi from '@/api/consent.api.js';
import { PiiPicker } from '../../consent/PiiPicker.jsx';

// Uses without consent (2026-12-22, S.7): each purpose of the application has
// a lawful basis — consent, or a legitimate use under one clause of Section 7.
// Legitimate uses are never asked for on a consent screen (lint C18; the
// server refuses the change while a screen still asks for it); the screens
// list them read-only once this document is switched on and published.

const BASIS_OPTIONS = [
  { value: 'consent', label: 'Consent' },
  { value: 'legitimate_use', label: 'Legitimate use (S.7)' }
];

function ClauseSelect({ id, label, value, onChange, disabled }) {
  return (
    <Select value={value || ''} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label} className="h-8 w-full min-w-40 text-sm">
        <SelectValue placeholder="Choose a clause" />
      </SelectTrigger>
      <SelectContent>
        {LEGITIMATE_USE_CLAUSES.map((clause) => (
          <SelectItem key={clause.id} value={clause.id}>{`${clause.id} · ${clause.label}`}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function basisOf(purpose) {
  return {
    lawful_basis: purpose.lawful_basis || 'consent',
    legitimate_use_clause: purpose.legitimate_use_clause || null,
    legitimate_use_note: purpose.legitimate_use_note || ''
  };
}

/** One purpose: its lawful basis, and for a legitimate use its clause and why. */
function UseRow({ purpose, canEdit, onSaved, onProblem }) {
  const [draft, setDraft] = useState(() => basisOf(purpose));
  const [saving, setSaving] = useState(false);
  useEffect(() => { setDraft(basisOf(purpose)); }, [purpose]);

  const isLegitimate = draft.lawful_basis === 'legitimate_use';
  const dirty = JSON.stringify(draft) !== JSON.stringify(basisOf(purpose));
  const missingClause = isLegitimate && !draft.legitimate_use_clause;

  async function save() {
    setSaving(true);
    onProblem('');
    // Consent has no clause or reason: clear them so a later switch back starts clean.
    const body = isLegitimate
      ? { ...draft, legitimate_use_note: draft.legitimate_use_note.trim() }
      : { lawful_basis: 'consent', legitimate_use_clause: null, legitimate_use_note: '' };
    try {
      const saved = await consentApi.patchPurpose(purpose.id, body);
      onSaved(saved);
      toast(`${purpose.title} saved`);
    } catch (error) {
      onProblem(`${purpose.title}: ${serverMessage(error, 'It could not be saved. Try again.')}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <tr className="border-b border-border align-top last:border-b-0">
      <th scope="row" className="py-2 pr-3 text-left text-sm font-medium text-foreground">{purpose.title}</th>
      <td className="py-2 pr-3">
        <Select value={draft.lawful_basis} disabled={!canEdit}
          onValueChange={(lawfulBasis) => setDraft({ ...draft, lawful_basis: lawfulBasis })}>
          <SelectTrigger aria-label={`Lawful basis for ${purpose.title}`} className="h-8 w-44 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BASIS_OPTIONS.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </td>
      <td className="py-2 pr-3">
        {isLegitimate ? (
          <ClauseSelect label={`Section 7 clause for ${purpose.title}`} value={draft.legitimate_use_clause} disabled={!canEdit}
            onChange={(clause) => setDraft({ ...draft, legitimate_use_clause: clause })} />
        ) : <span className="text-sm text-muted-foreground">—</span>}
      </td>
      <td className="py-2 pr-3">
        {isLegitimate ? (
          <Input aria-label={`Why, for ${purpose.title}`} value={draft.legitimate_use_note} maxLength={300} disabled={!canEdit}
            placeholder="In a few words" className="h-8 text-sm"
            onChange={(event) => setDraft({ ...draft, legitimate_use_note: event.target.value })} />
        ) : <span className="text-sm text-muted-foreground">Asked for on a consent screen</span>}
      </td>
      <td className="py-2 text-right">
        <Button type="button" size="sm" variant="outline" disabled={!canEdit || !dirty || missingClause || saving}
          title={missingClause ? 'Choose the Section 7 clause first' : undefined} onClick={save}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </td>
    </tr>
  );
}

const EMPTY_NEW_USE = { title: '', clause: null, note: '', retention: '', piiTypes: [] };

/** A use without consent the application has no purpose for yet. */
function AddUseForm({ applicationId, onAdded, onCancel }) {
  const fieldId = useId();
  const [form, setForm] = useState(EMPTY_NEW_USE);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  function togglePii(label) {
    setForm((current) => ({
      ...current,
      piiTypes: current.piiTypes.includes(label) ? current.piiTypes.filter((item) => item !== label) : [...current.piiTypes, label]
    }));
  }

  // Purpose keys are lower_snake_case, 2 to 40 characters.
  const key = normalizePurposeKey(form.title).slice(0, 40);
  const ready = key.length >= 2 && Boolean(form.clause);

  async function add() {
    setSaving(true);
    setProblem('');
    try {
      const created = await consentApi.createPurpose({
        application_id: applicationId,
        key,
        title: form.title.trim(),
        pii_types: form.piiTypes,
        retention_text: form.retention.trim(),
        lawful_basis: 'legitimate_use',
        legitimate_use_clause: form.clause,
        legitimate_use_note: form.note.trim()
      });
      onAdded(created);
      toast(`${created.title} added`);
    } catch (error) {
      setProblem(serverErrorText(error, 'It could not be added. Try again.'));
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 border border-border bg-muted/40 p-4" data-add-use="">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${fieldId}-title`}>Name</Label>
          <Input id={`${fieldId}-title`} value={form.title} maxLength={120} placeholder="Payroll"
            onChange={(event) => setForm({ ...form, title: event.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${fieldId}-clause`}>Section 7 clause</Label>
          <ClauseSelect id={`${fieldId}-clause`} label="Section 7 clause" value={form.clause}
            onChange={(clause) => setForm({ ...form, clause })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${fieldId}-note`}>Why</Label>
          <Input id={`${fieldId}-note`} value={form.note} maxLength={300} placeholder="To pay our staff"
            onChange={(event) => setForm({ ...form, note: event.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${fieldId}-retention`}>How long it is kept</Label>
          <Input id={`${fieldId}-retention`} value={form.retention} maxLength={200} placeholder="8 years after employment ends"
            onChange={(event) => setForm({ ...form, retention: event.target.value })} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-foreground">Data items</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {form.piiTypes.length === 0 && <span className="text-sm text-muted-foreground">None yet.</span>}
          {form.piiTypes.map((label) => (
            <button type="button" key={label} onClick={() => togglePii(label)} title="Remove"
              className="inline-flex h-6 items-center gap-1 border border-primary/40 bg-primary/10 px-1.5 text-xs text-foreground state-layer">
              {label}
              <X className="size-3" aria-label="Remove" />
            </button>
          ))}
          <PiiPicker taken={form.piiTypes} onPick={togglePii} />
        </div>
      </div>
      {problem && <p role="alert" className="text-sm text-critical">{problem}</p>}
      <div className="flex gap-2">
        <Button type="button" size="sm" disabled={!ready || saving}
          title={ready ? undefined : 'Give it a name and a Section 7 clause'} onClick={add}>
          {saving ? 'Adding…' : 'Add'}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

/**
 * @param {{
 *   document: object, purposes: object[], applicationId: string, canEdit: boolean, canPublish: boolean,
 *   onChange: (document: object) => void, onPurposeChange: (purpose: object) => void
 * }} props
 */
export function LegitimateUsesCard({ document, purposes, applicationId, canEdit, canPublish, onChange, onPurposeChange }) {
  const [enabled, setEnabled] = useState(Boolean(document.enabled));
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [adding, setAdding] = useState(false);
  useEffect(() => { setEnabled(Boolean(document.enabled)); }, [document]);

  const usesNow = document.uses_now || [];
  const dirty = enabled !== Boolean(document.enabled);
  const status = policyStatus(document);

  // A change to the uses since publishing is something new to publish too.
  const usesChanged = JSON.stringify(usesNow) !== JSON.stringify(document.published_uses || []);
  let publishBlockedBy = '';
  if (!canPublish) publishBlockedBy = 'Only an Organization Admin or a DPO can publish.';
  else if (dirty) publishBlockedBy = 'Save first.';
  else if (document.version > 0 && !document.has_unpublished_changes && !usesChanged) publishBlockedBy = 'Nothing new to publish.';
  else publishBlockedBy = publishBlockers(document, usesNow)[0] || '';

  async function run(label, work, success) {
    setBusy(label);
    setProblem('');
    try {
      onChange(await work());
      toast(success);
    } catch (error) {
      setProblem(serverErrorText(error, 'That did not work. Check your connection and try again.'));
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="flex flex-col gap-4 border border-border bg-card p-5" data-policy-card="legitimate_uses" aria-labelledby="policy-legitimate_uses-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="policy-legitimate_uses-title" className="text-base font-semibold text-foreground">{POLICY_TITLES.legitimate_uses}</h2>
          <p className="text-pretty text-sm text-muted-foreground">{POLICY_DESCRIPTIONS.legitimate_uses}</p>
        </div>
        <ToneBadge tone={status.tone} label={status.label} />
      </header>

      <div className="flex items-center gap-2">
        <Checkbox id="policy-legitimate_uses-enabled" checked={enabled} disabled={!canEdit}
          onCheckedChange={(checked) => setEnabled(checked === true)} />
        <Label htmlFor="policy-legitimate_uses-enabled">Show on consent screens, as a list without switches</Label>
      </div>

      {purposes.length === 0 ? (
        <p className="text-sm text-muted-foreground">This application has no purposes yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <caption className="sr-only">The lawful basis of each purpose</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">Purpose</th>
                <th scope="col" className="py-2 pr-3 font-medium">Lawful basis</th>
                <th scope="col" className="py-2 pr-3 font-medium">Section 7 clause</th>
                <th scope="col" className="py-2 pr-3 font-medium">Why</th>
                <th scope="col" className="py-2"><span className="sr-only">Save</span></th>
              </tr>
            </thead>
            <tbody>
              {purposes.map((purpose) => (
                <UseRow key={purpose.id} purpose={purpose} canEdit={canEdit} onSaved={onPurposeChange} onProblem={setProblem} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canEdit && (adding ? (
        <AddUseForm applicationId={applicationId} onCancel={() => setAdding(false)}
          onAdded={(created) => { setAdding(false); onPurposeChange(created); }} />
      ) : (
        <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => setAdding(true)}>
          Add a use without consent
        </Button>
      ))}

      {problem && <p role="alert" className="text-pretty text-sm text-critical">{problem}</p>}

      <footer className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button type="button" size="sm" variant="outline" disabled={!canEdit || !dirty || Boolean(busy)}
          onClick={() => run('save', () => policiesApi.savePolicy('legitimate_uses', applicationId, { enabled }), 'Saved')}>
          {busy === 'save' ? 'Saving…' : 'Save'}
        </Button>
        <Button type="button" size="sm" disabled={Boolean(publishBlockedBy) || Boolean(busy)} title={publishBlockedBy || undefined}
          onClick={() => run('publish', () => policiesApi.publishPolicy('legitimate_uses', applicationId), 'Uses without consent published')}>
          {busy === 'publish' ? 'Publishing…' : 'Publish'}
        </Button>
        {publishBlockedBy && <span className="text-xs text-muted-foreground">{publishBlockedBy}</span>}
      </footer>
    </section>
  );
}
