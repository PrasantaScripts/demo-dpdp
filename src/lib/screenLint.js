// Consent screen design checks — DPDP Act Sections 5 and 6
// (docs/design-lint.md, consent_screen_flow.md §3.6).
//
// Deterministic: plain rules on the screen, its Purpose records and its
// design, no AI and no guessing — the same screen always gets the same result.
// The server runs them before Request approval and before Publish; the
// Consent manager runs this same file live, so the page and the server can
// never disagree.
//
//   block — the Act requires it: Request approval and Publish are refused
//   warn  — good practice: shown, but does not stop publishing
//
// Kept identical in server/src/lint/ and web/src/lib/ — a parity test checks.

// Bump when a rule changes; it is saved with every published version.
// 2026-11-17: C5 (banner widget max 1 purpose) removed with the cookie banner.
// 2026-12-22: C18 (a legitimate use is never asked for consent) added.
export const SCREEN_LINT_VERSION = 'screen-lint-2026-12-22';

function englishBlocks(screen) {
  const blocks = screen.purpose_blocks || {};
  return Array.isArray(blocks.en) ? blocks.en : [];
}

function englishName(screen) {
  const entry = (screen.name || []).find((n) => n && typeof n.en === 'string');
  return entry ? entry.en : '';
}

const hasText = (value) => typeof value === 'string' && value.trim() !== '';
const listOf = (keys) => [...new Set(keys)].join(', ');

/**
 * Checks one consent screen against Sections 5 and 6.
 *
 * @param screen          as sent to / stored by the API: name [{ en }],
 *                        purpose_blocks { en: [...] }, languages, widget_type
 * @param purposesForApp  the application's Purpose records (key, status, pii_types, lawful_basis)
 * @param context         { design, grievance, hasPrefcenter, publishedNoticeIds }
 *   design         the screen's design document, normalised (layout + strings)
 *   grievance      the organisation's DPO / Grievance Officer { name, email, phone }
 *   hasPrefcenter  whether the application has a published preference centre
 *   publishedNoticeIds  Set of the ids of the application's published notices;
 *                  without it, C7 can only check that a notice is linked
 * @returns [{ id, level, ref, label, pass, why }] — one row per rule, in order
 */
