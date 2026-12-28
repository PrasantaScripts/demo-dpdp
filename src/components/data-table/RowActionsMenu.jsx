import React from 'react';
import { Copy, Link as LinkIcon, MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/primitives/dropdown-menu.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { toast } from '@/components/primitives/sonner.jsx';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied');
  } catch {
    toast.error('Could not copy. Your browser blocked the clipboard.');
  }
}

function ActionItem({ action }) {
  const Icon = action.icon;
  return (
    <DropdownMenuItem destructive={action.destructive} disabled={action.disabled} onSelect={() => action.onSelect()}>
      {Icon && <Icon aria-hidden="true" />}
      {action.label}
    </DropdownMenuItem>
  );
}

/**
 * The "…" menu at the end of a row: the screen's own actions, then Copy ID
 * and Copy link, with destructive actions muted and last (DESIGN.md §7).
 * @param {{ rowId: string, actions: { label: string, icon?: any, onSelect: () => void, destructive?: boolean, disabled?: boolean }[], recordLink: string }} props
 */
export function RowActionsMenu({ rowId, actions = [], recordLink }) {
  const regularActions = actions.filter((action) => !action.destructive);
  const destructiveActions = actions.filter((action) => action.destructive);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="size-7" aria-label={`Actions for ${rowId}`}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
        {regularActions.map((action) => <ActionItem key={action.label} action={action} />)}
        {regularActions.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem onSelect={() => copyText(rowId)}>
          <Copy aria-hidden="true" />
          Copy ID
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => copyText(recordLink)}>
          <LinkIcon aria-hidden="true" />
          Copy link
        </DropdownMenuItem>
        {destructiveActions.length > 0 && <DropdownMenuSeparator />}
        {destructiveActions.map((action) => <ActionItem key={action.label} action={action} />)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
