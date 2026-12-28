import React from 'react';
import { KEYBOARD_SHORTCUTS } from '@/content/shortcuts.js';
import { modifierLabel } from '@/hooks/useKeyboardShortcut.js';
import { HelpBlock, HelpPageTitle, KeyCap } from './helpUi.jsx';

/** The keyboard shortcuts dialog's content, as a page. */
export function ShortcutsPage() {
  const modifier = modifierLabel('').trim();
  return (
    <div className="max-w-[720px]">
      <HelpPageTitle title="Keyboard shortcuts" description="Press ? anywhere outside a text field to see these in a dialog. Shortcuts do not fire while you are typing in a field." />
      {KEYBOARD_SHORTCUTS.map((group) => (
        <HelpBlock key={group.group} title={group.group}>
          <ul className="divide-y divide-border border-y border-border">
            {group.items.map((shortcut) => (
              <li key={shortcut.label} className="flex items-center justify-between gap-4 py-2.5 text-base">
                <span>{shortcut.label}</span>
                <span className="flex gap-1">
                  {shortcut.keys.map((key) => <KeyCap key={key}>{key === 'mod' ? modifier : key}</KeyCap>)}
                </span>
              </li>
            ))}
          </ul>
        </HelpBlock>
      ))}
    </div>
  );
}
