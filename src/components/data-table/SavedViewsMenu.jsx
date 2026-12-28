import React, { useState } from 'react';
import { Bookmark, BookmarkPlus, Check, ChevronDown, Pencil, Save, Star, StarOff, Trash2 } from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/primitives/dropdown-menu.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import {
  createSavedView, deleteSavedView, getDefaultViewId, listSavedViews, renameSavedView,
  setDefaultSavedView, updateSavedViewState
} from '@/lib/savedViews.js';
import { SavedViewDialog } from './SavedViewDialog.jsx';

/**
 * Save, apply, rename, delete and set a default view for this table and user
 * (localStorage['dpdp.views.<tableId>.<userId>']). Management items act on
 * the view that is currently applied.
 * @param {{ tableId: string, userId: string, activeViewId: string|null, onActiveViewChange: (id: string|null) => void, getCurrentState: () => Object, onApply: (view: Object) => void }} props
 */
export function SavedViewsMenu({ tableId, userId, activeViewId, onActiveViewChange, getCurrentState, onApply }) {
  const [views, setViews] = useState(() => listSavedViews(tableId, userId));
  const [defaultViewId, setDefaultViewId] = useState(() => getDefaultViewId(tableId, userId));
  const [dialogMode, setDialogMode] = useState(null);

  const activeView = views.find((view) => view.id === activeViewId) || null;

  function reload() {
    setViews(listSavedViews(tableId, userId));
    setDefaultViewId(getDefaultViewId(tableId, userId));
  }

  function failed() {
    toast.error('Could not save. Your browser storage is full or blocked.');
  }

  function handleDialogSubmit(name) {
    if (dialogMode === 'rename' && activeView) {
      if (renameSavedView(tableId, userId, activeView.id, name)) toast('View renamed');
      else failed();
    } else {
      const created = createSavedView(tableId, userId, { name, state: getCurrentState() });
      if (created) {
        onActiveViewChange(created.id);
        toast('View saved');
      } else {
        failed();
      }
    }
    setDialogMode(null);
    reload();
  }

  function updateActive() {
    if (updateSavedViewState(tableId, userId, activeView.id, getCurrentState())) toast('View updated');
    else failed();
    reload();
  }

  function toggleDefault() {
    const isDefault = defaultViewId === activeView.id;
    if (setDefaultSavedView(tableId, userId, isDefault ? null : activeView.id)) {
      toast(isDefault ? 'Default view removed' : 'Set as default view');
    } else {
      failed();
    }
    reload();
  }

  function deleteActive() {
    if (deleteSavedView(tableId, userId, activeView.id)) {
      onActiveViewChange(null);
      toast('View deleted');
    } else {
      failed();
    }
    reload();
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" aria-label={activeView ? `Saved views: ${activeView.name}` : 'Saved views'}>
            <Bookmark aria-hidden="true" />
            <span className="max-w-[10rem] truncate">{activeView ? activeView.name : 'Saved views'}</span>
            <ChevronDown className="text-muted-foreground" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>Saved views</DropdownMenuLabel>
          {views.length === 0 && <p className="px-2 pb-2 text-sm text-muted-foreground">No saved views yet.</p>}
          {views.map((view) => (
            <DropdownMenuItem key={view.id} onSelect={() => { onApply(view); onActiveViewChange(view.id); }}>
              {view.id === activeViewId ? <Check aria-hidden="true" /> : <span className="size-4" aria-hidden="true" />}
              <span className="min-w-0 flex-1 truncate">{view.name}</span>
              {view.id === defaultViewId && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Star className="size-3" aria-hidden="true" />Default
                </span>
              )}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setDialogMode('create')}>
            <BookmarkPlus aria-hidden="true" />
            Save current view…
          </DropdownMenuItem>
          {activeView && (
            <>
              <DropdownMenuItem onSelect={updateActive}>
                <Save aria-hidden="true" />
                Update “{activeView.name}”
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialogMode('rename')}>
                <Pencil aria-hidden="true" />
                Rename…
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={toggleDefault}>
                {defaultViewId === activeView.id ? <StarOff aria-hidden="true" /> : <Star aria-hidden="true" />}
                {defaultViewId === activeView.id ? 'Remove as default' : 'Set as default'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onSelect={deleteActive}>
                <Trash2 aria-hidden="true" />
                Delete view
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <SavedViewDialog
        mode={dialogMode}
        initialName={dialogMode === 'rename' && activeView ? activeView.name : ''}
        onSubmit={handleDialogSubmit}
        onClose={() => setDialogMode(null)}
      />
    </>
  );
}
