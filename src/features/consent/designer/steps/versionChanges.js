// What changes from the live version: the working copy compared with the
// last published snapshot (`versions[]`, which GET /consent-screens already
// sends). Each line is one plain sentence.
import { LANG_BY_CODE } from '../../../../fixtures/languages.js';
import { decodeDisplayText } from '../../../../lib/decodeDisplayText.js';
import { WIDGET_LABEL, apiBody } from '../screenModel.js';

function englishName(names) {
  const entry = (names || []).find((name) => name && typeof name.en === 'string');
  return entry ? entry.en : '';
}

function offeredLanguages(languages) {
  const codes = [];
  for (const [code, on] of Object.entries(languages || {})) if (on) codes.push(code);
  return codes;
}

function languageNames(codes) {
  return codes.map((code) => LANG_BY_CODE[code]?.name || code).join(', ');
}

/**
 * @param {object} screen the working copy
 * @returns {{ baseline: number|null, lines: string[] }} baseline is the live
 *   version compared with (null when there is none to compare)
 */
export function versionChanges(screen) {
  const versions = screen.versions || [];
  const live = versions[versions.length - 1];
  if (!live?.snapshot) return { baseline: null, lines: [] };

  const before = live.snapshot;
  const now = apiBody(screen);
  const lines = [];

  if (englishName(before.name) !== englishName(now.name)) {
    lines.push(`Name: “${englishName(before.name)}” → “${englishName(now.name)}”`);
  }
  if (before.widget_type && before.widget_type !== now.widget_type) {
    lines.push(`Widget type: ${WIDGET_LABEL[before.widget_type] || before.widget_type} → ${WIDGET_LABEL[now.widget_type] || now.widget_type}`);
  }
  if (String(before.branding?.accent_hex || '').toLowerCase() !== String(now.branding.accent_hex || '').toLowerCase()) {
    lines.push(`Brand accent: ${before.branding?.accent_hex || 'none'} → ${now.branding.accent_hex}`);
  }
  if ((before.branding?.logo_url || null) !== (now.branding.logo_url || null)) {
    lines.push(now.branding.logo_url ? 'Logo changed' : 'Logo removed');
  }

  const languagesBefore = offeredLanguages(before.languages);
  const languagesNow = offeredLanguages(now.languages);
  const addedLanguages = languagesNow.filter((code) => !languagesBefore.includes(code));
  const removedLanguages = languagesBefore.filter((code) => !languagesNow.includes(code));
  if (addedLanguages.length > 0) lines.push(`Languages added: ${languageNames(addedLanguages)}`);
  if (removedLanguages.length > 0) lines.push(`Languages removed: ${languageNames(removedLanguages)}`);

  const blocksBefore = before.purpose_blocks?.en || [];
  const blocksNow = now.purpose_blocks.en;
  for (const block of blocksNow) {
    const earlier = blocksBefore.find((candidate) => candidate.purpose_key === block.purpose_key);
    if (!earlier) {
      lines.push(`Purpose added: ${decodeDisplayText(block.title)}`);
      continue;
    }
    const itemsAdded = block.items.filter((item) => !(earlier.items || []).includes(item));
    const itemsRemoved = (earlier.items || []).filter((item) => !block.items.includes(item));
    if (itemsAdded.length > 0) lines.push(`${decodeDisplayText(block.title)}: now also asks for ${itemsAdded.join(', ')}`);
    if (itemsRemoved.length > 0) lines.push(`${decodeDisplayText(block.title)}: no longer asks for ${itemsRemoved.join(', ')}`);
  }
  for (const block of blocksBefore) {
    if (!blocksNow.some((candidate) => candidate.purpose_key === block.purpose_key)) {
      lines.push(`Purpose removed: ${decodeDisplayText(block.title || block.purpose_key)}`);
    }
  }

  return { baseline: live.version || screen.version, lines };
}
