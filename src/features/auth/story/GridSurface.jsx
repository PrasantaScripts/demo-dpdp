import React, { useId } from 'react';

/**
 * The story surface's background (docs/DESIGN.md §9.1): 1px lines in the
 * --border colour every 32px, drawn as an SVG pattern so it is crisp in both
 * themes. Fills its positioned parent and sits behind the content.
 */
export function GridSurface() {
  // Each surface needs its own pattern id: the compact header and the panel
  // can both be in the page while the window is resized.
  const patternId = `login-grid-${useId().replace(/:/g, '')}`;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-border" data-part="grid">
      <defs>
        <pattern id={patternId} width="32" height="32" patternUnits="userSpaceOnUse">
          {/* Top and left edge of each 32px cell; the half-pixel keeps the line 1px wide. */}
          <path d="M 32 0.5 H 0.5 V 32" fill="none" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
