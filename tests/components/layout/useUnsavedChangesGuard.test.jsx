import { describe, it, expect, vi, afterEach, beforeAll, afterAll } from 'vitest';
import React, { useState } from 'react';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, RouterProvider, createMemoryRouter, useSearchParams } from 'react-router-dom';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard.js';
import { SaveBar, UnsavedChangesDialog } from '@/components/layout/SaveBar.jsx';

// Data-router navigations build a fetch Request with an AbortSignal. Under
// jsdom the AbortController is jsdom's while Request is Node's, and Node
// rejects the foreign signal. These routes have no loaders, so the signal is
// never needed: drop it.
const NodeRequest = globalThis.Request;
class RequestWithoutSignal extends NodeRequest {
  constructor(input, init = {}) {
    const { signal, ...initWithoutSignal } = init;
    super(input, initWithoutSignal);
  }
}

beforeAll(() => {
  vi.stubGlobal('Request', RequestWithoutSignal);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

afterEach(cleanup);

/** A tiny settings form: typing makes it dirty, Discard makes it clean. */
function BrandingForm() {
  const [name, setName] = useState('');
  const [, setSearchParams] = useSearchParams();
  const isDirty = name !== '';
  const guard = useUnsavedChangesGuard(isDirty);
  return (
    <div>
      <h1>Branding</h1>
      <label>
        Display name
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <Link to="/settings/users">Users</Link>
      <button type="button" onClick={() => setSearchParams({ tab: 'colours' })}>Colours tab</button>
      <SaveBar visible={isDirty} onSave={() => {}} onDiscard={() => setName('')} />
      <UnsavedChangesDialog blocker={guard.blocker} />
    </div>
  );
}

function renderForm() {
  const router = createMemoryRouter(
    [
      { path: '/settings/branding', element: <BrandingForm /> },
      { path: '/settings/users', element: <h1>Users page</h1> }
    ],
    { initialEntries: ['/settings/branding'] }
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('useUnsavedChangesGuard', () => {
  it('lets navigation through when nothing is dirty', async () => {
    renderForm();
    await userEvent.click(screen.getByRole('link', { name: 'Users' }));
    expect(await screen.findByRole('heading', { name: 'Users page' })).toBeTruthy();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('holds navigation while dirty and asks; Stay keeps the user and their changes', async () => {
    const router = renderForm();
    await userEvent.type(screen.getByLabelText('Display name'), 'Example Retail');
    await userEvent.click(screen.getByRole('link', { name: 'Users' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Leave without saving?' });
    expect(dialog.textContent).toContain('Your changes will be lost.');

    await userEvent.click(screen.getByRole('button', { name: 'Stay' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(router.state.location.pathname).toBe('/settings/branding');
    expect(screen.getByLabelText('Display name').value).toBe('Example Retail');
  });

  it('Leave lets the held navigation through', async () => {
    const router = renderForm();
    await userEvent.type(screen.getByLabelText('Display name'), 'Example Retail');
    await userEvent.click(screen.getByRole('link', { name: 'Users' }));
    await screen.findByRole('alertdialog');

    await userEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(await screen.findByRole('heading', { name: 'Users page' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/settings/users');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('does not block a change to only the query string', async () => {
    const router = renderForm();
    await userEvent.type(screen.getByLabelText('Display name'), 'Example Retail');
    await userEvent.click(screen.getByRole('button', { name: 'Colours tab' }));
    await waitFor(() => expect(router.state.location.search).toBe('?tab=colours'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('adds the beforeunload prompt only while dirty', async () => {
    renderForm();
    const cleanUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(cleanUnload);
    expect(cleanUnload.defaultPrevented).toBe(false);

    await userEvent.type(screen.getByLabelText('Display name'), 'Example Retail');
    const dirtyUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirtyUnload);
    expect(dirtyUnload.defaultPrevented).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    const discardedUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(discardedUnload);
    expect(discardedUnload.defaultPrevented).toBe(false);
  });
});
