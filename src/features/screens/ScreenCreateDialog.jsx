import React, { useEffect, useState } from 'react';
import { Button } from '../../components/primitives/button.jsx';
import { Input } from '../../components/primitives/input.jsx';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '../../components/primitives/dialog.jsx';
import { toast } from '../../components/primitives/sonner.jsx';
import { decodeDisplayText } from '../../lib/decodeDisplayText.js';
import { cn } from '@/lib/utils';
import * as consentApi from '../../api/consent.api.js';
import * as noticesApi from '../../api/notices.api.js';
import * as appsApi from '../../api/applications.api.js';
import { widgetLabel } from './screensColumns.jsx';

// The two widget types since 2026-12-22 (owner).
const WIDGETS = ['banner', 'prefcenter'];

// Swatches are just presets — the field itself accepts any hex
// (consent_screen_flow.md §3.1, branding.accent_hex).
const ACCENT_PRESETS = ['#e05a00', '#2e6e60', '#4756b8', '#b8496b', '#c07f14'];

const SELECT_CLASS = 'h-9 w-full border border-input bg-card px-3 text-base text-foreground';

/** A labelled field; `data-field` names it for tests. */
function Field({ label, htmlFor, className, children }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)} data-field={label}>
      {htmlFor ? <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">{label}</label>
        : <span className="text-sm font-medium text-foreground">{label}</span>}
      {children}
    </div>
  );
}

