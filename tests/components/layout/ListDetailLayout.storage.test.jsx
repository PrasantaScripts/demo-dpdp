// How ListDetailLayout remembers the split width.
//
// Vitest resolves react-resizable-panels' Node (server) build, which leaves
// out saving and restoring layouts, so the real library cannot show
// persistence here. Instead the panel group is replaced with a stand-in that
// records the props it receives, and the test drives the storage adapter the
// way the browser build does (keys are `react-resizable-panels:<autoSaveId>`).
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';

const receivedGroupProps = [];

vi.mock('@/components/primitives/resizable.jsx', () => ({
  ResizablePanelGroup: (props) => {
    receivedGroupProps.push(props);
    return <div>{props.children}</div>;
  },
  ResizablePanel: ({ children }) => <div>{children}</div>,
  ResizableHandle: () => <div role="separator" />
}));

vi.mock('@/hooks/useMediaQuery.js', () => ({ useMediaQuery: () => true }));

const { ListDetailLayout } = await import('@/components/layout/ListDetailLayout.jsx');

afterEach(() => {
  cleanup();
  receivedGroupProps.length = 0;
  window.localStorage.clear();
  vi.restoreAllMocks();
});

function renderSplit(storageKey) {
  render(<ListDetailLayout storageKey={storageKey} list={<div>List</div>} detail={<div>Detail</div>} />);
  return receivedGroupProps[receivedGroupProps.length - 1];
}

describe('ListDetailLayout split memory', () => {
  it('saves and reads the split at localStorage["dpdp.split.<storageKey>"]', () => {
    const groupProps = renderSplit('dsar');
    expect(groupProps.autoSaveId).toBe('dpdp.split.dsar');

    groupProps.storage.setItem('react-resizable-panels:dpdp.split.dsar', '{"detail,list":{"layout":[60,40]}}');
    expect(window.localStorage.getItem('dpdp.split.dsar')).toBe('{"detail,list":{"layout":[60,40]}}');
    expect(groupProps.storage.getItem('react-resizable-panels:dpdp.split.dsar')).toBe('{"detail,list":{"layout":[60,40]}}');
  });

  it('does not remember anything without a storageKey', () => {
    const groupProps = renderSplit(undefined);
    expect(groupProps.autoSaveId).toBeUndefined();
  });

  it('blocked storage means the split is not remembered, never an error', () => {
    const groupProps = renderSplit('dsar');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => groupProps.storage.setItem('react-resizable-panels:dpdp.split.dsar', '{}')).not.toThrow();
    expect(groupProps.storage.getItem('react-resizable-panels:dpdp.split.dsar')).toBeNull();
  });
});
