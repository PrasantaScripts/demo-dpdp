import React, { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { registerOrganization } from '../../api/setup.api.js';
import { passwordAllowed } from '../../lib/passwordRules.js';
import { Button } from '@/components/primitives/button.jsx';
import { AuthPage } from '../auth/AuthLayout.jsx';
import {
  FIELD_CLASS, FieldLabel, FormError, PasswordField, PasswordChecklist
} from '../auth/authFields.jsx';

// First-run setup (2026-11-12): shown only while the app has no organization.
// The person setting it up registers the organization and becomes its first
// Organization Admin. It can be done once; then everyone signs in. After
// registering, the sign-in page opens with their email filled in.

const ALREADY_REGISTERED = 'This app is already registered';

function errorText(error) {
  const body = error?.response?.data?.error;
  if (!body) return 'Could not register. Check your connection and try again.';
  if (body.details?.length) return body.details.map((detail) => detail.message).join(', ');
  return body.message || 'Could not register.';
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { markRegistered } = useOutletContext() || {};
  const [form, setForm] = useState({ organization: '', fiduciary: '', name: '', email: '', password: '', confirm: '' });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });
  const mismatch = form.confirm.length > 0 && form.confirm !== form.password;
  const canSubmit = form.organization.trim().length >= 2 && form.name.trim() && form.email.trim()
    && passwordAllowed(form.password) && form.confirm === form.password && !busy;

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    const email = form.email.trim();
    try {
      await registerOrganization({
        organization_name: form.organization.trim(),
        fiduciary_name: form.fiduciary.trim(),
        admin: { name: form.name.trim(), email, password: form.password }
      });
      markRegistered?.();
      navigate('/login', {
        replace: true,
        state: { email, notice: `${form.organization.trim()} is registered. Sign in with the admin account you just created.` }
      });
    } catch (err) {
      // Someone else finished setting it up first.
      if (err?.response?.data?.error?.message === ALREADY_REGISTERED) {
        markRegistered?.();
        navigate('/login', { replace: true, state: { notice: `${ALREADY_REGISTERED}. Sign in instead.` } });
        return;
      }
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <AuthPage width="max-w-[560px]">
      <p className="mt-8 text-sm text-muted-foreground">First-time setup</p>
      <h1 className="mt-1 text-xl font-semibold text-foreground">Set up your organization</h1>
      <p className="mt-1 text-pretty text-base text-muted-foreground">
        Register your organization and its first admin. This is done once; after that everyone signs in.
      </p>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="setup-organization">Organization name</FieldLabel>
            <input id="setup-organization" className={FIELD_CLASS} value={form.organization} maxLength={120}
              placeholder="e.g. Acme Retail" autoFocus onChange={set('organization')} />
          </div>
          <div>
            <FieldLabel htmlFor="setup-fiduciary">Legal name (Data Fiduciary)</FieldLabel>
            <input id="setup-fiduciary" className={FIELD_CLASS} value={form.fiduciary} maxLength={200}
              placeholder="e.g. Acme Retail Pvt Ltd" onChange={set('fiduciary')} />
          </div>
        </div>

        <div className="grid gap-4 border-t border-border pt-4">
          <h2 className="text-lg font-semibold text-foreground">Your admin account</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="setup-name">Your name</FieldLabel>
              <input id="setup-name" className={FIELD_CLASS} value={form.name} maxLength={120} onChange={set('name')} />
            </div>
            <div>
              <FieldLabel htmlFor="setup-email">Work email</FieldLabel>
              <input id="setup-email" type="email" className={FIELD_CLASS} value={form.email} autoComplete="username"
                placeholder="name@company.com" onChange={set('email')} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="setup-password">Password</FieldLabel>
              <PasswordField id="setup-password" value={form.password} autoComplete="new-password" onChange={set('password')}
                visible={passwordVisible} onToggle={() => setPasswordVisible((v) => !v)} />
            </div>
            <div>
              <FieldLabel htmlFor="setup-confirm">Confirm password</FieldLabel>
              <PasswordField id="setup-confirm" value={form.confirm} autoComplete="new-password" onChange={set('confirm')}
                visible={passwordVisible} onToggle={() => setPasswordVisible((v) => !v)} invalid={mismatch} />
            </div>
          </div>
          <PasswordChecklist password={form.password} confirm={form.confirm} />
          {mismatch && <p className="text-xs text-critical">The passwords do not match</p>}
        </div>

        <FormError>{error}</FormError>
        <Button type="submit" className="w-full" disabled={!canSubmit}>
          {busy ? 'Registering…' : 'Register organization'}
        </Button>
      </form>
    </AuthPage>
  );
}
