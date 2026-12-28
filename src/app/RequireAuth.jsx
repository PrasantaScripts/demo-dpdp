import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { SetOwnPasswordPage } from '../features/auth/SetOwnPasswordPage.jsx';
import { restoreSession } from './restoreSession.js';

// Wraps every signed-in page.
// - No token in memory (e.g. the page was refreshed): first try the sign-in
//   cookie (restoreSession); only if that fails, go to the sign-in page.
// - Signed in with a password an admin chose (new user, or a reset): only the
//   "Set your own password" page. The server refuses everything else too until
//   then (server/src/middleware/auth.js). The page always sits at "/", so once
//   the password is saved the app opens on its home page.
// - Otherwise: the app.
export function RequireAuth() {
  const token = useSelector((s) => s.auth.accessToken);
  const mustChangePassword = useSelector((s) => !!s.auth.user?.must_change_password);
  const { pathname } = useLocation();
  // 'trying' until the cookie has been tried once on this page load.
  const [restore, setRestore] = useState(token ? 'done' : 'trying');

  useEffect(() => {
    if (token || restore !== 'trying') return undefined;
    let active = true;
    restoreSession().then((ok) => { if (active) setRestore(ok ? 'done' : 'failed'); });
    return () => { active = false; };
  }, [token, restore]);

  if (!token) {
    if (restore === 'trying') {
      return <div className="min-h-screen grid place-items-center bg-bg text-[13px] text-muted-foreground">Loading…</div>;
    }
    return <Navigate to="/login" replace />;
  }
  if (mustChangePassword) {
    if (pathname !== '/') return <Navigate to="/" replace />;
    return <SetOwnPasswordPage />;
  }
  return <Outlet />;
}
