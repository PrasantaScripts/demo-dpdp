import React from 'react';
import { Badge } from '@/components/primitives/badge.jsx';
import { cn } from '@/lib/utils';

// The 8px square marker for each tone (docs/DESIGN.md §2.3, §3). On the solid
// critical badge the marker uses the on-solid colour so it stays visible.
const MARKER_CLASS_BY_TONE = {
  'critical-solid': 'bg-critical-on-solid',
  critical: 'bg-critical',
  warning: 'bg-warning',
  success: 'bg-success',
  info: 'bg-info',
  neutral: 'bg-muted-foreground'
};

/**
 * Shared body of SeverityBadge and StatusBadge: a square badge with a square
 * marker and a text label, so colour is never the only signal.
 * Tone names match the Badge variant names one to one.
 *
 * @param {object} props
 * @param {import('@/lib/statusTone.js').Tone} props.tone
 * @param {string} props.label sentence-case text shown in the badge
 * @param {string} [props.className]
 */
export function ToneBadge({ tone, label, className, ...rest }) {
  const markerClass = MARKER_CLASS_BY_TONE[tone] || MARKER_CLASS_BY_TONE.neutral;
  const variant = MARKER_CLASS_BY_TONE[tone] ? tone : 'neutral';

  return (
    <Badge variant={variant} data-tone={variant} className={className} {...rest}>
      <span aria-hidden="true" data-marker="" className={cn('size-2 shrink-0', markerClass)} />
      {label}
    </Badge>
  );
}
