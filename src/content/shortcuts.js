// Keyboard shortcuts shown in the shortcuts dialog (opened with "?").
// `keys` are shown as separate key caps; "mod" renders as ⌘ or Ctrl.

/** @type {{ group: string, items: { keys: string[], label: string }[] }[]} */
export const KEYBOARD_SHORTCUTS = [
  {
    group: 'Anywhere',
    items: [
      { keys: ['mod', 'K'], label: 'Search and run a command' },
      { keys: ['?'], label: 'Show keyboard shortcuts' },
      { keys: ['Esc'], label: 'Close the open menu, sheet or dialog' }
    ]
  },
  {
    group: 'Tables',
    items: [
      { keys: ['/'], label: 'Search the table' },
      { keys: ['↑'], label: 'Previous row' },
      { keys: ['↓'], label: 'Next row' },
      { keys: ['Enter'], label: 'Open the selected row' },
      { keys: ['Shift', 'click'], label: 'Sort by a second column' }
    ]
  },
  {
    group: 'Help menu (while open)',
    items: [
      { keys: ['1'], label: 'Getting started' },
      { keys: ['2'], label: 'Guide for this page' },
      { keys: ['3'], label: 'Keyboard shortcuts' },
      { keys: ['4'], label: 'What\'s new' },
      { keys: ['5'], label: 'Glossary' },
      { keys: ['6'], label: 'Contact Humaineeti' },
      { keys: ['7'], label: 'About' }
    ]
  }
];
