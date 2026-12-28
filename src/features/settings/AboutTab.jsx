import React from 'react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { AboutDetails, OpenSourceList } from '@/components/flows/AboutDialog.jsx';
import { PRODUCT_NAME } from '@/content/help/about.js';

// Settings → About (docs/SCREEN_SPECS.md §15): version and build, deployment
// type, licence, the Humaineeti contact and the open-source packages. All of
// it is bundled or set at build time; nothing is requested.
export function AboutTab() {
  return (
    <div className="flex flex-col">
      <SettingsSection title={PRODUCT_NAME} description="Give the version and build when you contact Humaineeti support.">
        <AboutDetails className="max-w-2xl" />
      </SettingsSection>
      <SettingsSection
        title="Open-source acknowledgements"
        description="The main packages the desk is built with, and their licences."
        className="mt-10"
      >
        <OpenSourceList className="max-w-2xl" />
      </SettingsSection>
    </div>
  );
}
