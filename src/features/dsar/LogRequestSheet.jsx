import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger
} from '@/components/primitives/sheet.jsx';
import { useCurrentApp } from '@/hooks/useCurrentApp.js';
import { serverErrorText } from '@/lib/errorCopy.js';
import * as dsarApi from '@/api/dsar.api.js';
import * as consentApi from '@/api/consent.api.js';
import { LogRequestFields } from './LogRequestFields.jsx';

// "Log new request" (owner decision Q8, 2026-11-28): a request a data
// principal made by phone, letter or in person, logged from the desk with
// POST /dsars. The new request shows in the queue at once (status new,
// due in 90 days), so the desk refetches and selects it (`onCreated`).

const FORM_ID = 'dsar-log-request-form';

function emptyForm(applicationId) {
  return {
    application_id: applicationId || '',
    principal_name: '',
    principal_email: '',
    type: 'Access',
    language: 'en',
    source: 'web_form',
    channel_label: '',
    note: '',
    purposes: []
  };
}

/** The fields the server's schema requires (server/src/routes/dsars.js createSchema). */
export function validateRequestForm(form) {
  const errors = {};
  if (!form.application_id) errors.application_id = 'Choose the application the request is for.';
  if (!form.principal_name.trim()) errors.principal_name = 'Enter the name of the person who made the request.';
  return errors;
}

/** The POST /dsars body: blank optional text is left out rather than sent empty. */
export function requestBody(form) {
  const body = {
    application_id: form.application_id,
    principal_name: form.principal_name.trim(),
    principal_email: form.principal_email.trim() || null,
    type: form.type,
    language: form.language,
    source: form.source,
    purposes: form.purposes
  };
  if (form.channel_label.trim()) body.channel_label = form.channel_label.trim();
  if (form.note.trim()) body.note = form.note.trim();
  return body;
}

/**
 * @param {{ onCreated?: (created: { id: string, code: string }) => void | Promise<void> }} props
 */
export function LogRequestSheet({ onCreated }) {
  const [currentApp, , appList] = useCurrentApp();
  const defaultAppId = currentApp?.id || appList[0]?.id || '';
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => emptyForm(defaultAppId));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [purposes, setPurposes] = useState([]);

  // The purposes of the chosen application, to tick the ones the request is about.
  useEffect(() => {
    if (!open || !form.application_id) return undefined;
    let cancelled = false;
    consentApi.listPurposes({ application_id: form.application_id })
      .then((list) => { if (!cancelled) setPurposes(list || []); })
      .catch(() => { if (!cancelled) setPurposes([]); });
    return () => { cancelled = true; };
  }, [open, form.application_id]);

  function openChange(nextOpen) {
    if (busy) return;
    if (nextOpen) {
      setForm(emptyForm(defaultAppId));
      setErrors({});
      setServerError('');
    }
    setOpen(nextOpen);
  }

  function setField(name, value) {
    setForm((current) => {
      const next = { ...current, [name]: value };
      // Purposes belong to one application.
      if (name === 'application_id') next.purposes = [];
      return next;
    });
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function submit(event) {
    event.preventDefault();
    const found = validateRequestForm(form);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      const created = await dsarApi.createDsar(requestBody(form));
      toast(`${created.code} logged`);
      setOpen(false);
      await onCreated?.(created);
    } catch (error) {
      setServerError(serverErrorText(error, 'The request was not logged. Check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={openChange}>
      <SheetTrigger asChild>
        <Button size="sm"><Plus aria-hidden="true" />Log new request</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Log new request</SheetTitle>
          <SheetDescription>Record a request a data principal made by phone, letter or in person. It joins the queue as new, due in 90 days.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <form id={FORM_ID} noValidate onSubmit={submit}>
            <LogRequestFields form={form} setField={setField} errors={errors} applications={appList} purposes={purposes} />
            {serverError && <p role="alert" className="mt-4 text-pretty text-sm text-critical">{serverError}</p>}
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => openChange(false)} disabled={busy}>Cancel</Button>
          <Button type="submit" form={FORM_ID} disabled={busy}>{busy ? 'Logging…' : 'Log request'}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
