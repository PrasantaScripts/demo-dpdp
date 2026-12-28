import React, { useEffect, useState } from 'react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { SaveBar, UnsavedChangesDialog } from '@/components/layout/SaveBar.jsx';
import { EmptyState, LoadingBlock } from '@/components/display/EmptyState.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard.js';
import * as settingsApi from '@/api/settings.api.js';
import { Lock } from 'lucide-react';
import { Badge } from '@/components/primitives/badge.jsx';
import { ExternalLink } from '@/features/help/helpUi.jsx';
import { MODULES } from '@/config/modules.js';
import { getDeploymentConfig, isModuleEnabled, supportContactAction } from '@/config/deploymentConfig.js';
import { cn } from '@/lib/utils.js';
import { CONTROL_CLASS, CountNote, FILL_SETTINGS_REGION_CLASS, FieldHint } from './settingsUi.jsx';
import { loadFailedTitle, serverErrorText, serverMessage } from '@/lib/errorCopy.js';

// Settings → Organization: the organization's names and its DPO / Grievance
// Officer (DPDP S.6(3)). New notices name that contact, and a consent screen
// cannot be published until it has an email or a phone (check C15).
// The form edits in place; the save bar appears once something changed.

const EMPTY_CONTACT = { name: '', email: '', phone: '' };

/** The editable values of an organization record. */
function formFrom(organization) {
  return {
    name: organization?.name || '',
    fiduciary: organization?.fiduciary_name || '',
    contact: { ...EMPTY_CONTACT, ...(organization?.grievance_contact || {}) }
  };
}

function sameForm(left, right) {
  return left.name === right.name
    && left.fiduciary === right.fiduciary
    && left.contact.name === right.contact.name
    && left.contact.email === right.contact.email
    && left.contact.phone === right.contact.phone;
}

/** One labelled text field; the label sits right before its input. */
function TextField({ id, label, value, onChange, hint, ...inputProps }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">{label}</label>
      <input id={id} className={CONTROL_CLASS} value={value} onChange={(event) => onChange(event.target.value)} {...inputProps} />
      {hint && <FieldHint>{hint}</FieldHint>}
    </div>
  );
}

/**
 * Read-only: the modules this deployment has (deploymentConfig.enabledModules,
 * docs/ARCHITECTURE.md §8), with a lock on those it does not.
 */
