import React, { useEffect, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Building2, Lock, Mail } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { UnsavedChangesDialog } from '@/components/layout/SaveBar.jsx';
import { Avatar, AvatarFallback } from '@/components/primitives/avatar.jsx';
import { Badge } from '@/components/primitives/badge.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard.js';
import { updateMyProfile, changeMyPassword } from '@/api/auth.api.js';
import { setSession } from '@/app/store.js';
import { initials, assignmentName } from '@/lib/userDisplay.js';
import { passwordAllowed } from '@/lib/passwordRules.js';
import { cn } from '@/lib/utils.js';
import { PasswordChecklist, PasswordInput } from '../settings/passwordFields.jsx';
import {
  CONTROL_CLASS, FILL_SETTINGS_REGION_CLASS, FieldHint, FieldLabel, FormError, INVALID_CONTROL_CLASS
} from '../settings/settingsUi.jsx';
import { serverErrorText } from '@/lib/errorCopy.js';

// "My profile" — opened from the name in the header, shown in the settings
// frame. Every signed-in user can change their own name and password here.
// Email, organization and roles are shown read-only: roles are changed by an
// Organization Admin (Settings → Users), and the sign-in email cannot change.
export function ProfilePage() {
  usePageMeta({ title: 'My profile', crumb: 'Your name and password' });

  return (
    <div className={cn('flex flex-col', FILL_SETTINGS_REGION_CLASS)}>
      <ProfileHeader />
      <AccountForm />
    </div>
  );
}

// "Application Admin · Electronics market" — a role tied to one application
// names it; Organization Admin and DPO cover the whole organization.
function useRoleDescriptions(roles = []) {
  const appList = useSelector((state) => state.session.appList);
  return roles.map((assignment) => {
    const name = assignmentName(assignment);
    if (!assignment.application_id) return name;
    const application = appList.find((app) => app.id === assignment.application_id);
    return application ? `${name} · ${application.name}` : name;
  });
}

