import React, { useEffect, useState } from 'react';
import { ExternalLink, Languages, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Checkbox } from '@/components/primitives/checkbox.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Textarea } from '@/components/primitives/textarea.jsx';
import { RadioGroup, RadioGroupItem } from '@/components/primitives/radio-group.jsx';
import { ToneBadge } from '@/components/display/ToneBadge.jsx';
import { serverErrorText } from '@/lib/errorCopy.js';
import { blanksIn, isAllowedPolicyUrl, POLICY_DESCRIPTIONS, POLICY_TITLES, policyStatus, publishBlockers } from '@/lib/policies.js';
import { SCHEDULED_LANGUAGES } from '@/fixtures/languages.js';
import * as policiesApi from '@/api/policies.api.js';
import { PublishedTextDialog } from './PublishedTextDialog.jsx';

// One policy document of the application (Notice design → Policies & legal,
// 2026-12-22): on or off, a link to the customer's own page or a text written
// here — by hand or drafted by the AI — then translated and published by an
// approver. Edits stay on this card until "Save draft".

const SOURCES = [
  { value: 'link', label: 'Link to our own page' },
  { value: 'text', label: 'Write it here' }
];

function draftOf(document) {
  return {
    enabled: Boolean(document.enabled),
    source: document.source || 'text',
    url: document.url || '',
    body: document.body_by_language?.en || '',
    cookieRows: (document.cookie_rows || []).map((row) => ({ ...row }))
  };
}

/** What Save sends: only what changed. */
function changesOf(draft, document) {
  const saved = draftOf(document);
  const changes = {};
  if (draft.enabled !== saved.enabled) changes.enabled = draft.enabled;
  if (draft.source !== saved.source) changes.source = draft.source;
  if (draft.url.trim() !== saved.url) changes.url = draft.url.trim() || null;
  if (draft.body !== saved.body) changes.body = draft.body;
  const rows = draft.cookieRows.filter((row) => row.name.trim()).map((row) => ({
    name: row.name.trim(), provider: row.provider.trim(), purpose: row.purpose.trim(), duration: row.duration.trim()
  }));
  if (JSON.stringify(rows) !== JSON.stringify(saved.cookieRows)) changes.cookie_rows = rows;
  return changes;
}

const languageName = (code) => SCHEDULED_LANGUAGES.find((language) => language.code === code)?.name || code;

