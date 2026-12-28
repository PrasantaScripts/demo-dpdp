import { useEffect, useRef } from 'react';

/** True when the key press is going into a text field, where shortcuts must not fire. */
export function isTypingTarget(target) {
  if (!target || typeof target.tagName !== 'string') return false;
  if (target.isContentEditable) return true;
  const tagName = target.tagName;
  if (tagName === 'TEXTAREA' || tagName === 'SELECT') return true;
  if (tagName === 'INPUT') {
    const type = (target.getAttribute('type') || 'text').toLowerCase();
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color'].includes(type);
  }
  return false;
}

/**
 * Calls `handler(event)` when the shortcut is pressed anywhere on the page.
 * `shortcut` is a key ('?', '/') or 'mod+k' (⌘ on macOS, Ctrl elsewhere).
 * Plain-key shortcuts are ignored while typing in a field; 'mod+' ones are not.
 */
export function useKeyboardShortcut(shortcut, handler, { enabled = true } = {}) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!enabled) return undefined;
    const needsModifier = shortcut.startsWith('mod+');
    const key = needsModifier ? shortcut.slice(4) : shortcut;

    function onKeyDown(event) {
      const modifierPressed = event.metaKey || event.ctrlKey;
      if (needsModifier) {
        if (!modifierPressed || event.key.toLowerCase() !== key.toLowerCase()) return;
      } else {
        if (modifierPressed || event.altKey) return;
        if (event.key !== key) return;
        if (isTypingTarget(event.target)) return;
      }
      handlerRef.current(event);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcut, enabled]);
}

/** "⌘K" on macOS, "Ctrl K" elsewhere. */
export function modifierLabel(key) {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  return isMac ? `⌘${key.toUpperCase()}` : `Ctrl ${key.toUpperCase()}`;
}
