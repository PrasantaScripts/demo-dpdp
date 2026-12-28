// The consent designer's data model: how a screen from GET /consent-screens
// becomes the editor's working copy, and how the working copy becomes the
// save body again. Pure functions only, moved unchanged from the old
// ConsentManagerPage.jsx (docs/ARCHITECTURE.md §13), with the D-07 fixes.
import { SCHEDULED_LANGUAGES } from '../../../fixtures/languages.js';
import { normalizePurposeKey } from '../../../lib/purposeKey.js';
import { normalizeDesign } from '../../../lib/screenDesign.js';
import { PENDING_APPROVAL_LABEL } from '../../../lib/statusTone.js';

// The editor's widget labels, and what the API calls them. Two since
// 2026-12-22 (owner): the consent banner and the preference centre it opens,
// which the launcher on the host page opens too. Every new screen is the pair.
export const WIDGET_API = {
  'Consent banner': 'banner',
  'Preference center': 'prefcenter'
};

export const WIDGET_LABEL = Object.fromEntries(Object.entries(WIDGET_API).map(([label, api]) => [api, label]));

// The widget types in the order they are listed (and a group is made in).
export const WIDGET_LABELS = Object.keys(WIDGET_API);

// Short names for the list's widget chips.
export const WIDGET_SHORT = {
  'Consent banner': 'Banner',
  'Preference center': 'Pref. center'
};

// Where the launcher sits on the host page, and what a screen saved before it
// existed shows (server/src/constants/widgetTypes.js).
export const LAUNCHER_POSITIONS = ['bottom-right', 'bottom-left'];
export const DEFAULT_LAUNCHER = { show: true, position: 'bottom-right' };

export function launcherOf(branding) {
  const launcher = branding?.launcher;
  return {
    show: typeof launcher?.show === 'boolean' ? launcher.show : DEFAULT_LAUNCHER.show,
    position: LAUNCHER_POSITIONS.includes(launcher?.position) ? launcher.position : DEFAULT_LAUNCHER.position
  };
}

// The row's state, in words.
export const ROW_STATUS_TEXT = {
  draft: 'Draft',
  pending_approval: PENDING_APPROVAL_LABEL,
  approved: 'Approved',
  published: 'Published',
  archived: 'Archived'
};

// A purpose's retention as the working copy holds it: "Retention: …", the
// shape GET /ui/consent sends. An empty retention stays empty, so the save
// body carries retention_text '' (what the server stores as "not set") and
// check C17 can warn. It used to become the text "Retention: not set", which
// was saved as 'not set' (bug B-9, fixed with the owner's approval, Q-02).
export function retentionLine(retentionText) {
  if (!retentionText) return '';
  return `Retention: ${retentionText}`;
}

// The editor heading's state, e.g. "published · v2" or "pending approval".
export function statusLabel(screen) {
  if (screen.status === 'published') return `published · v${screen.version}`;
  return String(screen.status || 'draft').replace(/_/g, ' ');
}

// A language's state on the working copy: 'none' (never translated), or the
// server's status ('approved', 'stale', 'draft').
export function translationState(screen, language) {
  if (!Array.isArray(screen?.translated_blocks?.[language])) return 'none';
  return screen.translations?.[language]?.status || 'draft';
}

// Done on the server: translated, and still matching the English (the server
// marks a language "stale" when the English changes). Same rule as the
// server's isTranslated().
export function isTranslatedOnServer(serverScreen, language) {
  return serverScreen?.translations?.[language]?.status === 'approved'
    && Array.isArray(serverScreen?.purpose_blocks?.[language]);
}

// The live screens of a group, in widget order. The first one stands for the
// group: it is the row in the list and the screen the editor works on.
export function groupScreens(list, groupId) {
  return list
    .filter((s) => s.group_id === groupId && s.status !== 'archived')
    .sort((a, b) => WIDGET_LABELS.indexOf(a.widget) - WIDGET_LABELS.indexOf(b.widget));
}

/**
 * The list's rows (2026-11-17): a group once, by its first live screen in
 * widget order, with the screens it stands for; a screen without a group on
 * its own. Built in one pass over the list (2026-12-09) — it used to filter
 * and sort the whole list again for every screen.
 * @returns {{ screen: object, members: object[] }[]}
 */
export function listRows(list) {
  const membersByGroup = new Map();
  for (const screen of list) {
    const groupId = screen.group_id;
    if (!groupId || screen.status === 'archived') continue;
    if (!membersByGroup.has(groupId)) membersByGroup.set(groupId, []);
    membersByGroup.get(groupId).push(screen);
  }
  for (const members of membersByGroup.values()) {
    members.sort((a, b) => WIDGET_LABELS.indexOf(a.widget) - WIDGET_LABELS.indexOf(b.widget));
  }

  const rows = [];
  for (const screen of list) {
    const groupId = screen.group_id;
    if (!groupId) {
      rows.push({ screen, members: [screen] });
      continue;
    }
    const members = membersByGroup.get(groupId) || [];
    if (members[0]?.rowKey === screen.rowKey) rows.push({ screen, members });
  }
  return rows;
}