function CookieRows({ rows, onChange, disabled }) {
  function setRow(index, field, value) {
    onChange(rows.map((row, at) => (at === index ? { ...row, [field]: value } : row)));
  }
  const fields = [
    { field: 'name', label: 'name', placeholder: '_ga' },
    { field: 'provider', label: 'set by', placeholder: 'Google Analytics' },
    { field: 'purpose', label: 'purpose', placeholder: 'Counts visits' },
    { field: 'duration', label: 'lasts', placeholder: '2 years' }
  ];
  return (
    <div className="flex flex-col gap-2" data-cookie-rows="">
      <span className="text-sm font-medium text-foreground">Cookies and trackers your site uses</span>
      {rows.length === 0 && <p className="text-xs text-muted-foreground">None listed yet. The AI writes only about the cookies listed here.</p>}
      {rows.map((row, index) => (
        // eslint-disable-next-line react/no-array-index-key
        <div key={index} className="grid grid-cols-[repeat(4,minmax(0,1fr))_auto] items-center gap-2">
          {fields.map((entry) => (
            <Input key={entry.field} aria-label={`Cookie ${index + 1} ${entry.label}`} placeholder={entry.placeholder}
              value={row[entry.field]} disabled={disabled} className="h-8 text-sm"
              onChange={(event) => setRow(index, entry.field, event.target.value)} />
          ))}
          <Button type="button" variant="ghost" size="sm" aria-label={`Remove cookie ${index + 1}`} disabled={disabled}
            onClick={() => onChange(rows.filter((_, at) => at !== index))}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="self-start" disabled={disabled}
        onClick={() => onChange([...rows, { name: '', provider: '', purpose: '', duration: '' }])}>
        Add a cookie
      </Button>
    </div>
  );
}

/**
 * @param {{
 *   document: object, applicationId: string, canEdit: boolean, canPublish: boolean,
 *   screenLanguages: string[], onChange: (document: object) => void
 * }} props
 */
export function DocumentCard({ document, applicationId, canEdit, canPublish, screenLanguages, onChange }) {
  const { kind } = document;
  const [draft, setDraft] = useState(() => draftOf(document));
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  // A new answer from the server is the draft now.
  useEffect(() => { setDraft(draftOf(document)); }, [document]);

  const changes = changesOf(draft, document);
  const dirty = Object.keys(changes).length > 0;
  const status = policyStatus(document);
  const blanks = blanksIn(draft.body);
  const idPrefix = `policy-${kind}`;

  async function run(label, work, success) {
    setBusy(label);
    setProblem('');
    try {
      const saved = await work();
      onChange(saved);
      if (success) toast(success);
      return saved;
    } catch (error) {
      setProblem(serverErrorText(error, 'That did not work. Check your connection and try again.'));
      return null;
    } finally {
      setBusy('');
    }
  }

  function save() {
    if (draft.source === 'link' && draft.url.trim() && !isAllowedPolicyUrl(draft.url.trim())) {
      setProblem('Use a link that starts with https://');
      return Promise.resolve(null);
    }
    return run('save', () => policiesApi.savePolicy(kind, applicationId, changes), 'Draft saved');
  }

  async function generate() {
    // The AI reads what is saved (the cookie list too), so unsaved edits go first.
    if (dirty && !(await save())) return;
    await run('generate', () => policiesApi.generatePolicy(kind, applicationId), 'Draft written — read it through and edit it before publishing');
  }

  const cookieRowsReady = kind !== 'cookies' || draft.cookieRows.some((row) => row.name.trim());
  const generateBlockedBy = !cookieRowsReady ? 'List at least one cookie first' : '';

  let publishBlockedBy = '';
  if (!canPublish) publishBlockedBy = 'Only an Organization Admin or a DPO can publish.';
  else if (dirty) publishBlockedBy = 'Save the draft first.';
  else if (document.version > 0 && !document.has_unpublished_changes) publishBlockedBy = 'Nothing new to publish.';
  else publishBlockedBy = publishBlockers(document)[0] || '';

  // The blanks are already named above the footer; say it once.
  const blanksShownAbove = blanks.length > 0 && publishBlockedBy.startsWith('Fill in the template blanks');
  const translated = (document.languages || []).filter((code) => code !== 'en');

  return (
    <section className="flex flex-col gap-4 border border-border bg-card p-5" data-policy-card={kind} aria-labelledby={`${idPrefix}-title`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={`${idPrefix}-title`} className="text-base font-semibold text-foreground">{POLICY_TITLES[kind]}</h2>
          <p className="text-pretty text-sm text-muted-foreground">{POLICY_DESCRIPTIONS[kind]}</p>
        </div>
        <ToneBadge tone={status.tone} label={status.label} />
      </header>

      <div className="flex items-center gap-2">
        <Checkbox id={`${idPrefix}-enabled`} checked={draft.enabled} disabled={!canEdit}
          onCheckedChange={(checked) => setDraft({ ...draft, enabled: checked === true })} />
        <Label htmlFor={`${idPrefix}-enabled`}>Show on consent screens, under “More information”</Label>
      </div>

      {draft.enabled && (
        <>
          <RadioGroup value={draft.source} onValueChange={(source) => setDraft({ ...draft, source })}
            className="flex flex-wrap gap-5" aria-label={`Where the ${POLICY_TITLES[kind].toLowerCase()} is`} disabled={!canEdit}>
            {SOURCES.map((source) => (
              <span key={source.value} className="flex items-center gap-2">
                <RadioGroupItem id={`${idPrefix}-source-${source.value}`} value={source.value} />
                <Label htmlFor={`${idPrefix}-source-${source.value}`}>{source.label}</Label>
              </span>
            ))}
          </RadioGroup>

          {draft.source === 'link' && (
            <div className="flex max-w-xl flex-col gap-1.5">
              <Label htmlFor={`${idPrefix}-url`}>Page address</Label>
              <Input id={`${idPrefix}-url`} type="url" placeholder="https://" value={draft.url} spellCheck={false} disabled={!canEdit}
                onChange={(event) => setDraft({ ...draft, url: event.target.value })} />
              <p className="text-xs text-muted-foreground">It opens in a new tab from the consent screens. http:// works only on this machine while developing.</p>
            </div>
          )}

          {draft.source === 'text' && (
            <>
              {kind === 'cookies' && (
                <CookieRows rows={draft.cookieRows} disabled={!canEdit} onChange={(cookieRows) => setDraft({ ...draft, cookieRows })} />
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled={!canEdit || Boolean(busy) || Boolean(generateBlockedBy)}
                  title={generateBlockedBy || 'The AI writes a draft from what this application already holds. It replaces the text below.'}
                  onClick={generate}>
                  <Sparkles aria-hidden="true" />
                  {busy === 'generate' ? 'Writing a draft…' : 'Generate a draft with AI'}
                </Button>
                {document.generated?.has_original && (
                  <Button type="button" variant="ghost" size="sm" disabled={!canEdit || Boolean(busy)}
                    onClick={() => run('restore', () => policiesApi.restorePolicy(kind, applicationId), 'Back to the AI draft')}>
                    <RotateCcw aria-hidden="true" />
                    Restore AI draft
                  </Button>
                )}
                <Button type="button" variant="ghost" size="sm"
                  disabled={!canEdit || Boolean(busy) || dirty || !draft.body.trim() || screenLanguages.length === 0}
                  title={screenLanguages.length === 0 ? 'Your consent screens are in English only' : `Into ${screenLanguages.map(languageName).join(', ')}, the languages of your consent screens`}
                  onClick={() => run('translate', () => policiesApi.translatePolicy(kind, applicationId, screenLanguages), 'Translated')}>
                  <Languages aria-hidden="true" />
                  {busy === 'translate' ? 'Translating…' : 'Translate'}
                </Button>
                {translated.length > 0 && (
                  <span className="text-xs text-muted-foreground">{`Also in ${translated.map(languageName).join(', ')}`}</span>
                )}
              </div>
              {kind === 'cookies' && generateBlockedBy && (
                <p className="text-xs text-muted-foreground">{generateBlockedBy}.</p>
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${idPrefix}-body`}>Text (English)</Label>
                <Textarea id={`${idPrefix}-body`} value={draft.body} rows={12} disabled={!canEdit}
                  placeholder="Write it here, or generate a draft. Put each heading on its own line and start list items with “- ”."
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
                {document.generated && (
                  <p className="text-xs text-muted-foreground">An AI draft: read it through and correct it before it is published.</p>
                )}
                {blanks.length > 0 && (
                  <p className="text-sm text-warning" role="status">{`Fill in the template blanks first: ${blanks.join(', ')}`}</p>
                )}
              </div>
            </>
          )}
        </>
      )}

      {problem && <p role="alert" className="text-pretty text-sm text-critical">{problem}</p>}

      <footer className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button type="button" size="sm" variant="outline" disabled={!canEdit || !dirty || Boolean(busy)} onClick={save}>
          {busy === 'save' ? 'Saving…' : 'Save draft'}
        </Button>
        <Button type="button" size="sm" disabled={Boolean(publishBlockedBy) || Boolean(busy)} title={publishBlockedBy || undefined}
          onClick={() => run('publish', () => policiesApi.publishPolicy(kind, applicationId), `${POLICY_TITLES[kind]} published`)}>
          {busy === 'publish' ? 'Publishing…' : 'Publish'}
        </Button>
        {publishBlockedBy && !blanksShownAbove && <span className="text-xs text-muted-foreground">{publishBlockedBy}</span>}
        {document.public_url && (
          <a href={document.public_url} target="_blank" rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-sm text-foreground underline underline-offset-4">
            Public page
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
        {/* Demo build: no server, so no public page; the published text opens here. */}
        {!document.public_url && document.published?.enabled && document.published.source === 'text' && document.published.body_by_language && (
          <PublishedTextDialog kind={kind} published={document.published} />
        )}
      </footer>
    </section>
  );
}
