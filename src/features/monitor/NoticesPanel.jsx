import React from 'react';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { DeskLink, MonitorPanel, PanelNote, StatGrid } from './MonitorPanel.jsx';
import { CONSENT_MANAGER_PATH, noticesLink } from './monitorLinks.js';

/**
 * Consent notices (S.5): published, activities without a notice, and how many
 * pass every design check. "Open designer" goes to the Consent manager, as it
 * always has.
 */
export function NoticesPanel({ notices }) {
  return (
    <MonitorPanel
      title="Consent notices"
      clause="S.5"
      actions={(
        <DeskLink
          to={CONSENT_MANAGER_PATH}
          label="Open designer"
          count={Number(notices.without_notice || 0)}
          countLabel="Activities without a notice"
        />
      )}
    >
      <StatGrid
        stats={[
          { label: 'Published', value: notices.published, href: noticesLink('published') },
          { label: 'Activities without a notice', value: notices.without_notice, href: noticesLink('needs') },
          { label: 'Pass all design checks', value: notices.checks, href: noticesLink() }
        ]}
      />
      <PanelNote>{decodeDisplayText(notices.gaps)}</PanelNote>
    </MonitorPanel>
  );
}
