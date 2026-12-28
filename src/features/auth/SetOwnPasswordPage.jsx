import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { changeMyPassword, fetchMe, logout } from '../../api/auth.api.js';
import { setSession, clearSession } from '../../app/store.js';
import { passwordAllowed } from '../../lib/passwordRules.js';
import { Button } from '@/components/primitives/button.jsx';
import { AuthPage } from './AuthLayout.jsx';
import { FieldLabel, FormError, PasswordField, PasswordChecklist } from './authFields.jsx';

// Shown at first sign-in (and after an admin resets the password): the user
// is signed in with a password their admin chose, and must pick their own
// before they can use the app. RequireAuth shows this page instead of the app.
export function SetOwnPasswordPage() {
  const user = useSelector((s) => s.auth.user);
  const refreshToken = useSelector((s) => s.auth.refreshToken);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const mismatch = confirm.length > 0 && confirm !== password;
  const canSubmit = passwordAllowed(password) && confirm === password && !busy;

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const tokens = await changeMyPassword({ newPassword: password });
      // New tokens without the "must change password" mark.
      dispatch(setSession({ access_token: tokens.access_token, refresh_token: tokens.refresh_token }));
      const me = await fetchMe();
      // The user record now says the password is theirs, so RequireAuth shows
      // the app in place of this page (at "/", which opens the home page).
      dispatch(setSession({ user: me.user, organization: me.organization }));
    } catch (err) {
      const body = err?.response?.data?.error;
      setError(body?.details?.length ? body.details.map((d) => d.message).join(', ') : body?.message || 'Could not save your password');
    } finally {
      setBusy(false);
    }
  }

  async function onSignOut() {
    try { await logout({ refreshToken }); } catch { /* signing out locally is enough */ }
    dispatch(clearSession());
    navigate('/login', { replace: true });
  }

  return (
    <AuthPage themeToggle={false}>
      <h1 className="mt-8 text-xl font-semibold text-foreground">Set your own password</h1>
      <p className="mt-1 text-pretty text-base text-muted-foreground">
        Welcome{user?.name ? `, ${user.name}` : ''}. Your admin chose the password you signed in with.
        Choose a new one that only you know to continue.
      </p>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <div>
          <FieldLabel htmlFor="own-new-password">New password</FieldLabel>
          <PasswordField id="own-new-password" value={password} autoComplete="new-password"
            onChange={(e) => { setPassword(e.target.value); setError(''); }}
            visible={visible} onToggle={() => setVisible((v) => !v)} invalid={!!error} />
        </div>
        <div>
          <FieldLabel htmlFor="own-confirm-password">Confirm new password</FieldLabel>
          <PasswordField id="own-confirm-password" value={confirm} autoComplete="new-password"
            onChange={(e) => { setConfirm(e.target.value); setError(''); }}
            visible={visible} onToggle={() => setVisible((v) => !v)} invalid={mismatch} />
        </div>
        <PasswordChecklist password={password} confirm={confirm} stacked />
        <FormError>{error}</FormError>
        <Button type="submit" className="w-full" disabled={!canSubmit}>
          {busy ? 'Saving…' : 'Save and continue'}
        </Button>
      </form>
      <div className="mt-4 border-t border-border pt-4">
        <Button type="button" variant="ghost" size="sm" className="-ml-2.5 text-muted-foreground" onClick={onSignOut}>
          Sign out
        </Button>
      </div>
    </AuthPage>
  );
}
