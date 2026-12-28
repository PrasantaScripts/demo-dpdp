import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Badge } from '@/components/primitives/badge.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { cn } from '@/lib/utils.js';
import { PERMISSION_DESCRIPTIONS } from './accessCatalogue.js';
import { CHECKBOX_CLASS } from './settingsUi.jsx';

// What someone will be able to do, in plain words (access control redesign,
// 2026-11-12, simplified the same day):
//
//   What a Support Agent can do
//   ✓ Ask for approval            ✓ DSAR requests
//   ✓ Audit log                   ✓ SDK / API keys  extra
//   + Give extra permissions        ← someone who may change roles only
//
// The role's permissions are a read-only list. "Give extra permissions"
// opens checkboxes for what the role does not have yet; ticked ones join the
// list marked "extra" and apply to this person only. Locked permissions
// (organization settings, applications, changing roles) are never offered.
//
// The list: ul[data-can-do] > li[data-permission-item][data-source=role|extra].
// The checkboxes: input[data-permission].

/**
 * @param {object[]} catalogue        [{ key, label, locked }] from GET /roles
 * @param {string} heading            e.g. "What a Support Agent can do"
 * @param {Set<string>} fromRole      what comes with the role
 * @param {string[]} extras           extra keys ticked for this person
 * @param {(key: string) => void} onToggleExtra
 * @param {boolean} canGiveExtras     only someone who may change roles
 * @param {string} idPrefix
 */
export function RoleAccess({ catalogue, heading, fromRole, extras, onToggleExtra, canGiveExtras, idPrefix }) {
  const extraSet = new Set(extras.filter((key) => !fromRole.has(key)));
  // Open from the start when this person already has extras.
  const [showExtras, setShowExtras] = useState(extraSet.size > 0);

  // What the role gives first, then the extras, so ticking one adds it at the end.
  const canDo = [
    ...catalogue.filter((permission) => fromRole.has(permission.key)),
    ...catalogue.filter((permission) => extraSet.has(permission.key))
  ];
  const couldAdd = catalogue.filter((permission) => !permission.locked && !fromRole.has(permission.key));

  return (
    <div className="border border-border bg-muted/50 p-4">
      <div className="text-sm font-medium text-foreground">{heading}</div>
      {canDo.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nothing to change — they can look at every page.</p>
      ) : (
        <ul data-can-do className="mt-2.5 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
          {canDo.map((permission) => {
            const isExtra = extraSet.has(permission.key);
            return (
              <li key={permission.key} data-permission-item={permission.key} data-source={isExtra ? 'extra' : 'role'}
                className="flex items-start gap-2 text-sm text-foreground" title={PERMISSION_DESCRIPTIONS[permission.key]}>
                <Check className={cn('mt-0.5 size-3.5 shrink-0', isExtra ? 'text-primary' : 'text-success')} strokeWidth={2.5} aria-hidden="true" />
                <span>
                  {permission.label}
                  {isExtra && <Badge variant="primary" className="ml-1.5 align-middle">extra</Badge>}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {canGiveExtras && couldAdd.length > 0 && (
        !showExtras ? (
          <Button type="button" variant="link" size="sm" className="mt-3 text-sm" onClick={() => setShowExtras(true)}>
            <Plus aria-hidden="true" />
            Give extra permissions
          </Button>
        ) : (
          <div className="mt-3 border-t border-border pt-3">
            <div className="text-sm font-medium text-foreground">Extra permissions for this person only</div>
            <ul className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
              {couldAdd.map((permission) => {
                const id = `${idPrefix}-extra-${permission.key}`;
                return (
                  <li key={permission.key} className="flex items-start gap-2" title={PERMISSION_DESCRIPTIONS[permission.key]}>
                    <input id={id} type="checkbox" data-permission={permission.key} className={CHECKBOX_CLASS}
                      checked={extraSet.has(permission.key)} onChange={() => onToggleExtra(permission.key)} />
                    <label htmlFor={id} className="cursor-pointer text-sm text-foreground">{permission.label}</label>
                  </li>
                );
              })}
            </ul>
          </div>
        )
      )}
    </div>
  );
}

// The checklist for a custom role: every permission that can be given.
export function PermissionChecklist({ catalogue, selected, onToggle, idPrefix }) {
  const grantable = catalogue.filter((permission) => !permission.locked);
  return (
    <ul className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
      {grantable.map((permission) => {
        const id = `${idPrefix}-${permission.key}`;
        return (
          <li key={permission.key} className="flex items-start gap-2" title={PERMISSION_DESCRIPTIONS[permission.key]}>
            <input id={id} type="checkbox" data-permission={permission.key} className={CHECKBOX_CLASS}
              checked={selected.has(permission.key)} onChange={() => onToggle(permission.key)} />
            <label htmlFor={id} className="cursor-pointer text-sm text-foreground">{permission.label}</label>
          </li>
        );
      })}
    </ul>
  );
}