// The screens a row stands for: the group, or the screen on its own.
export function membersOf(screen, list) {
  return screen.group_id ? groupScreens(list, screen.group_id) : [screen];
}

// The publish button's words for the next version.
function publishLabelFor(status, version) {
  const nextVersion = (version || 0) + 1;
  return status === 'published' ? `Publish update (v${nextVersion})` : `Publish (v${nextVersion})`;
}

// A screen saved in the database, turned into the editor's working shape.
// Notice binding is re-read from the notices that exist now, so a notice
// published after the screen was saved is picked up.
export function screenFromServer(s, { brandAccents, noticeByPurpose }) {
  const blocks = Array.isArray(s.purpose_blocks?.en) ? s.purpose_blocks.en : [];
  // A purpose is bound to its PUBLISHED notice (a draft does not count, C7).
  // A screen saved before that notice was published has none on the server:
  // the page binds it here and marks the screen as changed, so it is saved
  // before approval is asked — the page and the server then agree (2026-11-13).
  const publishedNoticeOf = (key) => {
    const notice = noticeByPurpose[normalizePurposeKey(key)];
    return notice && notice.version > 0 ? notice : null;
  };
  const bindsNewNotice = blocks.some((b) => {
    const notice = publishedNoticeOf(b.purpose_key);
    return notice && String(b.notice_id || '') !== String(notice.id);
  });
  const nameEntry = (s.name || []).find((n) => n && typeof n.en === 'string');
  return {
    rowKey: `screen:${s.id}`,
    id: s.display_id,
    editable: true,
    server_id: s.id,
    application_id: String(s.application_id),
    name: nameEntry ? nameEntry.en : '',
    widget: WIDGET_LABEL[s.widget_type] || 'Consent banner',
    // Made together with a screen of each other ticked type (2026-11-17).
    group_id: s.group_id || null,
    status: s.status,
    version: s.version || 0,
    has_unpublished_changes: !!s.has_unpublished_changes,
    approval: s.approval,
    updated: String(s.updated_on || '').slice(0, 10),
    // The saved colour exactly as stored, even when it is not one of the
    // swatches (D-07, bug B-2: it used to fall back to the first swatch).
    accent_hex: s.branding?.accent_hex || brandAccents[0],
    // The logo exactly as stored (D-07, bug B-3: every save used to null it).
    logo_url: s.branding?.logo_url ?? null,
    // The round button that opens the preference centre (2026-12-22).
    launcher: launcherOf(s.branding),
    // The design the server resolved for this screen (§3.10): the same values
    // the SDK draws the real screen with.
    design: normalizeDesign(s.design),
    // §3.11 — per language: not translated, draft, approved or stale.
    translations: s.translations || {},
    translated_blocks: s.purpose_blocks || {},
    translated_names: s.name || [],
    template_key: s.template_key || 'default',
    languages: { en: true, hi: false, bn: false, ...s.languages },
    // The published versions, newest last: what the review step compares to.
    versions: Array.isArray(s.versions) ? s.versions : [],
    // Not saved yet: a published notice the server's copy does not have.
    dirty: bindsNewNotice,
    purposes: blocks.map((b) => {
      const notice = publishedNoticeOf(b.purpose_key);
      const noticeId = notice?.id || b.notice_id || null;
      return {
        key: b.purpose_key,
        title: b.title || b.purpose_key,
        // A linked notice still in draft does not count (C7): say so.
        notice: notice ? 'notice bound' : (b.notice_id ? 'notice not published' : 'no notice'),
        notice_id: noticeId,
        notice_version: notice?.version || b.notice_version || null,
        desc: b.activity || '',
        retention: retentionLine(b.retention_text),
        default_on: !!b.default_on,
        items: (b.items || []).map((label) => ({ label, on: true }))
      };
    }),
    publish_label: publishLabelFor(s.status, s.version)
  };
}

