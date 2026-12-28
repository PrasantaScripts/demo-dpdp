// Turns the /ui/dsar requests into the rows the DSAR desk shows. Pure
// functions (no React). Nothing here changes the data: due dates and counts
// are read as the server sends them (REDESIGN_NOTES §11).
import { LANG_BY_CODE } from '@/fixtures/languages.js';

// The desk's segmented views: the same buckets as the old filter chips.
export const REQUEST_VIEWS = [
  { id: 'open', label: 'Open', filter: (row) => row.bucket === 'open', default: true },
  { id: 'overdue', label: 'Overdue', filter: (row) => row.bucket === 'overdue' },
  { id: 'responded', label: 'Responded', filter: (row) => row.bucket === 'responded' },
  { id: 'all', label: 'All', searchLabel: 'Show all requests' }
];

const DAYS_PATTERN = /(\d+)\s*d\b/;
const WARNING_WITHIN_DAYS = 14;
const CRITICAL_WITHIN_DAYS = 7;

// Words in server labels that stay in capitals ("TRANSCRIPTION" → "Transcription").
const KEEP_UPPER = new Set(['DSAR', 'PII', 'DPDP', 'DPBI', 'IVR', 'SMS', 'ID']);
const LANGUAGE_WORDS = { ENGLISH: 'English', HINDI: 'Hindi', BENGALI: 'Bengali' };

/**
 * "ASSISTED RESPONSE DRAFT · हिन्दी (HINDI)" → "Assisted response draft · हिन्दी (Hindi)".
 * Only all-capital Latin words change; Devanagari and Bengali stay as written.
 */
export function sentenceCaseLabel(label) {
  const text = String(label ?? '').trim();
  if (!text) return '';
  let isFirstWord = true;
  return text.replace(/[A-Za-z][A-Za-z-]*/g, (word) => {
    const upper = word.toUpperCase();
    let result = word;
    if (word === upper && word.length > 1) {
      if (KEEP_UPPER.has(upper)) result = upper;
      else if (LANGUAGE_WORDS[upper]) result = LANGUAGE_WORDS[upper];
      else result = isFirstWord ? upper.charAt(0) + upper.slice(1).toLowerCase() : upper.toLowerCase();
    }
    isFirstWord = false;
    return result;
  });
}

/**
 * Days left from the server's due text: "due in 12d" → 12, "overdue by 3d" or
 * "overdue 2d" → -3 / -2. Responded and rejected requests have no countdown (null).
 */
export function daysUntilDue(dueText) {
  const text = String(dueText ?? '').toLowerCase();
  const match = DAYS_PATTERN.exec(text);
  if (!match) return null;
  const days = Number(match[1]);
  if (text.startsWith('overdue')) return -days;
  if (text.startsWith('due')) return days;
  return null;
}

/** Tone of the due countdown (SCREEN_SPECS §4): critical under 7 days or overdue, warning under 14. */
export function dueTone(daysLeft) {
  if (daysLeft === null) return 'neutral';
  if (daysLeft < CRITICAL_WITHIN_DAYS) return 'critical';
  if (daysLeft < WARNING_WITHIN_DAYS) return 'warning';
  return 'neutral';
}

/** "via Voice line (IVR, हिन्दी)" → "Voice line (IVR, हिन्दी)". */
function channelLabel(channel) {
  const text = String(channel ?? '').trim().replace(/^via\s+/i, '');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

/** "logged by an admin" style due/status text with a capital first letter. */
function capitalise(text) {
  const value = String(text ?? '').trim();
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
}

export function toRequestRow(request) {
  const languageCode = request.lang || 'en';
  const language = LANG_BY_CODE[languageCode];
  const daysLeft = daysUntilDue(request.due);
  const tags = request.tags || [];
  return {
    id: request.id,
    name: request.name || '',
    type: request.type || '',
    application: request.app || '',
    channel: channelLabel(request.channel),
    hasAudio: Boolean(request.audio) || tags.includes('audio'),
    languageCode,
    language: language ? language.native : languageCode,
    received: request.received || null,
    due: capitalise(request.due),
    daysLeft,
    dueTone: dueTone(daysLeft),
    status: request.status || '',
    bucket: request.bucket || 'open',
    request
  };
}

export function toRequestRows(requests) {
  const rows = [];
  for (const request of requests || []) rows.push(toRequestRow(request));
  return rows;
}

/** The view the URL asks for (?view=), or the default one. */
export function activeViewOf(viewParam) {
  return REQUEST_VIEWS.find((view) => view.id === viewParam) || REQUEST_VIEWS[0];
}
