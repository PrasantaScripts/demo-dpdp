import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/primitives/dialog.jsx';
import { KEYBOARD_SHORTCUTS } from '@/content/shortcuts.js';
import { modifierLabel } from '@/hooks/useKeyboardShortcut.js';

function KeyCap({ children }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center border border-input bg-card px-1.5 font-mono text-xs text-foreground">
      {children}
    </kbd>
  );
}

/** The keyboard shortcuts list. Opened from the Help menu, ⌘K, or by pressing "?". */
export function ShortcutsDialog({ open, onOpenChange }) {
  const modifier = modifierLabel('').trim();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Shortcuts do not fire while you are typing in a field.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5">
          {KEYBOARD_SHORTCUTS.map((group) => (
            <section key={group.group}>
              <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">{group.group}</h3>
              <ul className="divide-y divide-border border-y border-border">
                {group.items.map((shortcut) => (
                  <li key={shortcut.label} className="flex items-center justify-between gap-4 py-2 text-sm">
                    <span>{shortcut.label}</span>
                    <span className="flex gap-1">
                      {shortcut.keys.map((key) => <KeyCap key={key}>{key === 'mod' ? modifier : key}</KeyCap>)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