// The next free "SCR-00n" label for a screen not saved yet.
export function nextDisplayId(existing) {
  let highest = 0;
  for (const screen of existing) {
    const match = /^SCR-(\d+)$/.exec(screen.id || '');
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return `SCR-${String(highest + 1).padStart(3, '0')}`;
}

/**
 * A new screen that is not saved yet. It is created as the pair (2026-12-22):
 * a consent banner and its preference centre, one screen each, joined as a group.
 */
export function unsavedScreen({ appId, displayId, accentHex, name = 'Untitled consent screen', languages = { en: true, hi: false, bn: false }, purposes = [], extra = {} }) {
  const ordered = [...WIDGET_LABELS];
  return {
    rowKey: `draft:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
    id: displayId,
    editable: true,
    server_id: null,
    application_id: appId,
    name,
    widgets: ordered,
    widget: ordered[0],
    status: 'draft',
    version: 0,
    updated: new Date().toISOString().slice(0, 10),
    accent_hex: accentHex,
    logo_url: null,
    launcher: { ...DEFAULT_LAUNCHER },
    design: normalizeDesign(null),
    template_key: 'default',
    languages: { en: true, ...languages },
    purposes,
    versions: [],
    publish_label: 'Publish (v1)',
    ...extra
  };
}

// The name list the server stores: [{ en: '…' }, { hi: '…' }, …]. The server
// replaces the whole list on save, so the translated names go back with the
// edited English one, which stays first (D-07, bug B-1).
export function namesWithEnglish(storedNames, englishName) {
  const names = [{ en: englishName }];
  for (const entry of storedNames || []) {
    if (!entry || typeof entry !== 'object' || 'en' in entry) continue;
    names.push(entry);
  }
  return names;
}

// The PATCH body: what the editor holds, in the API's shape.
export function apiBody(s) {
  return {
    application_id: s.application_id,
    name: namesWithEnglish(s.translated_names, s.name),
    widget_type: WIDGET_API[s.widget] || 'banner',
    branding: { accent_hex: s.accent_hex, logo_url: s.logo_url ?? null, launcher: launcherOf({ launcher: s.launcher }) },
    template_key: s.template_key || 'default',
    languages: s.languages,
    purpose_blocks: {
      en: s.purposes.map((p) => ({
        purpose_key: p.key,
        title: p.title || p.key,
        activity: p.desc || '',
        items: p.items.filter((i) => i.on).map((i) => i.label),
        retention_text: (p.retention || '').replace(/^Retention:\s*/, ''),
        notice_id: p.notice_id,
        notice_version: p.notice_version,
        default_on: !!p.default_on
      }))
    }
  };
}

// The POST body: a new screen is created once per widget type (2026-11-17) —
// the banner and its preference centre (2026-12-22).
export function createBody(s) {
  const body = apiBody(s);
  if (s.widgets) body.widget_types = s.widgets.map((label) => WIDGET_API[label]);
  return body;
}

// Add purpose: the application's own purposes not on the screen yet, grouped
// by whether a published notice exists. A retired purpose is not offered
// (2026-11-27), nor a legitimate use (S.7, 2026-12-22): it needs no consent,
// so it is never a switch (lint C18) — the screens list it read-only under
// "Uses without consent" instead.
export function addCandidates({ purposes, screenPurposes, noticeByPurpose }) {
  const onScreen = new Set((screenPurposes || []).map((p) => normalizePurposeKey(p.key)));
  const candidates = [];
  const legitimateUses = [];
  for (const purpose of purposes || []) {
    if (purpose.status === 'retired') continue;
    const entry = { key: purpose.key, title: purpose.title || purpose.key };
    if (purpose.lawful_basis === 'legitimate_use') legitimateUses.push(entry);
    else if (!onScreen.has(normalizePurposeKey(purpose.key))) candidates.push(entry);
  }
  const hasPublishedNotice = (c) => (noticeByPurpose[normalizePurposeKey(c.key)]?.version || 0) > 0;
  return {
    candidates,
    withNotice: candidates.filter(hasPublishedNotice),
    withoutNotice: candidates.filter((c) => !hasPublishedNotice(c)),
    legitimateUses
  };
}

// A purpose from the application's Purpose record, as a purpose block of the
// working copy. Only a published notice is bound (C7); a draft one does not count.
export function purposeBlockFrom(purpose, noticeByPurpose) {
  const candidateNotice = noticeByPurpose[normalizePurposeKey(purpose.key)];
  const notice = candidateNotice && candidateNotice.version > 0 ? candidateNotice : null;
  return {
    key: purpose.key,
    title: purpose.title || purpose.key,
    notice: notice ? 'notice bound' : 'no notice',
    notice_id: notice?.id || null,
    notice_version: notice?.version || null,
    desc: purpose.ropa_activity || '',
    retention: retentionLine(purpose.retention_text),
    default_on: false,
    items: (purpose.pii_types || []).map((label) => ({ label, on: true }))
  };
}

// What the list row says about a screen, worked out from the screen itself so
// it is never stale.
export function rowSummary(s) {
  let itemCount = 0;
  for (const purpose of s.purposes) {
    for (const item of purpose.items) if (item.on) itemCount += 1;
  }
  const purposeCount = s.purposes.length;
  // The languages as codes — EN/BN/HI — the first three, then "…"; every one
  // by name in the tooltip.
  const offered = SCHEDULED_LANGUAGES.filter((l) => s.languages?.[l.code]);
  const codes = offered.map((l) => l.code.toUpperCase());
  return {
    languageCodes: codes.length > 3 ? `${codes.slice(0, 3).join('/')}/…` : codes.join('/'),
    languageNames: offered.map((l) => l.name).join(', '),
    offeredCodes: offered.map((l) => l.code),
    purposeCount,
    itemCount,
    // The data items a screen asks for are PII.
    line: `${purposeCount} purpose${purposeCount === 1 ? '' : 's'} · ${itemCount} PII`
  };
}

// A failed publish, in words: which screen of the group (the server names
// it) and which checks failed.
export function publishError(error, fallback) {
  const answer = error?.response?.data?.error;
  if (!answer) return fallback;
  const labels = (answer.details || []).map((d) => (typeof d === 'string' ? d : d.label)).filter(Boolean);
  if (labels.length === 0) return answer.message || fallback;
  return `${answer.message} — ${labels.join(', ')}`;
}