function DeploymentModules() {
  const contact = supportContactAction();
  let enabledCount = 0;
  for (const module of MODULES) if (isModuleEnabled(module.id)) enabledCount += 1;

  return (
    <SettingsSection
      title="Modules"
      description={<>Set by this deployment's configuration; you cannot change them here.<CountNote>{enabledCount} of {MODULES.length} enabled</CountNote></>}
      className="mt-10"
    >
      <ul className="max-w-2xl divide-y divide-border border border-border bg-card" aria-label="Modules in this deployment">
        {MODULES.map((module) => {
          const Icon = module.icon;
          const enabled = isModuleEnabled(module.id);
          return (
            <li key={module.id} className="flex items-center gap-3 px-3 py-2.5" data-module={module.id} data-locked={enabled ? undefined : 'true'}>
              <Icon className={cn('size-4 shrink-0', enabled ? 'text-muted-foreground' : 'text-muted-foreground/70')} aria-hidden="true" />
              <span className="grid min-w-0 flex-1">
                <span className={cn('text-sm font-medium', enabled ? 'text-foreground' : 'text-muted-foreground')}>{module.label}</span>
                <span className="truncate text-xs text-muted-foreground" title={module.summary}>{module.summary}</span>
              </span>
              {enabled ? (
                <Badge variant="success">Enabled</Badge>
              ) : (
                <span className="flex shrink-0 items-center gap-2">
                  <Badge variant="neutral"><Lock className="size-3" aria-hidden="true" />Not enabled</Badge>
                  {contact.kind === 'link' && (
                    <a href={contact.href} className="text-xs text-primary underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      Request access
                    </a>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </SettingsSection>
  );
}

/** Read-only: how to reach Humaineeti for access and support (deploymentConfig.supportContact). */
function HumaineetiSupport() {
  const contact = getDeploymentConfig().supportContact;
  const rows = [];
  if (contact.email) rows.push({ label: 'Email', value: <ExternalLink href={`mailto:${contact.email}`}>{contact.email}</ExternalLink> });
  if (contact.url) rows.push({ label: 'Website', value: <ExternalLink href={contact.url}>{contact.url}</ExternalLink> });
  if (contact.phone) rows.push({ label: 'Phone', value: contact.phone });

  return (
    <SettingsSection title="Humaineeti support" description="For access to a module or help with this deployment. Set in the deployment's configuration." className="mt-10">
      <dl className="max-w-2xl divide-y divide-border border-y border-border">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[140px_minmax(0,1fr)] gap-3 py-2 text-sm">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="min-w-0 break-words">{row.value}</dd>
          </div>
        ))}
      </dl>
    </SettingsSection>
  );
}

export function OrganizationTab() {
  const [organization, setOrganization] = useState(null);
  const [form, setForm] = useState(() => formFrom(null));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  const savedForm = formFrom(organization);
  const isDirty = organization !== null && !sameForm(form, savedForm);
  const guard = useUnsavedChangesGuard(isDirty);

  async function refresh() {
    try {
      setLoading(true);
      setLoadError('');
      const loaded = await settingsApi.getOrganization();
      setOrganization(loaded);
      setForm(formFrom(loaded));
    } catch (error) {
      setLoadError(serverMessage(error, 'Failed to load'));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, []);

  async function save(event) {
    event?.preventDefault();
    if (!isDirty || saving) return;
    setSaving(true);
    try {
      // One request for the whole form, as before; the contact is trimmed.
      const updated = await settingsApi.patchOrganization({
        name: form.name,
        fiduciary_name: form.fiduciary,
        grievance_contact: { name: form.contact.name.trim(), email: form.contact.email.trim(), phone: form.contact.phone.trim() }
      });
      setOrganization(updated);
      setForm(formFrom(updated));
      toast('Organization updated');
    } catch (error) {
      const body = error?.response?.data?.error;
      toast.error(body?.details?.length ? `${body.message}: ${serverErrorText(error, '')}` : body?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  function setContact(field, value) {
    setForm((current) => ({ ...current, contact: { ...current.contact, [field]: value } }));
  }

  if (loading && !organization) return <LoadingBlock lines={6} className="max-w-lg" />;
  if (loadError) {
    return (
      <EmptyState variant="error" title={loadFailedTitle('your organization')} description={loadError} action={{ label: 'Retry', onClick: refresh }} />
    );
  }

  const hasWayToReach = Boolean(form.contact.email.trim() || form.contact.phone.trim());

  return (
    <form onSubmit={save} className={cn('flex flex-col', FILL_SETTINGS_REGION_CLASS)}>
      <SettingsSection
        title="Organization"
        description={<>The names your notices and records use. Workspace ID <span className="font-mono text-sm text-foreground">{organization?.slug}</span></>}
      >
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <TextField id="org-name" label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
          <TextField id="org-fiduciary" label="Fiduciary name (legal)" value={form.fiduciary}
            onChange={(value) => setForm({ ...form, fiduciary: value })} hint="The legal name notices give as the Data Fiduciary." />
          <TextField id="org-slug" label="Slug (URL-safe id, not editable)" value={organization?.slug || ''} onChange={() => {}} disabled />
        </div>
      </SettingsSection>

      <SettingsSection
        title={<>DPO / Grievance Officer <span className="font-mono text-xs font-normal text-muted-foreground">· DPDP S.6(3)</span></>}
        description="Who a data principal contacts with a grievance. New notices name them, and a consent screen cannot be published until an email or phone is set here."
        className="mt-10"
      >
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TextField id="org-contact-name" label="Name" value={form.contact.name} placeholder="e.g. Priya Sharma, Data Protection Officer"
              onChange={(value) => setContact('name', value)} />
          </div>
          <TextField id="org-contact-email" label="Email" type="email" value={form.contact.email} placeholder="privacy@yourcompany.in"
            onChange={(value) => setContact('email', value)} />
          <TextField id="org-contact-phone" label="Phone" value={form.contact.phone} placeholder="+91 98765 43210"
            onChange={(value) => setContact('phone', value)} />
        </div>
        {!hasWayToReach && (
          <p className="max-w-2xl border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning" role="status">
            Add an email or a phone — consent screens need one to be published.
          </p>
        )}
      </SettingsSection>

      <DeploymentModules />
      <HumaineetiSupport />

      {/* Keeps the last field clear of the bar; mt-auto docks the bar at the
          bottom of the settings region. */}
      <div aria-hidden="true" className="h-8 shrink-0" />
      <SaveBar visible={isDirty} saving={saving} onSave={save} onDiscard={() => setForm(savedForm)} className="mt-auto" />
      <UnsavedChangesDialog blocker={guard.blocker} />
    </form>
  );
}
