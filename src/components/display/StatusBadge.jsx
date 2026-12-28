import React from 'react';
import { statusTone, statusLabel } from '@/lib/statusTone.js';
import { ToneBadge } from './ToneBadge.jsx';

/**
 * Status or state of a record (docs/DESIGN.md §2.3). The tone comes from the
 * raw status; the label is the sentence-case status unless `label` is given.
 *
 * @example <StatusBadge status="pending_approval" />            // "Pending approval", warning
 * @example <StatusBadge status="published" label="Live (v4)" /> // custom text, success tone
 *
 * @param {object} props
 * @param {string} props.status raw status value, used for the tone
 * @param {string} [props.label] text to show instead of the formatted status
 * @param {string} [props.className]
 */
export function StatusBadge({ status, label, className }) {
  const text = label ?? statusLabel(status);
  return <ToneBadge tone={statusTone(status)} label={text} className={className} />;
}
