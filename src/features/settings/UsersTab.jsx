import React, { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Copy, KeyRound, UserCog, UserPlus, Wand2 } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { DataTable } from '@/components/data-table/index.js';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { ToneBadge } from '@/components/display/ToneBadge.jsx';
import { Badge } from '@/components/primitives/badge.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/primitives/dialog.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import { generatePassword, passwordAllowed } from '@/lib/passwordRules.js';
import { buildLoginDetails, signInUrl } from '@/lib/loginDetails.js';
import { roleName, assignmentName } from '@/lib/userDisplay.js';
import { hasPermission, defaultPermissionsOfRole } from '@/lib/permissions.js';
import * as usersApi from '@/api/applications.api.js';
import * as rolesApi from '@/api/roles.api.js';
import { RoleAccess } from './RoleAccess.jsx';
import { ROLE_DESCRIPTIONS, withArticle } from './accessCatalogue.js';
import { CustomRolesCard } from './CustomRolesCard.jsx';
import { PasswordChecklist, PasswordInput } from './passwordFields.jsx';
import { cn } from '@/lib/utils.js';
import {
  CHECKBOX_CLASS, CONTROL_CLASS, CountNote, DialogBody, FieldHint, FieldLabel, FormError, SCROLLING_DIALOG_CLASS,
  SELECT_CLASS, TableFrame
} from './settingsUi.jsx';
import { serverErrorText } from '@/lib/errorCopy.js';

// Settings → Users & roles.
// An admin adds people by hand with a first password, then copies their login
// details and sends them (there is no email). By default the person must
// choose their own password at first sign-in; the admin can untick that.
// "Reset password" does the same for an existing user. Replaced the invite
// link, 2026-11-11.
//
// Access control (2026-11-12): choosing a role shows, in plain words, what it
// can do. The Organization Admin can give that one person extra permissions
// ("Give extra permissions"), and change someone's role and extras later
// ("Edit access"). Custom roles are made in the section below and offered in
// the role list; whether one covers an application or the whole organization
// is chosen per person ("Applies to").

const ROLES = ['OrgAdmin', 'DPO', 'AppAdmin', 'SecondaryAppAdmin', 'SupportAgent'];
// Roles that cover the whole organization, so they have no application.
const ORG_ROLES = new Set(['OrgAdmin', 'DPO']);
// A custom role in the role list: "custom:<id>".
const CUSTOM_PREFIX = 'custom:';
const isCustomChoice = (choice) => choice.startsWith(CUSTOM_PREFIX);

// requirePasswordChange: the "set their own password" checkbox, ticked by
// default. Unticked, the user may keep the admin's password.
// role: a built-in role id, or "custom:<id>". application_id: '' for a custom
// role means the whole organization. extras: extra permission keys.
const EMPTY_FORM = { name: '', email: '', role: 'AppAdmin', application_id: '', password: '', requirePasswordChange: true, extras: [] };

// The role assignment the form describes, as the API takes it.
function assignmentFromForm(form) {
  if (isCustomChoice(form.role)) {
    return { role: 'Custom', custom_role_id: form.role.slice(CUSTOM_PREFIX.length), application_id: form.application_id || null };
  }
  return { role: form.role, application_id: ORG_ROLES.has(form.role) ? null : form.application_id };
}

// Covers the whole organization: Org Admin, DPO, or a custom role without an application.
function isOrgWide(assignment) {
  return ORG_ROLES.has(assignment.role) || (assignment.role === 'Custom' && !assignment.application_id);
}

// "Ask them to set their own password at …": ticked by default. Unticking
// means the admin will keep knowing this user's password.
function RequirePasswordChangeBox({ id, label, checked, onChange }) {
  return (
    <div className="flex items-start gap-2.5">
      <input id={id} type="checkbox" className={CHECKBOX_CLASS} checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <label htmlFor={id} className="cursor-pointer text-sm font-medium text-foreground">{label}</label>
    </div>
  );
}

