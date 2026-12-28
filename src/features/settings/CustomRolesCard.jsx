import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/primitives/dialog.jsx';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle
} from '@/components/primitives/alert-dialog.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import * as rolesApi from '@/api/roles.api.js';
import { cn } from '@/lib/utils.js';
import { PermissionChecklist } from './RoleAccess.jsx';
import { CONTROL_CLASS, DialogBody, FieldLabel, FormError, RowButton, SCROLLING_DIALOG_CLASS } from './settingsUi.jsx';
import { serverErrorText } from '@/lib/errorCopy.js';

// Settings → Users & roles → Custom roles (access control redesign,
// 2026-11-12, simplified the same day): a plain list — each role's name, what
// it can do, and how many people have it — and "New role": a name and a
// checklist. Whether a role covers one application or the whole organization
// is chosen when it is given to someone. Only someone who may change roles
// (the Organization Admin) can make, edit or delete one; a role people still
// have cannot be deleted.

function peopleCount(count) {
  return count === 1 ? '1 person' : `${count} people`;
}

/**
 * @param {object[]} catalogue  the permission list from GET /roles
 * @param {object[]} roles      this organization's custom roles
 * @param {boolean} canManage   may create, edit and delete them
 * @param {() => void} onChanged reload after a change
 */
export function CustomRolesCard({ catalogue, roles, canManage, onChanged }) {
  // 'edit' (target: null for a new role) or 'delete'.
  const [dialog, setDialog] = useState(null);
  const [target, setTarget] = useState(null);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const labelOf = (key) => catalogue.find((permission) => permission.key === key)?.label || key;

  function openEditor(role) {
    setTarget(role);
    setName(role?.name || '');
    setSelected(new Set(role?.permissions || []));
    setFormError('');
    setDialog('edit');
  }

  function openDelete(role) {
    setTarget(role);
    setFormError('');
    setDialog('delete');
  }

  function close() {
    setDialog(null);
    setTarget(null);
  }

  function toggle(key) {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelected(next);
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    // In the list's order, so the request reads like the page.
    const permissions = catalogue.map((permission) => permission.key).filter((key) => selected.has(key));
    try {
      if (target) {
        await rolesApi.updateRole(target.id, { name: name.trim(), permissions });
        toast(`"${name.trim()}" saved`);
      } else {
        await rolesApi.createRole({ name: name.trim(), permissions });
        toast(`Role "${name.trim()}" created`);
      }
      close();
      await onChanged();
    } catch (error) {
      setFormError(serverErrorText(error, 'Could not save the role'));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setFormError('');
    try {
      await rolesApi.deleteRole(target.id);
      toast(`Role "${target.name}" deleted`);
      close();
      await onChanged();
    } catch (error) {
      setFormError(serverErrorText(error, 'Could not delete the role'));
    } finally {
      setBusy(false);
    }
  }

  const canSave = name.trim() && selected.size > 0 && !busy;

  return (
    <div data-custom-roles className="mt-8">
      <SettingsSection
        title="Custom roles"
        description="For when the built-in roles do not fit"
      >
        <div className="border border-border">
          <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
            <span className="text-sm text-muted-foreground tabular-nums">{roles.length === 1 ? '1 role' : `${roles.length} roles`}</span>
            {canManage && (
              <Button type="button" size="sm" variant="outline" onClick={() => openEditor(null)}>
                <Plus aria-hidden="true" />
                New role
              </Button>
            )}
          </div>
          {roles.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">
              No custom roles yet.{canManage ? ' Use New role to make one: give it a name and tick what it can do.' : ''}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {roles.map((role) => (
                <li key={role.id} data-role-card className="flex flex-wrap items-start gap-x-4 gap-y-2 px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-medium text-foreground">{role.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{peopleCount(role.users_count)}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Can: {role.permissions.map(labelOf).join(', ')}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex gap-1.5">
                      <RowButton onClick={() => openEditor(role)}>Edit</RowButton>
                      <RowButton onClick={() => openDelete(role)}>Delete</RowButton>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <Dialog open={dialog === 'edit'} onOpenChange={(open) => { if (!open) close(); }}>
          <DialogContent className={cn(SCROLLING_DIALOG_CLASS, 'sm:max-w-[640px]')}>
            <DialogHeader>
              <DialogTitle>{target ? 'Edit role' : 'New role'}</DialogTitle>
              <DialogDescription>A name and what people with it may change.</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <form id="custom-role-form" onSubmit={save} className="flex flex-col gap-4">
                <div>
                  <FieldLabel htmlFor="custom-role-name">Role name</FieldLabel>
                  <input id="custom-role-name" className={CONTROL_CLASS} value={name} maxLength={60}
                    placeholder="e.g. Consent desk" onChange={(event) => setName(event.target.value)} />
                </div>
                <div>
                  <div className="text-sm font-medium text-foreground">What can people with this role do?</div>
                  <p className="mb-3 mt-0.5 text-sm text-muted-foreground">Everyone can look at every page. Tick what they may also change.</p>
                  <PermissionChecklist catalogue={catalogue} selected={selected} onToggle={toggle} idPrefix="custom-role" />
                </div>
                {target && target.users_count > 0 && (
                  <p className="text-sm text-muted-foreground">Changes apply at once to the {peopleCount(target.users_count)} with this role.</p>
                )}
                <FormError>{formError}</FormError>
              </form>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" form="custom-role-form" disabled={!canSave}>
                {busy ? 'Saving…' : target ? 'Save role' : 'Create role'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={dialog === 'delete' && Boolean(target)} onOpenChange={(open) => { if (!open) close(); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete role</AlertDialogTitle>
              <AlertDialogDescription>
                Delete the role <strong className="font-medium text-foreground">{target?.name}</strong>? This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <FormError>{formError}</FormError>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              {/* A plain button: it stays open to show why a delete was refused. */}
              <Button type="button" variant="destructive" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete role'}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SettingsSection>
    </div>
  );
}
