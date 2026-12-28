import { useRef } from 'react';

/**
 * Event handlers that keep the same identity for the life of the component
 * while always running the newest version (2026-12-08).
 *
 * A hook like useNoticeWorkflow defines its actions as plain functions, so
 * each render makes new ones. Passed to a React.memo child, a new function
 * means "props changed" and the child draws again — on every key typed in an
 * editor. Wrapping them here gives the child the same function every time;
 * calling it still runs what the last render defined, so it never sees old
 * state.
 *
 * Only for handlers (called from events and effects), never for functions
 * called while rendering: a render would not notice a change in them.
 *
 * @template {Record<string, Function>} T
 * @param {T} handlers  the functions as this render defined them
 * @returns {T} functions with fixed identity, by the same names
 */
export function useStableHandlers(handlers) {
  const latest = useRef(handlers);
  latest.current = handlers;

  const stable = useRef(null);
  if (stable.current === null) {
    stable.current = {};
    for (const name of Object.keys(handlers)) {
      stable.current[name] = (...args) => latest.current[name](...args);
    }
  }
  return stable.current;
}