/** The first password field with its Generate link, checklist and hint. */
function FirstPasswordField({ id, label, value, onChange, visible, onToggle, onGenerate, hint }) {
  return (
    <div>
      <div className="flex items-end justify-between">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Button type="button" variant="link" size="sm" className="mb-1.5 text-sm" onClick={onGenerate}>
          <Wand2 aria-hidden="true" />
          Generate
        </Button>
      </div>
      <PasswordInput id={id} value={value} mono autoComplete="off" onChange={onChange} visible={visible} onToggle={onToggle} />
      <div className="mt-2"><PasswordChecklist password={value} /></div>
      {hint && <FieldHint>{hint}</FieldHint>}
    </div>
  );
}

/**
 * A square icon button for a row action. Its label is the accessible name and
 * the tooltip, so the action reads the same to a screen reader and on hover.
 */
function RowIconButton({ label, icon: Icon, onClick }) {
  return (
    <Button type="button" variant="ghost" size="icon-sm" className="size-7" title={label} onClick={onClick}>
      <Icon aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </Button>
  );
}

function buildColumns({ appName, permissionLabel, canReset, canEditAccess, onReset, onEditAccess }) {
  return [
    { accessorKey: 'name', header: 'Name', size: 128, meta: { hideable: false, wrap: true }, cell: ({ getValue }) => <span className="font-medium">{getValue()}</span> },
    { accessorKey: 'email', header: 'User ID', size: 176, meta: { mono: true }, cell: ({ getValue }) => <span title={getValue()}>{getValue()}</span> },
    {
      accessorKey: 'status', header: 'Status', size: 140,
      meta: { filter: { type: 'multi' }, wrap: true },
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center gap-1 py-1">
          <StatusBadge status={row.original.status} />
          {/* Still using the password an admin chose. */}
          {row.original.must_change_password && <ToneBadge tone="warning" label="First sign-in pending" className="h-auto whitespace-normal py-1" />}
        </div>
      )
    },
    {
      id: 'roles',
      accessorFn: (user) => (user.roles || []).map(assignmentName).join(', '),
      header: 'Roles', size: 150,
      meta: { wrap: true, sortable: false },
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex flex-wrap gap-1 py-1">
            {(user.roles || []).map((assignment, index) => (
              // eslint-disable-next-line react/no-array-index-key
              <Badge key={index} variant="outline" className="h-auto min-h-5 whitespace-normal py-1">
                {assignmentName(assignment)}
                {assignment.application_id && appName(assignment.application_id) ? ` · ${appName(assignment.application_id)}` : ''}
                {assignment.role === 'Custom' && !assignment.application_id ? ' · Whole organization' : ''}
              </Badge>
            ))}
            {(user.extra_permissions || []).length > 0 && (
              // Extra permissions given to this person only.
              <span data-extras title={user.extra_permissions.map(permissionLabel).join(', ')}>
                <Badge variant="neutral">+{user.extra_permissions.length} extra</Badge>
              </span>
            )}
          </div>
        );
      }
    },
    {
      id: 'actions', header: () => <span className="sr-only">Row actions</span>, size: 70,
      meta: { label: 'Row actions', sortable: false, hideable: false, searchable: false, align: 'right' },
      cell: ({ row }) => {
        const user = row.original;
        const showReset = canReset(user);
        const showAccess = canEditAccess(user);
        if (!showReset && !showAccess) return null;
        return (
          <div className="flex justify-end gap-1">
            {showReset && (
              <RowIconButton label={user.status === 'invited' ? 'Set password' : 'Reset password'} icon={KeyRound} onClick={() => onReset(user)} />
            )}
            {showAccess && <RowIconButton label="Edit access" icon={UserCog} onClick={() => onEditAccess(user)} />}
          </div>
        );
      }
    }
  ];
}

