import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Link2, TriangleAlert } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Textarea } from '@/components/primitives/textarea.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/primitives/select.jsx';
import { ToggleGroup, ToggleGroupItem } from '@/components/primitives/toggle-group.jsx';
import { actionFailed, serverErrorText, serverMessage } from '@/lib/errorCopy.js';
import { formatExact } from '@/lib/relativeTime.js';
import * as incidentsApi from '@/api/incidents.api.js';
import { triageApplicationOf } from './triage.js';
import {
  ATTACHMENT_DOC_TYPES, ATTACHMENT_MAX_MB, docTypeLabel, fileSizeText, mimeOfFile, readFileAsBase64, saveBlob
} from './attachments.js';

// Evidence & attachments on the selected incident (2026-12-02), under the
// triage card. Everyone who can see Root cause sees the list; those who can
// triage add a link or upload a file (kept in S3 by the server) and remove.
// When the server has no file storage set up, a file upload answers
// STORAGE_NOT_CONFIGURED: the warning says so and "Add link" keeps working.

const STORAGE_NOT_CONFIGURED = 'STORAGE_NOT_CONFIGURED';

function errorCode(error) {
  return error?.response?.data?.error?.code || null;
}

function DocTypeField({ id, value, onChange, disabled }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Type</Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="bg-card text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ATTACHMENT_DOC_TYPES.map((option) => (
            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function FormError({ id, children }) {
  if (!children) return null;
  return <p id={id} role="alert" className="text-sm text-critical">{children}</p>;
}

function StorageWarning({ message }) {
  return (
    <div role="status" data-storage-not-configured="" className="flex gap-2 border border-warning bg-warning-soft p-3 text-sm text-foreground">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
      <div className="flex flex-col gap-1">
        <p className="font-medium">File storage is not set up</p>
        <p className="text-pretty text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}

function AddLinkForm({ row, applicationId, onAdded }) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [docType, setDocType] = useState('evidence');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const idPrefix = `attachment-link-${row.id}`;
  const ready = title.trim() !== '' && url.trim() !== '';

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = { application_id: applicationId, kind: 'link', title: title.trim(), url: url.trim(), doc_type: docType };
      if (note.trim()) body.note = note.trim();
      await incidentsApi.addIncidentAttachment(row.ref, body);
      toast(`Link added to ${row.id}`);
      setTitle('');
      setUrl('');
      setNote('');
      await onAdded();
    } catch (failure) {
      setError(serverErrorText(failure, actionFailed('add the link')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" aria-label="Add link" data-attachment-link-form="">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-title`}>Title</Label>
        <Input id={`${idPrefix}-title`} value={title} disabled={busy} onChange={(event) => setTitle(event.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-url`}>URL</Label>
        <Input id={`${idPrefix}-url`} type="url" inputMode="url" placeholder="https://" value={url} disabled={busy} onChange={(event) => setUrl(event.target.value)} />
      </div>
      <DocTypeField id={`${idPrefix}-type`} value={docType} onChange={setDocType} disabled={busy} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-note`}>Note</Label>
        <Textarea id={`${idPrefix}-note`} rows={2} value={note} disabled={busy} onChange={(event) => setNote(event.target.value)} />
      </div>
      <FormError id={`${idPrefix}-error`}>{error}</FormError>
      <div>
        <Button type="submit" size="sm" variant="outline" disabled={busy || !ready}>
          {busy ? 'Adding…' : 'Add link'}
        </Button>
      </div>
    </form>
  );
}

function UploadFileForm({ row, applicationId, onAdded, storageMessage, onStorageMissing }) {
  const [file, setFile] = useState(null);
  const [docType, setDocType] = useState('evidence');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const fileInput = useRef(null);
  const idPrefix = `attachment-file-${row.id}`;

  function pick(event) {
    setError(null);
    const picked = event.target.files?.[0] || null;
    setFile(picked);
    if (!picked) return;
    if (picked.size > ATTACHMENT_MAX_MB * 1024 * 1024) {
      setError(`${picked.name} is ${fileSizeText(picked.size)}; the limit is ${ATTACHMENT_MAX_MB} MB.`);
    } else if (!mimeOfFile(picked)) {
      setError(`${picked.name} is not a file type that can be attached. Use PDF, PNG, JPEG, Word (.docx), Excel (.xlsx), CSV or text.`);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!file || error) return;
    setBusy(true);
    try {
      const body = {
        application_id: applicationId, kind: 'file', doc_type: docType,
        filename: file.name, mime: mimeOfFile(file), content_base64: await readFileAsBase64(file)
      };
      if (note.trim()) body.note = note.trim();
      await incidentsApi.addIncidentAttachment(row.ref, body);
      toast(`${file.name} attached to ${row.id}`);
      setFile(null);
      setNote('');
      if (fileInput.current) fileInput.current.value = '';
      await onAdded();
    } catch (failure) {
      if (errorCode(failure) === STORAGE_NOT_CONFIGURED) onStorageMissing(serverMessage(failure, ''));
      else setError(serverErrorText(failure, actionFailed(`upload ${file.name}`)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" aria-label="Upload file" data-attachment-file-form="">
      {storageMessage && <StorageWarning message={storageMessage} />}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-input`}>File</Label>
        <Input
          ref={fileInput}
          id={`${idPrefix}-input`}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx,.csv,.txt"
          disabled={busy}
          onChange={pick}
          aria-describedby={`${idPrefix}-hint`}
        />
        <p id={`${idPrefix}-hint`} className="text-xs text-muted-foreground">
          PDF, PNG, JPEG, Word, Excel, CSV or text, up to {ATTACHMENT_MAX_MB} MB.
        </p>
      </div>
      <DocTypeField id={`${idPrefix}-type`} value={docType} onChange={setDocType} disabled={busy} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-note`}>Note</Label>
        <Textarea id={`${idPrefix}-note`} rows={2} value={note} disabled={busy} onChange={(event) => setNote(event.target.value)} />
      </div>
      <FormError id={`${idPrefix}-error`}>{error}</FormError>
      <div>
        <Button type="submit" size="sm" variant="outline" disabled={busy || !file || Boolean(error)}>
          {busy ? 'Uploading…' : 'Upload file'}
        </Button>
      </div>
    </form>
  );
}

// Only web addresses open from here. The server accepts nothing else, but a
// row stored before that rule (or written straight to the database) could hold
// a `javascript:` or `data:` URL, which would run script when clicked.
function isWebAddress(url) {
  try {
    const parsed = new URL(String(url || '').trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function AttachmentItem({ attachment, canRemove, onDownload, onRemove, busy }) {
  const Icon = attachment.kind === 'link' ? Link2 : FileText;
  const meta = [docTypeLabel(attachment.doc_type)];
  if (attachment.kind === 'file' && attachment.size_bytes) meta.push(fileSizeText(attachment.size_bytes));
  if (attachment.uploaded_by_name) meta.push(attachment.uploaded_by_name);
  if (attachment.created_at) meta.push(formatExact(attachment.created_at));

  return (
    <li className="flex items-start gap-3 border-t border-border py-3 first:border-t-0 first:pt-0" data-attachment-id={attachment.id}>
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words text-sm font-medium text-foreground">{attachment.title}</span>
        <span className="text-xs text-muted-foreground">{meta.join(' · ')}</span>
        {attachment.note && <p className="text-pretty text-sm text-foreground">{attachment.note}</p>}
      </div>
      <div className="flex shrink-0 gap-1">
        {attachment.kind === 'link' && !isWebAddress(attachment.url) ? (
          <span className="px-2 py-1 text-xs text-muted-foreground" title="Only http and https links can be opened">Link blocked</span>
        ) : attachment.kind === 'link' ? (
          <Button asChild size="sm" variant="ghost">
            <a href={attachment.url} target="_blank" rel="noopener noreferrer" aria-label={`Open link ${attachment.title}`}>Open link</a>
          </Button>
        ) : (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => onDownload(attachment)} aria-label={`Download ${attachment.title}`}>
            Download
          </Button>
        )}
        {canRemove && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => onRemove(attachment)} aria-label={`Remove ${attachment.title}`}>
            Remove
          </Button>
        )}
      </div>
    </li>
  );
}

function AttachmentList({ state, canRemove, onDownload, onRemove, busyId, onRetry }) {
  if (state.loading) return <p className="text-sm text-muted-foreground">Loading attachments…</p>;
  if (state.error) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p role="alert" className="text-sm text-critical">{state.error}</p>
        <Button size="sm" variant="outline" onClick={onRetry}>Try again</Button>
      </div>
    );
  }
  if (state.items.length === 0) return <p className="text-sm text-muted-foreground">No evidence attached yet.</p>;
  return (
    <ul className="flex flex-col" aria-label="Attachments">
      {state.items.map((attachment) => (
        <AttachmentItem
          key={attachment.id}
          attachment={attachment}
          canRemove={canRemove}
          onDownload={onDownload}
          onRemove={onRemove}
          busy={busyId === attachment.id}
        />
      ))}
    </ul>
  );
}

/**
 * @param {{ row: Object, canTriage: boolean, currentAppId: string|null }} props
 */
export function IncidentAttachments({ row, canTriage, currentAppId }) {
  const applicationId = triageApplicationOf(row, currentAppId);
  const [state, setState] = useState({ loading: Boolean(applicationId), error: null, items: [] });
  const [busyId, setBusyId] = useState(null);
  const [mode, setMode] = useState('link');
  const [storageMessage, setStorageMessage] = useState(null);

  const load = useCallback(async () => {
    if (!applicationId) return;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    try {
      const items = await incidentsApi.listIncidentAttachments(row.ref, applicationId);
      setState({ loading: false, error: null, items });
    } catch (failure) {
      setState({ loading: false, error: serverMessage(failure, actionFailed('load the attachments')), items: [] });
    }
  }, [row.ref, applicationId]);

  useEffect(() => { load(); }, [load]);

  async function download(attachment) {
    setBusyId(attachment.id);
    try {
      const blob = await incidentsApi.downloadIncidentAttachment(row.ref, attachment.id, applicationId);
      saveBlob(blob, attachment.filename || attachment.title);
    } catch (failure) {
      toast.error(serverMessage(failure, actionFailed(`download ${attachment.title}`)));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(attachment) {
    setBusyId(attachment.id);
    try {
      await incidentsApi.removeIncidentAttachment(row.ref, attachment.id, applicationId);
      toast(`Removed ${attachment.title}`);
      await load();
    } catch (failure) {
      toast.error(serverMessage(failure, actionFailed(`remove ${attachment.title}`)));
    } finally {
      setBusyId(null);
    }
  }

  const headingId = `attachments-heading-${row.id}`;
  return (
    <section aria-labelledby={headingId} className="mb-6 flex flex-col gap-3 border border-border p-4" data-incident-attachments="">
      <h3 id={headingId} className="text-balance text-base font-semibold text-foreground">Evidence &amp; attachments</h3>
      {applicationId ? (
        <AttachmentList state={state} canRemove={canTriage} onDownload={download} onRemove={remove} busyId={busyId} onRetry={load} />
      ) : (
        <p className="text-sm text-muted-foreground">Pick an application in the sidebar to see the evidence attached to this incident.</p>
      )}
      {canTriage && applicationId && (
        <div className="flex flex-col gap-3 border-t border-border pt-3">
          <ToggleGroup
            type="single"
            value={mode}
            onValueChange={(next) => { if (next) setMode(next); }}
            aria-label="Attach"
            variant="outline"
            className="justify-start gap-1"
          >
            <ToggleGroupItem value="link" size="sm" className="px-2.5">Add link</ToggleGroupItem>
            <ToggleGroupItem value="file" size="sm" className="px-2.5">Upload file</ToggleGroupItem>
          </ToggleGroup>
          {mode === 'link' ? (
            <AddLinkForm row={row} applicationId={applicationId} onAdded={load} />
          ) : (
            <UploadFileForm
              row={row}
              applicationId={applicationId}
              onAdded={load}
              storageMessage={storageMessage}
              onStorageMissing={setStorageMessage}
            />
          )}
        </div>
      )}
    </section>
  );
}
