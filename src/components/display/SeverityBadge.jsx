import React from 'react';
import { severityTone, statusLabel } from '@/lib/statusTone.js';
import { ToneBadge } from './ToneBadge.jsx';

/**
 * Severity of a violation, incident or finding (docs/DESIGN.md §2.3):
 * critical is a solid fill, high is soft critical, medium is warning, low is
 * neutral. Always label plus an 8px square marker.
 *
 * @example <SeverityBadge severity="high" />
 *
 * @param {object} props
 * @param {string} props.severity raw severity ("critical", "high", "medium", "low")
 * @param {string} [props.className]
 */
export function SeverityBadge({ severity, className }) {
  return <ToneBadge tone={severityTone(severity)} label={statusLabel(severity)} className={className} />;
}
