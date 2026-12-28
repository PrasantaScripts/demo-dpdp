import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger
} from '@/components/primitives/sheet.jsx';
import { useCurrentApp } from '@/hooks/useCurrentApp.js';
import { serverErrorText } from '@/lib/errorCopy.js';
import * as vendorsApi from '@/api/vendors.api.js';
import { AddVendorFields } from './AddVendorFields.jsx';

// "Add vendor" (owner decision Q8, 2026-11-28): a third party the lineage
// graph does not see, recorded by hand with POST /vendors. It joins the
// register as a `source: 'manual'` row (contract missing), so the desk
// refetches and selects it (`onCreated`).

const FORM_ID = 'vendor-add-form';

function emptyForm(applicationId) {
  return {
    application_id: applicationId || '',
    name: '',
    role: '',
    jurisdiction: '',
    owner: '',
    cross_border: false,
    pii_shared: [],
    activities: '',
    note: ''
  };
}

/** The fields POST /vendors requires (server/src/routes/vendors.js createSchema). */
export function validateVendorForm(form) {
  const errors = {};
  if (!form.application_id) errors.application_id = 'Choose the application that shares data with this vendor.';
  if (!form.name.trim()) errors.name = 'Enter the vendor\'s name.';
  return errors;
}

/** "PromoEnrolment, , ProductAnalytics" → ["PromoEnrolment", "ProductAnalytics"]. */
function splitActivities(text) {
  const names = [];
  for (const part of text.split(',')) {
    if (part.trim()) names.push(part.trim());
  }
  return names;
}

/** The POST /vendors body: blank optional text is left out rather than sent empty. */
export function vendorBody(form) {
  const body = {
    application_id: form.application_id,
    name: form.name.trim(),
    cross_border: form.cross_border,
    pii_shared: form.pii_shared,
    activities: splitActivities(form.activities)
  };
  for (const field of ['role', 'jurisdiction', 'owner', 'note']) {
    if (form[field].trim()) body[field] = form[field].trim();
  }
  return body;
}

/**
 * @param {{ onCreated?: (created: { id: string, code: string, name: string }) => void | Promise<void> }} props
 */
export function AddVendorSheet({ onCreated }) {
  const [currentApp, , appList] = useCurrentApp();
  const defaultAppId = currentApp?.id || appList[0]?.id || '';
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => emptyForm(defaultAppId));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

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
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function submit(event) {
    event.preventDefault();
    const found = validateVendorForm(form);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      const created = await vendorsApi.createVendor(vendorBody(form));
      toast(`${created.code} added`);
      setOpen(false);
      await onCreated?.(created);
    } catch (error) {
      setServerError(serverErrorText(error, 'The vendor was not added. Check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={openChange}>
      <SheetTrigger asChild>
        <Button size="sm"><Plus aria-hidden="true" />Add vendor</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Add vendor</SheetTitle>
          <SheetDescription>Record a third party that receives personal data but that the lineage graph does not see. It joins the register with no contract yet.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <form id={FORM_ID} noValidate onSubmit={submit}>
            <AddVendorFields form={form} setField={setField} errors={errors} applications={appList} />
            {serverError && <p role="alert" className="mt-4 text-pretty text-sm text-critical">{serverError}</p>}
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => openChange(false)} disabled={busy}>Cancel</Button>
          <Button type="submit" form={FORM_ID} disabled={busy}>{busy ? 'Adding…' : 'Add vendor'}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
