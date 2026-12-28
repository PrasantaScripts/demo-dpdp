import React, { useCallback, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getSetupStatus } from '../api/setup.api.js';
import { Button } from '@/components/primitives/button.jsx';

// First-run setup (2026-11-12): one deployed app = one organization.
// Wraps every page and asks the server once whether the app is registered:
//   - not yet: every page shows the setup page (/register)
//   - yes:     /register goes to the sign-in page; everything else as usual
// The setup page calls markRegistered() (outlet context) once it succeeds,
// so the sign-in page opens without asking the server again.
export function SetupGate() {
  // 'loading' | 'ready' | 'error'
  const [phase, setPhase] = useState('loading');
  const [registered, setRegistered] = useState(false);
  const { pathname } = useLocation();

  const load = useCallback(async () => {
    setPhase('loading');
    try {
      const status = await getSetupStatus();
      setRegistered(Boolean(status.registered));
      setPhase('ready');
    } catch {
      setPhase('error');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (phase === 'loading') {
    return <div className="min-h-screen grid place-items-center bg-bg text-[13px] text-muted-foreground">Loading…</div>;
  }
  if (phase === 'error') {
    return (
      <div className="min-h-screen grid place-items-center bg-bg p-6">
        <div className="w-full max-w-sm border border-border bg-card p-6 text-center">
          <h1 className="text-[17px] font-bold">Cannot reach the server</h1>
          <p className="mt-1 text-[12.5px] text-muted-foreground">Check that the server is running, then try again.</p>
          <Button className="mt-4" onClick={load}>Try again</Button>
        </div>
      </div>
    );
  }

  if (!registered && pathname !== '/register') return <Navigate to="/register" replace />;
  if (registered && pathname === '/register') return <Navigate to="/login" replace />;
  return <Outlet context={{ markRegistered: () => setRegistered(true) }} />;
}
