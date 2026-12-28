import React, { useEffect, useRef } from 'react';
import { renderLauncher } from '@dpdp/consent-sdk/src/launcher.js';

// The preview's "Launcher" state (2026-12-22): the host page as it looks once
// the person has answered — no consent screen open, only the round button in
// its corner that opens the preference centre. Drawn by the SDK's own
// renderLauncher, into this box rather than over the window, so the preview
// shows the real button. Pressing it does nothing here.

/**
 * @param {{ show: boolean, position: 'bottom-right'|'bottom-left' }} launcher  the screen's setting
 * @param {string} accent  the screen's accent colour
 * @param {string} label   the button's name ("Manage preferences", in the previewed language)
 */
export function LauncherPreview({ launcher, accent, label }) {
  const boxRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !launcher.show) return undefined;
    const handle = renderLauncher({ container: box, position: launcher.position, label, accent, onOpen: () => {} });
    return () => handle.remove();
  }, [launcher.show, launcher.position, label, accent]);

  if (!launcher.show) {
    return (
      <div className="flex h-full items-end justify-center p-4" data-launcher-off="">
        <p className="bg-card px-3 py-2 text-center text-xs text-muted-foreground shadow-sm">
          The launcher is off for this screen. Turn it on in Branding, or give people a “My consents” link of your own.
        </p>
      </div>
    );
  }
  return <div ref={boxRef} className="relative h-full" data-launcher-preview="" />;
}