export function lintScreen(screen, purposesForApp, context = {}) {
  const results = [];
  const add = (id, level, ref, label, pass, why) => {
    results.push({ id, level, ref, label, pass, why: pass ? '' : why });
  };

  const name = englishName(screen);
  add('C1', 'block', 'lint.name', 'Name present', hasText(name), 'English name required');

  add('C2', 'block', 'S.5(3)', 'At least one language enabled',
    Object.values(screen.languages || {}).some(Boolean) && screen.languages?.en === true,
    'English must be enabled');

  const blocks = englishBlocks(screen);
  add('C3', 'block', 'S.6(1)', 'At least one purpose block', blocks.length >= 1, 'Add at least one purpose');

  // A rule about the purposes cannot pass when there are none: an empty screen
  // used to show ten ticks and one cross, which read as "nearly ready".
  const nothingToCheck = blocks.length === 0;
  const perPurpose = (id, ref, label, pass, why) => add(id, 'block', ref, label, !nothingToCheck && pass, nothingToCheck ? 'no purposes on this screen yet' : why);

  const keys = blocks.map((b) => b.purpose_key);
  const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
  add('C4', 'block', 'S.6(1)', 'No duplicate purpose_key', dupes.length === 0, `duplicates: ${listOf(dupes)}`);

  const records = new Map(purposesForApp.map((p) => [p.key, p]));
  const inactive = keys.filter((k) => records.get(k)?.status !== 'active');
  add('C6', 'block', 'S.6(1)', 'All purposes exist & are active', inactive.length === 0, `unknown: ${inactive.join(', ')}`);

  // C18 — S.7 (2026-12-22): a legitimate use needs no consent, so asking for it
  // would mislead; it is listed under "Uses without consent" instead.
  const legitimateUses = keys.filter((k) => records.get(k)?.lawful_basis === 'legitimate_use');
  add('C18', 'block', 'S.7', 'Only purposes that need consent are asked for it', legitimateUses.length === 0,
    `legitimate uses, listed under "Uses without consent" instead: ${listOf(legitimateUses)}`);

  // S.5(1): consent may only be sought against a notice — a PUBLISHED one. A
  // notice still in draft used to pass, so a screen could go live with a
  // notice nobody could read (fixed 2026-11-13).
  const noNotice = blocks.filter((b) => !b.notice_id).map((b) => b.purpose_key);
  const published = context.publishedNoticeIds instanceof Set ? context.publishedNoticeIds : null;
  const unpublished = published
    ? blocks.filter((b) => b.notice_id && !published.has(String(b.notice_id))).map((b) => b.purpose_key)
    : [];
  const noticeWhy = [
    noNotice.length ? `no notice for: ${noNotice.join(', ')}` : '',
    unpublished.length ? `notice not published yet for: ${unpublished.join(', ')}` : ''
  ].filter(Boolean).join('; ');
  perPurpose('C7', 'S.5(1)', 'Every purpose bound to a published notice',
    noNotice.length === 0 && unpublished.length === 0, noticeWhy);

  // S.6(1) clear affirmative action: nothing may arrive pre-ticked.
  const preTicked = blocks.filter((b) => b.default_on).map((b) => b.purpose_key);
  perPurpose('C8', 'CTRL-001', 'No pre-ticked toggles', preTicked.length === 0, `pre-ticked: ${preTicked.join(', ')}`);

  // C9 — S.6(1) specific and informed: each purpose says what it is for.
  const undescribed = blocks.filter((b) => !hasText(b.activity)).map((b) => b.purpose_key);
  perPurpose('C9', 'S.6(1)', 'Every purpose says what it is used for',
    undescribed.length === 0, `no description for: ${undescribed.join(', ')}`);

  // C10 — S.5(1)(i): the data asked for is shown, per purpose.
  const layout = Array.isArray(context.design?.layout) ? context.design.layout : null;
  const purposesBlock = layout ? layout.find((entry) => entry.block === 'purposes') : null;
  const itemsHidden = purposesBlock?.show_items === false;
  const noItems = blocks.filter((b) => !(b.items || []).length).map((b) => b.purpose_key);
  let itemsWhy = `no data items for: ${noItems.join(', ')}`;
  if (itemsHidden) itemsWhy = 'the design hides the data items';
  perPurpose('C10', 'S.5(1)(i)', 'Every purpose shows the personal data it asks for',
    noItems.length === 0 && !itemsHidden, itemsWhy);

  // C11 — S.6(1) limited to the data necessary: nothing beyond the purpose record.
  const extra = [];
  for (const b of blocks) {
    const record = records.get(b.purpose_key);
    if (!record) continue; // C6 already reports an unknown purpose
    const allowed = new Set(record.pii_types || []);
    for (const item of b.items || []) if (!allowed.has(item)) extra.push(`${item} (${b.purpose_key})`);
  }
  perPurpose('C11', 'S.6(1)', 'Asks only for data its purpose record allows',
    extra.length === 0, `not in the purpose record: ${extra.join(', ')}`);

  // C12–C14 — what the design must show. With no design document the built-in
  // one is used, and it shows all three.
  const hasBlock = (name) => !layout || layout.some((entry) => entry.block === name);
  add('C12', 'block', 'S.5(1)(ii)(iii) · S.6(4)', 'Shows the rights line (withdraw · grievance · DPBI)',
    hasBlock('rights'), 'the design leaves out the rights line');
  add('C13', 'block', 'S.6(1)', 'Shows both choices — Agree and Not now',
    hasBlock('buttons'), 'the design leaves out the buttons, so consent cannot be refused');
  add('C14', 'block', 'S.5(1)', 'Shows the “View notice” link',
    purposesBlock?.show_notice_link !== false, 'the design hides the notice link');

  // C15 — S.6(3): the DPO / Grievance Officer can be reached.
  const grievance = context.grievance || {};
  add('C15', 'block', 'S.6(3)', 'A DPO / Grievance Officer contact is set',
    hasText(grievance.email) || hasText(grievance.phone),
    'add an email or phone in Settings → Organization → DPO / Grievance Officer');

  // C16 — S.6(4): users can withdraw as easily as they agreed.
  add('C16', 'warn', 'S.6(4)', 'The application has a published preference centre (to withdraw)',
    screen.widget_type === 'prefcenter' || context.hasPrefcenter === true,
    'no published preference centre — users have nowhere to withdraw');

  // C17 — good practice: how long the data is kept.
  const noRetention = blocks.filter((b) => !hasText(b.retention_text)).map((b) => b.purpose_key);
  add('C17', 'warn', 'good practice', 'Every purpose says how long the data is kept',
    !nothingToCheck && noRetention.length === 0,
    nothingToCheck ? 'no purposes on this screen yet' : `no retention for: ${noRetention.join(', ')}`);

  return results;
}

// The rules that stop Request approval and Publish.
export function blockingProblems(results) {
  return results.filter((result) => result.level === 'block' && !result.pass);
}