// The form keeps its values between openings: it lives here, and the dialog
// only shows it.
export function ScreenCreateDialog({ open, onClose, onCreated }) {
  const [apps, setApps] = useState([]);
  const [purposes, setPurposes] = useState([]);
  // purpose_key -> notice, so each block can carry its notice reference.
  // Lint rule 7 requires a published one before the screen can be published.
  const [noticeByPurpose, setNoticeByPurpose] = useState({});
  const [form, setForm] = useState({
    application_id: '', name: '', widget_type: 'banner', accent_hex: '#e05a00',
    languages: { en: true, hi: false, bn: false },
    blocks: []
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    appsApi.listApplications().then((res) => {
      setApps(res.data || []);
      if (!form.application_id && res.data?.[0]) setForm((f) => ({ ...f, application_id: res.data[0].id }));
    }).catch(() => {});
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!form.application_id) return;
    consentApi.listPurposes({ application_id: form.application_id })
      .then(setPurposes).catch(() => setPurposes([]));
    noticesApi.listNotices({ application_id: form.application_id })
      .then((res) => {
        const map = {};
        for (const n of res.data || []) map[n.purpose_key] = n;
        setNoticeByPurpose(map);
      })
      .catch(() => setNoticeByPurpose({}));
  }, [form.application_id]);

  function toggleBlock(purpose) {
    const exists = form.blocks.find((b) => b.purpose_key === purpose.key);
    if (exists) {
      setForm({ ...form, blocks: form.blocks.filter((b) => b.purpose_key !== purpose.key) });
      return;
    }
    const notice = noticeByPurpose[purpose.key];
    setForm({
      ...form,
      blocks: [...form.blocks, {
        purpose_key: purpose.key,
        title: purpose.title || purpose.key,
        activity: purpose.ropa_activity || '',
        items: purpose.pii_types || [],
        retention_text: purpose.retention_text || '',
        notice_id: notice ? notice.id : null,
        notice_version: notice ? notice.version : null
      }]
    });
  }

  async function onSubmit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      // The API takes language-keyed content; the admin authors English only.
      const created = await consentApi.createScreen({
        application_id: form.application_id,
        name: [{ en: form.name }],
        widget_type: form.widget_type,
        branding: { accent_hex: form.accent_hex, logo_url: null },
        languages: form.languages,
        purpose_blocks: { en: form.blocks }
      });
      toast(`${created.display_id} created`);
      onCreated?.(created);
      onClose();
    } catch (er) {
      setErr(er?.response?.data?.error?.message || 'Failed to create');
    } finally { setBusy(false); }
  }

  const setLanguage = (code, on) => setForm({ ...form, languages: { ...form.languages, [code]: on } });

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>New consent screen</DialogTitle>
          <DialogDescription>A draft screen for one widget type. Translations and publishing happen in the Consent manager.</DialogDescription>
        </DialogHeader>
        <form id="screen-create-form" onSubmit={onSubmit} className="grid grid-cols-2 gap-4">
          <Field label="Application" htmlFor="screen-create-app" className="col-span-2">
            <select id="screen-create-app" className={SELECT_CLASS} value={form.application_id}
              onChange={(e) => setForm({ ...form, application_id: e.target.value })}>
              {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Name (English) *" htmlFor="screen-create-name" className="col-span-2">
            <Input id="screen-create-name" value={form.name} required
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Widget type" htmlFor="screen-create-widget">
            <select id="screen-create-widget" className={SELECT_CLASS} value={form.widget_type}
              onChange={(e) => setForm({ ...form, widget_type: e.target.value })}>
              {WIDGETS.map((w) => <option key={w} value={w}>{widgetLabel(w)}</option>)}
            </select>
          </Field>
          <Field label="Accent colour" htmlFor="screen-create-accent">
            <div className="flex h-9 items-center gap-2">
              {ACCENT_PRESETS.map((hex) => (
                <button type="button" key={hex} onClick={() => setForm({ ...form, accent_hex: hex })}
                  title={hex} aria-label={hex} aria-pressed={form.accent_hex === hex}
                  className={cn('size-6 border-2', form.accent_hex === hex ? 'border-foreground' : 'border-border')}
                  style={{ background: hex }} />
              ))}
              <Input id="screen-create-accent" className="w-[100px] font-mono text-xs" value={form.accent_hex}
                onChange={(e) => setForm({ ...form, accent_hex: e.target.value })}
                pattern="#[0-9a-fA-F]{6}" title="6-digit hex, e.g. #e05a00" />
            </div>
          </Field>
          <Field label="Languages" className="col-span-2">
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-1.5"><input type="checkbox" className="accent-primary" checked disabled /> English (required)</label>
              <label className="flex items-center gap-1.5" lang="hi"><input type="checkbox" className="accent-primary" checked={form.languages.hi} onChange={(e) => setLanguage('hi', e.target.checked)} /> हिन्दी</label>
              <label className="flex items-center gap-1.5" lang="bn"><input type="checkbox" className="accent-primary" checked={form.languages.bn} onChange={(e) => setLanguage('bn', e.target.checked)} /> বাংলা</label>
            </div>
          </Field>
          <Field label="Purpose blocks" className="col-span-2">
            <div className="flex flex-wrap gap-1.5">
              {purposes.length === 0 && <span className="text-sm text-muted-foreground">No purposes for this application. Create one first.</span>}
              {purposes.map((p) => {
                const active = !!form.blocks.find((b) => b.purpose_key === p.key);
                const hasNotice = !!noticeByPurpose[p.key];
                return (
                  <button type="button" key={p.key} onClick={() => toggleBlock(p)} aria-pressed={active}
                    title={hasNotice ? `notice ${noticeByPurpose[p.key].code}` : 'no notice yet — publish will be blocked by lint'}
                    className={cn('inline-flex h-7 items-center border px-2 text-sm text-foreground state-layer',
                      active ? 'border-primary bg-primary/10' : 'border-input bg-card')}>
                    {decodeDisplayText(p.title || p.key)}{hasNotice ? '' : ' ⚠'}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              ⚠ marks a purpose with no notice. The draft still saves; publish is blocked until every purpose has one.
            </p>
          </Field>
          {err && <p role="alert" className="col-span-2 text-sm text-critical">{err}</p>}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button form="screen-create-form" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create draft'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
