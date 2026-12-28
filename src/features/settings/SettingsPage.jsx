import React, { Suspense, useEffect } from 'react';
import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { UserRound } from 'lucide-react';
import { SettingsLayout } from '@/components/layout/SettingsLayout.jsx';
import { LoadingBlock } from '@/components/display/EmptyState.jsx';
import { settingsSectionsFor } from '@/config/settingsSections.js';

// Settings and My profile share one frame (docs/SCREEN_SPECS.md §10): a
// searchable sub-navigation grouped by the job people come to do, and the
// section on the right. Routes are unchanged: /settings/* and /profile.

/** My profile sits at the top of the navigation; its route stays /profile. */
const PROFILE_SECTION = Object.freeze({
  path: '/profile',
  label: 'Profile',
  group: 'Account',
  icon: UserRound,
  description: 'Your name and password'
});

const SETTINGS_TITLE = 'Settings';
const SETTINGS_FALLBACK_CRUMB = 'Tenant configuration';

export function SettingsPage() {
  const { pathname } = useLocation();
  const user = useSelector((state) => state.auth?.user);
  const sections = [PROFILE_SECTION, ...settingsSectionsFor(user)];
  const outletContext = useOutletContext();
  const setMeta = outletContext?.setMeta;

  // The header shows "Settings" and the open section's description. My
  // profile sets its own title, so this frame stays quiet there.
  const isProfile = pathname.startsWith(PROFILE_SECTION.path);
  const activeSection = sections.find((section) => section.path !== PROFILE_SECTION.path && pathname.startsWith(section.path));
  const crumb = activeSection ? activeSection.description : SETTINGS_FALLBACK_CRUMB;
  useEffect(() => {
    if (!isProfile) setMeta?.({ title: SETTINGS_TITLE, crumb });
  }, [isProfile, crumb]);

  return (
    <SettingsLayout sections={sections}>
      <Suspense fallback={<LoadingBlock lines={4} className="max-w-md" />}>
        {/* The same outlet context the app shell gives, so sections can set the header. */}
        <Outlet context={outletContext} />
      </Suspense>
    </SettingsLayout>
  );
}

export function SettingsIndex() { return <Navigate to="/settings/analysis-runs" replace />; }