// ---------------------------------------------------------------------------
// Who you are, at a glance.
function ProfileHeader() {
  const user = useSelector((state) => state.auth.user);
  const organization = useSelector((state) => state.auth.organization);
  const roleDescriptions = useRoleDescriptions(user?.roles);

  return (
    <div className="flex flex-wrap items-start gap-4 border-b border-border pb-6">
      <Avatar className="size-14">
        <AvatarFallback className="bg-primary/10 text-lg font-medium text-foreground">{initials(user?.name || user?.email)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h2 className="truncate text-xl font-semibold text-foreground">{user?.name}</h2>
        <div className="flex min-w-0 items-center gap-1.5 text-base text-muted-foreground">
          <Mail className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{user?.email}</span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {roleDescriptions.map((description, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <Badge key={index} variant="outline">{description}</Badge>
          ))}
          {organization?.name && (
            <Badge variant="neutral">
              <Building2 className="size-3" aria-hidden="true" />
              <span>{organization.name}</span>
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}

function LockedField({ id, label, value, note }) {
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <input id={id} value={value} disabled className={cn(CONTROL_CLASS, 'pr-9')} />
        <Lock className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      </div>
      {note && <FieldHint>{note}</FieldHint>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The form: your name, and (only when you ask for it) a new password.
// One "Save changes" button saves whatever changed.
const EMPTY_PASSWORDS = { next: '', confirm: '' };

function AccountForm() {
  const user = useSelector((state) => state.auth.user);
  const organization = useSelector((state) => state.auth.organization);
  const dispatch = useDispatch();

  const [name, setName] = useState(user?.name || '');
  // Until the name is edited, it follows the signed-in user: opening /profile
  // directly mounts the form before the session's user arrives, and this
  // fills it in then (no request of its own).
  const nameEditedRef = useRef(false);
  useEffect(() => {
    if (!nameEditedRef.current) setName(user?.name || '');
  }, [user?.name]);

  // The password fields stay hidden until "Change password" is clicked.
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
  const [passwordVisible, setPasswordVisible] = useState(false);
  // What the server said about the new password (e.g. "same as current").
  const [passwordError, setPasswordError] = useState('');
  const [saving, setSaving] = useState(false);

  // Name
  const trimmedName = name.trim();
  const nameChanged = trimmedName !== (user?.name || '');
  const nameBlank = name.length > 0 && trimmedName.length === 0;
  const nameOk = trimmedName.length > 0;

  // Password: the same two rules as the server (services/passwords.js), plus the match.
  const passwordsMatch = passwords.confirm.length > 0 && passwords.confirm === passwords.next;
  const passwordsMismatch = passwords.confirm.length > 0 && passwords.confirm !== passwords.next;
  const passwordOk = passwordAllowed(passwords.next) && passwordsMatch;

  const hasChanges = nameChanged || changingPassword;
  const canSave = hasChanges && nameOk && (!changingPassword || passwordOk) && !saving;
  const guard = useUnsavedChangesGuard(hasChanges);

  function editName(value) {
    nameEditedRef.current = true;
    setName(value);
  }

  function closePasswordSection() {
    setChangingPassword(false);
    setPasswords(EMPTY_PASSWORDS);
    setPasswordVisible(false);
    setPasswordError('');
  }

  function cancelAll() {
    nameEditedRef.current = false;
    setName(user?.name || '');
    closePasswordSection();
  }

  function updatePassword(field) {
    return (event) => {
      setPasswords({ ...passwords, [field]: event.target.value });
      setPasswordError('');
    };
  }

  async function onSave(event) {
    event.preventDefault();
    setSaving(true);
    const saved = [];
    try {
      // 1. The name, if it changed.
      if (nameChanged) {
        try {
          const { user: updatedUser } = await updateMyProfile({ name: trimmedName });
          // The header reads the name from the store, so it updates at once.
          dispatch(setSession({ user: updatedUser }));
          nameEditedRef.current = false;
          setName(updatedUser.name);
          saved.push('name');
        } catch (error) {
          toast.error(serverErrorText(error, 'Could not save your name'));
          return; // Stop here: the password is not changed either.
        }
      }

      // 2. The password, if the section is open.
      if (changingPassword) {
        try {
          const tokens = await changeMyPassword({ newPassword: passwords.next });
          // The server signed out every device, then sent this one new tokens.
          dispatch(setSession({ access_token: tokens.access_token, refresh_token: tokens.refresh_token }));
          closePasswordSection();
          saved.push('password');
        } catch (error) {
          // Leave the section open with what was typed, so it can be fixed.
          setPasswordError(serverErrorText(error, 'Could not update your password'));
        }
      }

      if (saved.length === 2) toast('Your name and password have been updated. Other devices will need to sign in again.');
      else if (saved[0] === 'password') toast('Your password has been updated. Other devices will need to sign in again.');
      else if (saved[0] === 'name') toast('Your name has been updated');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSave} className="flex flex-1 flex-col pt-6">
      <SettingsSection
        title="Personal information"
        description="Your name is how you appear to your team across the workspace."
      >
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <div className="min-w-0 sm:col-span-2">
            <FieldLabel htmlFor="profile-name">Full name</FieldLabel>
            <input id="profile-name" value={name} maxLength={120} autoComplete="name"
              className={cn(CONTROL_CLASS, nameBlank && INVALID_CONTROL_CLASS)}
              aria-invalid={nameBlank || undefined}
              onChange={(event) => editName(event.target.value)} />
            {nameBlank && <FieldHint tone="critical">Your name can&rsquo;t be blank.</FieldHint>}
          </div>
          <LockedField id="profile-email" label="Email" value={user?.email || ''}
            note="You sign in with this email. It can’t be changed." />
          <LockedField id="profile-organization" label="Organization" value={organization?.name || ''}
            note="Your roles are managed by an Organization Admin." />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Password"
        description="After a change you stay signed in here; any other device you use will have to sign in again."
        className="mt-10"
      >
        <div className="flex max-w-2xl flex-col gap-4">
          {!changingPassword ? (
            // Closed: a masked placeholder and a button to open the fields.
            <div className="flex flex-wrap items-center justify-between gap-3 border border-border px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="text-lg leading-none text-muted-foreground" aria-label="Password hidden">••••••••••</span>
              </div>
              <Button type="button" variant="outline" onClick={() => setChangingPassword(true)}>Change password</Button>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="profile-new-password">New password</FieldLabel>
                  <PasswordInput id="profile-new-password" value={passwords.next} onChange={updatePassword('next')}
                    visible={passwordVisible} onToggle={() => setPasswordVisible((visible) => !visible)} invalid={Boolean(passwordError)} />
                </div>
                <div>
                  <FieldLabel htmlFor="profile-confirm-password">Confirm new password</FieldLabel>
                  <PasswordInput id="profile-confirm-password" value={passwords.confirm} onChange={updatePassword('confirm')}
                    visible={passwordVisible} onToggle={() => setPasswordVisible((visible) => !visible)} invalid={passwordsMismatch} />
                </div>
              </div>

              <FormError>{passwordError}</FormError>

              <PasswordChecklist password={passwords.next} confirm={passwords.confirm} />

              <div>
                <Button type="button" variant="link" className="text-muted-foreground hover:text-foreground" onClick={closePasswordSection}>
                  Keep my current password
                </Button>
              </div>
            </>
          )}
        </div>
      </SettingsSection>

      {/* Keeps the last field clear of the bar when the form is taller than the region. */}
      <div aria-hidden="true" className="h-8 shrink-0" />
      {/* The one action bar for the whole form, docked at the bottom of the
          settings region. It looks like the shared SaveBar but stays in
          place, so Save can show that nothing needs saving yet (disabled)
          and Cancel can put everything back. */}
      <div
        data-slot="save-bar"
        className="sticky bottom-0 z-10 -mx-8 -mb-6 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-border bg-card px-8 py-3"
      >
        {hasChanges && <p className="mr-auto min-w-0 text-sm text-foreground" role="status">You have unsaved changes</p>}
        <Button type="button" variant="outline" disabled={!hasChanges || saving} onClick={cancelAll}>
          Cancel
        </Button>
        <Button type="submit" disabled={!canSave} aria-busy={saving || undefined}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
      <UnsavedChangesDialog blocker={guard.blocker} />
    </form>
  );
}
