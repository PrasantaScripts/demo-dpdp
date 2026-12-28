import React, { useEffect, useId, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Textarea } from '@/components/primitives/textarea.jsx';
import { RadioGroup, RadioGroupItem } from '@/components/primitives/radio-group.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/primitives/select.jsx';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/primitives/sheet.jsx';
import { LoadingBlock } from '@/components/display/EmptyState.jsx';
import { serverErrorText } from '@/lib/errorCopy.js';
import * as consentApi from '@/api/consent.api.js';
import { HistoryTable, personLabel } from '@/features/monitor/VaultTables.jsx';
import { scriptLang } from '@/features/monitor/displayText.js';

// One person in the Consent vault (docs/SCREEN_SPECS.md §16): every action
// they took, newest first; their signed receipt (BRD CV-09); and, for people
// with "Record consent", a decision taken away from a screen — a phone call,
// a paper form — with a note saying why (ui_spec.md §3, POST /consent/admin-event).

const FIELD_CLASS = 'flex flex-col gap-1.5';
const DECISIONS = [
  { value: 'accepted', label: 'Accepted' },
  { value: 'withdrawn', label: 'Withdrawn' }
];

/** Saves `text` as a file the browser downloads. */
function saveTextFile(text, fileName) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function ReceiptButton({ person }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const text = await consentApi.principalReceiptText(person.principal_id);
      saveTextFile(text, `consent-receipt-${person.external_user_id || person.principal_id}.txt`);
    } catch (error) {
      toast.error(serverErrorText(error, 'The receipt could not be downloaded. Try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" size="sm" className="self-start" onClick={download} disabled={busy}>
      <Download aria-hidden="true" />
      {busy ? 'Preparing receipt…' : 'Download receipt'}
    </Button>
  );
}

/** "Record a decision": the purpose, accepted or withdrawn, and a required note. */
function RecordDecisionForm({ person, purposes, onRecorded }) {
  const formId = useId();
  const [purposeKey, setPurposeKey] = useState(purposes[0]?.purpose_key || '');
  const [decision, setDecision] = useState('accepted');
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setServerError('');
    if (!note.trim()) {
      setNoteError('Write why this decision is being recorded.');
      return;
    }
    setNoteError('');
    setBusy(true);
    try {
      await consentApi.adminEvent({ principal_id: person.principal_id, purpose_key: purposeKey, decision, note: note.trim() });
      toast('Decision recorded');
      setNote('');
      await onRecorded();
    } catch (error) {
      setServerError(serverErrorText(error, 'The decision was not recorded. Check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  }

  if (purposes.length === 0) return null;

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-4">
      <div>
        <h3 className="text-sm font-medium text-foreground">Record a decision</h3>
        <p className="text-pretty text-sm text-muted-foreground">
          For consent given or withdrawn away from a screen, such as by phone or on paper. It goes on the ledger with the channel “admin”.
        </p>
      </div>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <div className={FIELD_CLASS}>
          <Label htmlFor={`${formId}-purpose`}>Purpose</Label>
          <Select value={purposeKey} onValueChange={setPurposeKey}>
            <SelectTrigger id={`${formId}-purpose`} className="h-8">
              <SelectValue placeholder="Choose a purpose" />
            </SelectTrigger>
            <SelectContent>
              {purposes.map((purpose) => (
                <SelectItem key={purpose.purpose_key} value={purpose.purpose_key}>{purpose.title || purpose.purpose_key}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <fieldset className={FIELD_CLASS}>
          <legend className="mb-1.5 text-sm font-medium text-foreground">Decision</legend>
          <RadioGroup value={decision} onValueChange={setDecision} className="flex gap-4">
            {DECISIONS.map((option) => (
              <span key={option.value} className="flex items-center gap-2">
                <RadioGroupItem id={`${formId}-${option.value}`} value={option.value} />
                <Label htmlFor={`${formId}-${option.value}`}>{option.label}</Label>
              </span>
            ))}
          </RadioGroup>
        </fieldset>
        <div className={FIELD_CLASS}>
          <Label htmlFor={`${formId}-note`}>Note</Label>
          <Textarea
            id={`${formId}-note`}
            value={note}
            onChange={(event) => { setNote(event.target.value); if (noteError) setNoteError(''); }}
            placeholder="Why, and on what evidence (for example: withdrew by phone, ticket 4411)"
            aria-invalid={noteError ? true : undefined}
            aria-describedby={noteError ? `${formId}-note-error` : undefined}
            rows={3}
          />
          {noteError && <p id={`${formId}-note-error`} className="text-sm text-critical">{noteError}</p>}
        </div>
        {serverError && <p role="alert" className="text-pretty text-sm text-critical">{serverError}</p>}
        <Button type="submit" size="sm" className="self-start" disabled={busy}>{busy ? 'Recording…' : 'Record decision'}</Button>
      </form>
    </section>
  );
}

/**
 * @param {{
 *   person: { principal_id: string, name?: string, masked_email?: string, external_user_id?: string } | null,
 *   purposes: Array<{ purpose_key: string, title?: string }>,  the vault's purposes, for the form
 *   canRecord: boolean,           the user has "Record consent" (consent_record)
 *   onClose: () => void,
 *   onRecorded: () => void        a decision was recorded: the page reads the vault again
 * }} props
 */
export function PersonSheet({ person, purposes, canRecord, onClose, onRecorded }) {
  // null while loading; [] when nothing was recorded or the read failed.
  const [history, setHistory] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const principalId = person?.principal_id;

  useEffect(() => {
    if (!principalId) return undefined;
    let cancelled = false;
    setHistory(null);
    consentApi.principalHistory(principalId)
      .then((events) => { if (!cancelled) setHistory(events || []); })
      .catch((error) => {
        console.warn('[consent vault] history read failed:', error?.message || error);
        if (!cancelled) setHistory([]);
      });
    return () => { cancelled = true; };
  }, [principalId, reloadKey]);

  async function recorded() {
    setReloadKey((count) => count + 1);
    onRecorded?.();
  }

  return (
    <Sheet open={Boolean(person)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="sm:max-w-[640px]">
        {person && (
          <>
            <SheetHeader>
              <SheetTitle lang={scriptLang(person.name)}>{personLabel(person) || 'History'}</SheetTitle>
              <SheetDescription>{`${person.masked_email || '—'} · ${person.external_user_id || person.principal_id}`}</SheetDescription>
            </SheetHeader>
            <SheetBody className="flex flex-col gap-5">
              <ReceiptButton person={person} />
              <section>
                <h3 className="mb-2 text-sm font-medium text-muted-foreground">Every action, newest first</h3>
                {history === null ? <LoadingBlock lines={4} /> : <HistoryTable events={history} />}
              </section>
              {canRecord && <RecordDecisionForm key={principalId} person={person} purposes={purposes} onRecorded={recorded} />}
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
