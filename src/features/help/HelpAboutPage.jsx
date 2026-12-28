import React from 'react';
import { AboutDetails, OpenSourceList } from '@/components/flows/AboutDialog.jsx';
import { PRODUCT_NAME } from '@/content/help/about.js';
import { HelpBlock, HelpPageTitle } from './helpUi.jsx';

/** Help centre → About: the same facts as Settings → About. */
export function HelpAboutPage() {
  return (
    <div className="max-w-[720px]">
      <HelpPageTitle title={`About ${PRODUCT_NAME}`} description="Give the version and build when you contact Humaineeti support." />
      <AboutDetails />
      <HelpBlock title="Open-source acknowledgements">
        <p className="mb-3 text-sm text-muted-foreground">The desk is built with these open-source packages. Thank you to their authors.</p>
        <OpenSourceList />
      </HelpBlock>
    </div>
  );
}
