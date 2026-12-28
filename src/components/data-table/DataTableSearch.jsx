import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut.js';
import { cn } from '@/lib/utils';

export const SEARCH_DEBOUNCE_MS = 200;

/**
 * The table search box. Typing is debounced before it reaches the table (and
 * the URL); `/` focuses it from anywhere on the page, `Esc` clears it.
 * @param {{ value: string, onChange: (query: string) => void, placeholder?: string, label?: string, shortcut?: boolean, debounceMs?: number }} props
 */
export function DataTableSearch({ value, onChange, placeholder = 'Search', label = 'Search this list', shortcut = true, debounceMs = SEARCH_DEBOUNCE_MS }) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  const committedRef = useRef(value);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // An outside change (Clear filters, a saved view) replaces what is typed.
  useEffect(() => {
    if (value !== committedRef.current) {
      committedRef.current = value;
      setDraft(value);
    }
  }, [value]);

  useEffect(() => {
    if (draft === committedRef.current) return undefined;
    const timer = setTimeout(() => {
      committedRef.current = draft;
      onChangeRef.current(draft);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [draft, debounceMs]);

  useKeyboardShortcut('/', (event) => {
    event.preventDefault();
    inputRef.current?.focus();
  }, { enabled: shortcut });

  function clear() {
    setDraft('');
    committedRef.current = '';
    onChangeRef.current('');
    inputRef.current?.focus();
  }

  function onKeyDown(event) {
    if (event.key !== 'Escape') return;
    if (draft) {
      event.preventDefault();
      event.stopPropagation();
      clear();
    } else {
      inputRef.current?.blur();
    }
  }

  return (
    <div className="relative w-full min-w-[10rem] max-w-xs">
      <Search className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        aria-label={label}
        className={cn(
          'h-8 w-full border border-input bg-card pl-8 pr-8 text-sm text-foreground placeholder:text-muted-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          '[&::-webkit-search-cancel-button]:appearance-none'
        )}
      />
      {draft ? (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="absolute right-1 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center text-muted-foreground state-layer hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : (
        shortcut && !focused && (
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 border border-border px-1 font-mono text-xs text-muted-foreground" aria-hidden="true">/</kbd>
        )
      )}
    </div>
  );
}
