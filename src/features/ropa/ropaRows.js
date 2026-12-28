// Turns the /ui/ropa records into the rows the RoPA register shows. Pure
// functions (no React). Values are read as the server sends them; the server
// marks an activity with no data store as "MISSING — GAP" (REDESIGN_NOTES §11).
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';

const MISSING_STORES = /^missing\s*[—-]\s*gap$/i;

/** "EmailLog; Order;\nUser" → ["EmailLog", "Order", "User"]; the gap marker → []. */
export function splitStores(stores) {
  const text = String(stores ?? '').trim();
  if (!text || MISSING_STORES.test(text)) return [];
  const names = [];
  for (const part of text.split(/[;\n]/)) {
    if (part.trim()) names.push(part.trim());
  }
  return names;
}

export function toRopaRow(record) {
  const stores = splitStores(record.stores);
  return {
    id: record.id,
    activity: record.activity || '',
    activityLabel: formatIdentifierLabel(record.activity),
    stores,
    storesMissing: stores.length === 0,
    storesText: stores.join('; '),
    pii: (record.pii || []).filter((pii) => String(pii ?? '').trim() !== ''),
    // 'cross-border' | 'domestic' | 'verification-needed' (recipients, location not recorded)
    transfer: record.transfers || 'domestic',
    noticeGap: record.notice !== 'linked',
    legalBasis: decodeDisplayText(record.legal_basis),
    application: record.app || '',
    children: record.children || '',
    record
  };
}

export function toRopaRows(records) {
  const rows = [];
  for (const record of records || []) rows.push(toRopaRow(record));
  return rows;
}