export function UsersTab() {
  const me = useSelector((state) => state.auth.user);
  const myRoles = me?.roles || [];
  const iAmOrgAdmin = myRoles.some((assignment) => assignment.role === 'OrgAdmin');
  const iCanManage = hasPermission(me, 'users_manage');
  // "Change someone's role or permissions": extras, Edit access, custom roles.
  const iCanGiveAccess = hasPermission(me, 'roles_manage');
  const iAmOrgWide = myRoles.some(isOrgWide);
  const myApplicationIds = new Set(myRoles.filter((assignment) => assignment.application_id).map((assignment) => String(assignment.application_id)));

  const [users, setUsers] = useState([]);
  const [apps, setApps] = useState([]);
  // The permission list and custom roles (GET /roles).
  const [catalogue, setCatalogue] = useState([]);
  const [customRoles, setCustomRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Which dialog is open: 'add', 'reset' or 'access' (for target), or null.
  const [dialog, setDialog] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  // After saving: the login details to copy, shown once. { kind, name, text, mustChange }
  const [result, setResult] = useState(null);

  async function refresh() {
    try {
      // The skeleton only on the first load; a reload after a change keeps
      // the table (and any open dialog) in place.
      setLoading(users.length === 0);
      setLoadError('');
      const [userRows, applications, roleList] = await Promise.all([
        usersApi.listUsers(),
        usersApi.listApplications(),
        // Without it the page still works: just no ticks and no custom roles.
        rolesApi.listRoles().catch(() => ({ permissions: [], roles: [] }))
      ]);
      setUsers(userRows);
      setApps(applications.data || []);
      setCatalogue(roleList.permissions || []);
      setCustomRoles(roleList.roles || []);
    } catch {
      setLoadError('Failed to load users');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, []);

  const appName = (id) => apps.find((application) => String(application.id) === String(id))?.name;
  const permissionLabel = (key) => catalogue.find((permission) => permission.key === key)?.label || key;
  const roleOptions = ROLES.filter((role) => iAmOrgAdmin || !ORG_ROLES.has(role));

  // What the chosen role can do by itself.
  function permissionsOfChoice(choice) {
    if (isCustomChoice(choice)) {
      const customRole = customRoles.find((role) => role.id === choice.slice(CUSTOM_PREFIX.length));
      return new Set(customRole?.permissions || []);
    }
    return new Set(defaultPermissionsOfRole(choice));
  }
  const fromRole = permissionsOfChoice(form.role);
  // The extras still worth sending: not already part of the role.
  const extrasToSend = catalogue.map((permission) => permission.key)
    .filter((key) => form.extras.includes(key) && !fromRole.has(key));

  // Mirrors the server's rule: never yourself; only an Org Admin may reset
  // someone who covers the whole organization; otherwise only within
  // applications you manage.
  function canReset(user) {
    if (!iCanManage || String(user.id) === String(me?.id)) return false;
    if (iAmOrgAdmin) return true;
    return (user.roles || []).every((assignment) => !isOrgWide(assignment) && (iAmOrgWide || myApplicationIds.has(String(assignment.application_id))));
  }

  // Edit access (role and extras): someone who may change roles, for anyone but themselves.
  function canEditAccess(user) {
    return iCanGiveAccess && String(user.id) !== String(me?.id);
  }

  // Choosing another role keeps the ticked extras; those the new role has
  // anyway simply show as part of it.
  function chooseRole(choice) {
    let applicationId = form.application_id;
    if (isCustomChoice(choice)) {
      // Whole organization by default for an Org Admin; otherwise an application.
      if (!isCustomChoice(form.role)) applicationId = iAmOrgAdmin ? '' : (apps[0]?.id || '');
    } else if (!applicationId) {
      applicationId = apps[0]?.id || '';
    }
    setForm({ ...form, role: choice, application_id: applicationId });
  }

  function toggleExtra(key) {
    const extras = form.extras.includes(key) ? form.extras.filter((existing) => existing !== key) : [...form.extras, key];
    setForm({ ...form, extras });
  }

  function openAdd() {
    setForm({ ...EMPTY_FORM, application_id: apps[0]?.id || '' });
    setPasswordVisible(false);
    setFormError('');
    setResult(null);
    setDialog('add');
  }

  function openAccess(user) {
    const assignment = user.roles?.[0] || { role: 'SupportAgent', application_id: null };
    const role = assignment.role === 'Custom' ? `${CUSTOM_PREFIX}${assignment.custom_role_id}` : assignment.role;
    const applicationId = assignment.application_id || (assignment.role === 'Custom' ? '' : apps[0]?.id || '');
    setResetTarget(user);
    setForm({ ...EMPTY_FORM, role, application_id: applicationId, extras: [...(user.extra_permissions || [])] });
    setFormError('');
    setResult(null);
    setDialog('access');
  }

  function openReset(user) {
    setResetTarget(user);
    setForm({ ...EMPTY_FORM });
    setPasswordVisible(false);
    setFormError('');
    setResult(null);
    setDialog('reset');
  }

  // Closing forgets the password: it is shown only once.
  function closeDialog() {
    setDialog(null);
    setResetTarget(null);
    setResult(null);
    setForm(EMPTY_FORM);
  }

  function generate() {
    setForm({ ...form, password: generatePassword() });
    // Show it, so the admin can read what will be sent.
    setPasswordVisible(true);
  }

  async function onCreate(event) {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const email = form.email.trim();
      await usersApi.createUser({
        name: form.name.trim(),
        email,
        password: form.password,
        require_password_change: form.requirePasswordChange,
        roles: [assignmentFromForm(form)],
        extra_permissions: iCanGiveAccess ? extrasToSend : []
      });
      setResult({
        kind: 'new',
        name: form.name.trim(),
        mustChange: form.requirePasswordChange,
        text: buildLoginDetails({
          kind: 'new', email, password: form.password, signInUrl: signInUrl(), mustChange: form.requirePasswordChange
        })
      });
      await refresh();
    } catch (error) {
      setFormError(serverErrorText(error, 'Could not add the user'));
    } finally {
      setBusy(false);
    }
  }

  async function onSaveAccess(event) {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      // Only the first role is edited here; any others the person has stay.
      const otherRoles = (resetTarget.roles || []).slice(1);
      await usersApi.changeUserRoles(resetTarget.id, {
        roles: [assignmentFromForm(form), ...otherRoles],
        extra_permissions: extrasToSend
      });
      toast(`Access updated for ${resetTarget.name}`);
      closeDialog();
      await refresh();
    } catch (error) {
      setFormError(serverErrorText(error, 'Could not update the access'));
    } finally {
      setBusy(false);
    }
  }

  async function onReset(event) {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      await usersApi.resetUserPassword(resetTarget.id, {
        password: form.password,
        require_password_change: form.requirePasswordChange
      });
      setResult({
        kind: 'reset',
        name: resetTarget.name,
        mustChange: form.requirePasswordChange,
        text: buildLoginDetails({
          kind: 'reset', email: resetTarget.email, password: form.password, signInUrl: signInUrl(), mustChange: form.requirePasswordChange
        })
      });
      await refresh();
    } catch (error) {
      setFormError(serverErrorText(error, 'Could not reset the password'));
    } finally {
      setBusy(false);
    }
  }

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(result.text);
      toast('Login details copied');
    } catch {
      toast.error('Could not copy. Select the text and copy it yourself.');
    }
  }

  const columns = useMemo(
    () => buildColumns({ appName, permissionLabel, canReset, canEditAccess, onReset: openReset, onEditAccess: openAccess }),
    // The cells read the latest apps, catalogue and signed-in user.
    [apps, catalogue, me, iCanManage, iCanGiveAccess]
  );

  // A custom role may cover the whole organization (no application).
  const scopeChosen = ORG_ROLES.has(form.role) || isCustomChoice(form.role) || form.application_id;
  const canCreate = form.name.trim() && form.email.trim() && passwordAllowed(form.password) && scopeChosen && !busy;

  // The chosen role's readable name and one-line description.
  const chosenCustomRole = isCustomChoice(form.role)
    ? customRoles.find((role) => role.id === form.role.slice(CUSTOM_PREFIX.length))
    : null;
  const chosenRoleName = chosenCustomRole ? chosenCustomRole.name : roleName(form.role);
  const chosenRoleDescription = chosenCustomRole ? null : ROLE_DESCRIPTIONS[form.role];

  // Role and application side by side, and a sentence about the role.
  const roleFields = (idPrefix) => (
    <div className="flex flex-col gap-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor={`${idPrefix}-role`}>Role</FieldLabel>
          <select id={`${idPrefix}-role`} className={SELECT_CLASS} value={form.role} onChange={(event) => chooseRole(event.target.value)}>
            {roleOptions.map((role) => <option key={role} value={role}>{roleName(role)}</option>)}
            {customRoles.length > 0 && (
              <optgroup label="Custom roles">
                {customRoles.map((role) => <option key={role.id} value={`${CUSTOM_PREFIX}${role.id}`}>{role.name}</option>)}
              </optgroup>
            )}
          </select>
        </div>
        {isCustomChoice(form.role) ? (
          <div>
            <FieldLabel htmlFor={`${idPrefix}-scope`}>Applies to</FieldLabel>
            <select id={`${idPrefix}-scope`} className={SELECT_CLASS} value={form.application_id}
              onChange={(event) => setForm({ ...form, application_id: event.target.value })}>
              {iAmOrgAdmin && <option value="">Whole organization</option>}
              {apps.map((application) => <option key={application.id} value={application.id}>{application.name}</option>)}
            </select>
          </div>
        ) : !ORG_ROLES.has(form.role) && (
          <div>
            <FieldLabel htmlFor={`${idPrefix}-application`}>Application</FieldLabel>
            <select id={`${idPrefix}-application`} className={SELECT_CLASS} value={form.application_id}
              onChange={(event) => setForm({ ...form, application_id: event.target.value })}>
              {apps.map((application) => <option key={application.id} value={application.id}>{application.name}</option>)}
            </select>
          </div>
        )}
      </div>
      {chosenRoleDescription && <p className="text-sm text-muted-foreground">{chosenRoleDescription}</p>}
    </div>
  );

  // What they can do, with "Give extra permissions" for someone who may give access.
  const accessBox = (idPrefix) => catalogue.length > 0 && (
    <RoleAccess key={`${idPrefix}-${resetTarget?.id || 'new'}`} catalogue={catalogue}
      heading={`What ${chosenCustomRole ? `"${chosenRoleName}"` : withArticle(chosenRoleName)} can do`}
      fromRole={fromRole} extras={form.extras} onToggleExtra={toggleExtra}
      canGiveExtras={iCanGiveAccess} idPrefix={idPrefix} />
  );

  // What is still missing before "Create user" can be pressed, said next to it.
  const missingForCreate = [];
  if (!form.name.trim()) missingForCreate.push('full name');
  if (!form.email.trim()) missingForCreate.push('email');
  if (!passwordAllowed(form.password)) missingForCreate.push('a first password');
  if (!scopeChosen) missingForCreate.push('an application');

  const canSaveReset = passwordAllowed(form.password) && !busy;

  // --- The dialog's faces ---------------------------------------------------
  let dialogTitle = '';
  let dialogDescription = null;
  let dialogBody = null;
  let dialogFooter = null;
  let isWide = false;

  if (result) {
    dialogTitle = result.kind === 'new' ? 'User added' : 'Password reset';
    dialogDescription = result.kind === 'new'
      ? <><strong className="font-medium text-foreground">{result.name}</strong> has been added. Send them these login details.</>
      : <>The password for <strong className="font-medium text-foreground">{result.name}</strong> has been reset. Send them these login details.</>;
    dialogBody = (
      <div className="flex flex-col gap-3">
        <pre data-login-details className="whitespace-pre-wrap break-all border border-border bg-muted p-3 font-mono text-xs text-foreground">{result.text}</pre>
        <div>
          <Button type="button" onClick={copyDetails}>
            <Copy aria-hidden="true" />
            Copy login details
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          This password is shown only now.{' '}
          {result.mustChange
            ? 'When they sign in, they will be asked to choose their own.'
            : 'They can sign in with this password and keep using it.'}
        </p>
      </div>
    );
    dialogFooter = <Button type="button" variant="outline" onClick={closeDialog}>Done</Button>;
  } else if (dialog === 'add') {
    isWide = true;
    dialogTitle = 'Add user';
    dialogDescription = 'Give them a first password and choose what they can do.';
    dialogBody = (
      <form id="add-user-form" onSubmit={onCreate} className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="add-user-name">Full name</FieldLabel>
            <input id="add-user-name" className={CONTROL_CLASS} value={form.name} maxLength={120}
              placeholder="e.g. Meera Iyer" onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </div>
          <div>
            <FieldLabel htmlFor="add-user-email">User ID (email)</FieldLabel>
            <input id="add-user-email" type="email" className={CONTROL_CLASS} value={form.email} autoComplete="off"
              placeholder="name@company.com" onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </div>
        </div>
        {roleFields('add-user')}
        <FirstPasswordField id="add-user-password" label="First password" value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          visible={passwordVisible} onToggle={() => setPasswordVisible((visible) => !visible)} onGenerate={generate}
          hint="They sign in with their email and this password." />
        <RequirePasswordChangeBox id="add-user-require-change" label="Ask them to set their own password at first sign-in"
          checked={form.requirePasswordChange} onChange={(checked) => setForm({ ...form, requirePasswordChange: checked })} />
        {accessBox('add-user')}
        <FormError>{formError}</FormError>
      </form>
    );
    dialogFooter = (
      <>
        {missingForCreate.length > 0 && !busy && (
          <span className="mr-auto self-center text-sm text-muted-foreground">Still needed: {missingForCreate.join(', ')}</span>
        )}
        <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
        <Button type="submit" form="add-user-form" disabled={!canCreate}>{busy ? 'Creating…' : 'Create user'}</Button>
      </>
    );
  } else if (dialog === 'access' && resetTarget) {
    isWide = true;
    dialogTitle = `Edit access — ${resetTarget.name}`;
    dialogDescription = `${resetTarget.email}. A change applies at once.`;
    dialogBody = (
      <form id="edit-access-form" onSubmit={onSaveAccess} className="flex flex-col gap-4">
        {roleFields('edit-access')}
        {accessBox('edit-access')}
        <FormError>{formError}</FormError>
      </form>
    );
    dialogFooter = (
      <>
        <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
        <Button type="submit" form="edit-access-form" disabled={busy}>{busy ? 'Saving…' : 'Save access'}</Button>
      </>
    );
  } else if (dialog === 'reset' && resetTarget) {
    dialogTitle = 'Reset password';
    dialogDescription = (
      <>
        Choose a new first password for <strong className="font-medium text-foreground">{resetTarget.name}</strong> ({resetTarget.email}).
        {' '}They will be signed out everywhere.
      </>
    );
    dialogBody = (
      <form id="reset-password-form" onSubmit={onReset} className="flex flex-col gap-4">
        <FirstPasswordField id="reset-user-password" label="New first password" value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          visible={passwordVisible} onToggle={() => setPasswordVisible((visible) => !visible)} onGenerate={generate} />
        <RequirePasswordChangeBox id="reset-user-require-change" label="Ask them to set their own password at next sign-in"
          checked={form.requirePasswordChange} onChange={(checked) => setForm({ ...form, requirePasswordChange: checked })} />
        <FormError>{formError}</FormError>
      </form>
    );
    dialogFooter = (
      <>
        <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
        <Button type="submit" form="reset-password-form" disabled={!canSaveReset}>{busy ? 'Saving…' : 'Save new password'}</Button>
      </>
    );
  }

  return (
    <div className="flex flex-col">
      <SettingsSection
        title="Users & roles"
        description={<>People who can sign in, and what each of them can do.<CountNote>{`${users.length} users`}</CountNote></>}
      >
        <TableFrame>
          <DataTable
            id="settings.users"
            ariaLabel="Users"
            columns={columns}
            data={users}
            loading={loading}
            error={loadError || null}
            onRetry={refresh}
            emptyState={{ title: 'No users' }}
            searchFields={['name', 'email', 'roles']}
            searchPlaceholder="Search people"
            primaryAction={iCanManage && (
              <Button size="sm" onClick={openAdd}>
                <UserPlus aria-hidden="true" />
                Add user
              </Button>
            )}
          />
        </TableFrame>
      </SettingsSection>

      {!loadError && catalogue.length > 0 && (
        <CustomRolesCard catalogue={catalogue} roles={customRoles} canManage={iCanGiveAccess} onChanged={refresh} />
      )}

      <Dialog open={dialog !== null} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent className={cn(SCROLLING_DIALOG_CLASS, isWide ? 'sm:max-w-[720px]' : 'sm:max-w-[520px]')}>
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            {dialogDescription && <DialogDescription>{dialogDescription}</DialogDescription>}
          </DialogHeader>
          <DialogBody>{dialogBody}</DialogBody>
          <DialogFooter className="sm:items-center">{dialogFooter}</DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
