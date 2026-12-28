// Where a consent screen — or a notice — is on its way to going live, and
// what happens next (the step tracker, 2026-11-11).
//
//   ① Design → ② Translate → ③ Approval → ④ Publish        (consent screen)
//   ① Write  → ② Translate → ③ Approval → ④ Publish        (notice)
//
// The approval rules (consent_screen_flow.md §3.4): someone asks, someone
// with final approval approves — never the same person. Since the access
// control redesign (2026-11-12) this follows permissions, not role names:
//   request_approval  may ask       (by default App Admin, Support Agent)
//   final_approval    may approve   (by default Org Admin, DPO)
//   content_edit      may translate and publish
// An admin can give any of these to one person as an extra, so someone may
// hold both: they still never approve a request they made themselves.
// An Organization Admin or DPO (by role, not by an extra permission) approves
// and publishes their own change in one step — "Approve & publish"
// (2026-11-12). A request someone else sent is still approved the usual way.
// The two flows differ in when translation must be done:
//   - screen: every ticked language must be translated before Publish (§3.11).
//   - notice: every language it offers must be translated before it can even
//     be sent for approval (check N7), and new text cancels an approval.
// This only says, in one sentence, who acts next, and offers that person the
// one button they need.

const FLOWS = {
  screen: { thing: 'screen', firstStep: 'Design', translateBeforeApproval: false },
  notice: { thing: 'notice', firstStep: 'Write', translateBeforeApproval: true }
};
// Who asks by default, for the sentences that name them.
const REQUESTERS = 'an App Admin or Support Agent';

// "11 Nov" — short, and the same in every browser (some write "Sept").
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function shortDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

// "by Ananya on 11 Nov", or whatever part of that is known.
function byWhomWhen(name, at) {
  const parts = [];
  if (name) parts.push(`by ${name}`);
  if (at) parts.push(`on ${shortDate(at)}`);
  return parts.join(' ');
}

/**
 * @param {object} input
 * @param {'screen'|'notice'} input.flow    which approval flow (default 'screen')
 * @param {string[]} input.permissions      the signed-in user's permission keys (lib/permissions.js)
 * @param {string}   input.myUserId         the signed-in user's id (to spot their own request)
 * @param {boolean}  input.canSelfPublish   Organization Admin or DPO role: may approve and publish their own change
 * @param {object[]} input.lintBlockers     design checks that block, not counting translation
 * @param {number}   input.languagesTotal   offered languages other than English
 * @param {number}   input.languagesDone    of those, translated and up to date
 * @param {number}   input.languagesStale   of those, translated before the English changed
 * @param {boolean}  input.translating      a Translate run is still going
 * @param {object}   input.approval         { status, requested_by, requested_by_name, requested_at, approved_by_name, approved_at }
 * @param {boolean}  input.clearedByEdit    an edit just cancelled the approval
 * @param {boolean}  input.nothingToPublish published, and unchanged since
 * @param {number}   input.version          the live version (0 = never published)
 * @param {string}   input.publishLabel     e.g. "Publish (v1)"
 * @returns {{ steps: object[], message: { tone: string, text: string }, action: object|null }}
 *   action: { kind: 'request'|'approve'|'publish'|'self_publish'|'translate', label, disabled?, title? }
 */
export function publishProgress(input) {
  const {
    flow: flowName = 'screen',
    permissions = [], myUserId = null, canSelfPublish = false, lintBlockers = [], languagesTotal = 0, languagesDone = 0, languagesStale = 0, translating = false,
    approval = {}, clearedByEdit = false, nothingToPublish = false, version = 0, publishLabel = 'Publish'
  } = input;
  const flow = FLOWS[flowName] || FLOWS.screen;
  const canRequest = permissions.includes('request_approval');
  const canApprove = permissions.includes('final_approval');
  const canEdit = permissions.includes('content_edit');
  const approvalState = approval?.status || 'none';
  const languagesLeft = Math.max(0, languagesTotal - languagesDone);

  // --- The four steps ------------------------------------------------------
  const design = lintBlockers.length === 0
    ? { state: 'done', detail: 'All checks pass' }
    : { state: 'blocked', detail: `${plural(lintBlockers.length, 'check')} to fix` };

  // A "stale" language was translated before the English changed: the server
  // will not publish it until it is translated again.
  const staleNote = languagesStale > 0 ? ` · ${languagesStale} out of date` : '';
  let translate;
  if (languagesTotal === 0) translate = { state: 'done', detail: 'English only' };
  else if (translating) translate = { state: 'active', detail: `${languagesDone} of ${languagesTotal} languages…` };
  else if (languagesLeft === 0) translate = { state: 'done', detail: `${languagesTotal} of ${languagesTotal} languages` };
  else translate = { state: 'todo', detail: `${languagesDone} of ${languagesTotal} languages${staleNote}` };

  // "By Ananya Sen", or "By Ananya Sen (own change)" after Approve & publish.
  const approvedBy = approval?.approved_by_name
    ? `By ${approval.approved_by_name}${approval.self_approved ? ' (own change)' : ''}`
    : 'Approved';
  let approvalStep;
  // A live version that has not changed was approved before it went live,
  // even if older records do not say by whom.
  if (nothingToPublish) approvalStep = { state: 'done', detail: approvedBy };
  else if (approvalState === 'approved') approvalStep = { state: 'done', detail: approvedBy };
  else if (approvalState === 'pending') approvalStep = { state: 'active', detail: 'Waiting for a DPO or Org Admin' };
  else approvalStep = { state: 'todo', detail: 'Not requested yet' };

  const publish = nothingToPublish
    ? { state: 'done', detail: `Live · v${version}` }
    : { state: 'todo', detail: version > 0 ? `Live · v${version}, changes waiting` : 'Not live yet' };

  const steps = [
    { key: 'design', title: flow.firstStep, ...design },
    { key: 'translate', title: 'Translate', ...translate },
    { key: 'approval', title: 'Approval', ...approvalStep },
    { key: 'publish', title: 'Publish', ...publish }
  ];

  // --- One sentence, and the one button for this person --------------------
  const result = (tone, text, action = null) => ({ steps, message: { tone, text }, action });
  const editNote = clearedByEdit
    ? `You changed this ${flow.thing} after approval was ${version > 0 ? 'given' : 'requested or given'}, so it has to be approved again before it can be published. `
    : '';

  // The languages still to translate: why, and the button for it.
  // `before` says what waits for them ("publishing", "sending it for approval").
  function languagesStillToDo(lead, before) {
    const what = plural(languagesLeft, 'language');
    // Every one left is out of date: say why, rather than "remaining".
    const allStale = languagesStale === languagesLeft;
    const why = allStale
      ? `The English changed after the ${what} ${languagesLeft === 1 ? 'was' : 'were'} translated, so translate ${languagesLeft === 1 ? 'it' : 'them'} again before ${before}.`
      : `Translate the remaining ${what} before ${before}.`;
    if (canEdit) {
      return result('warn', `${lead}${why}`,
        { kind: 'translate', label: allStale ? `Update ${plural(languagesLeft, 'translation')}` : `Translate the remaining ${what}` });
    }
    return result('warn', `${lead}${allStale ? `The ${what} must be translated again` : `The remaining ${what} must be translated`} before ${before}.`);
  }

  if (translating) {
    return result('muted', 'Translating — saving, approval and publishing wait until it finishes.');
  }
  if (nothingToPublish) {
    // Live, but a check fails now (rules or the purpose record changed since):
    // the fix is a new version.
    if (lintBlockers.length > 0) {
      return result('warn', `Live as version ${version}, but ${plural(lintBlockers.length, 'design check')} now ${lintBlockers.length === 1 ? 'fails' : 'fail'} — edit the ${flow.thing} to fix ${lintBlockers.length === 1 ? 'it' : 'them'} in version ${version + 1}; it will need approval again.`);
    }
    return result('muted', `Live as version ${version}. Nothing has changed since — edit the ${flow.thing} to prepare version ${version + 1}; it will need approval again.`);
  }

  if (approvalState === 'none') {
    const fixFirst = lintBlockers.length > 0
      ? `Fix first: ${lintBlockers.map((rule) => `${rule.id} ${rule.label}`).join('; ')}`
      : '';
    if (canSelfPublish) {
      if (fixFirst) {
        return result('bad', `${editNote}Fix the ${plural(lintBlockers.length, 'design check')} marked ✕ above, then approve and publish it.`,
          { kind: 'self_publish', label: 'Approve & publish', disabled: true, title: fixFirst });
      }
      // Every language goes live with it, so they come first (both flows).
      if (languagesLeft > 0) return languagesStillToDo(editNote, 'approving and publishing');
      return result(clearedByEdit ? 'warn' : 'muted', `${editNote}Ready. You can approve and publish this ${flow.thing} yourself.`,
        { kind: 'self_publish', label: 'Approve & publish', title: `Approve your own change and publish this ${flow.thing} now` });
    }
    if (fixFirst && canRequest) {
      return result('bad', `${editNote}Fix the ${plural(lintBlockers.length, 'design check')} marked ✕ above, then send it for approval.`,
        { kind: 'request', label: 'Request approval', disabled: true, title: fixFirst });
    }
    // A notice is approved with all its languages (check N7), so they come first.
    if (!fixFirst && flow.translateBeforeApproval && languagesLeft > 0) {
      return languagesStillToDo(editNote, 'sending it for approval');
    }
    if (canRequest) {
      return result(clearedByEdit ? 'warn' : 'muted', `${editNote}Ready for approval. Send it to a DPO or Organization Admin to check.`,
        { kind: 'request', label: 'Request approval', title: `Send this ${flow.thing} to an Organization Admin or DPO for sign-off` });
    }
    if (canApprove) {
      return result(clearedByEdit ? 'warn' : 'muted',
        `${editNote}Waiting for an approval request from ${REQUESTERS}. You approve it once they ask.`);
    }
    return result('muted', `${editNote}Waiting for ${REQUESTERS} to request approval.`);
  }

  if (approvalState === 'pending') {
    const asked = byWhomWhen(approval.requested_by_name, approval.requested_at);
    // Never your own request, even if you may approve others'.
    const askedByMe = Boolean(myUserId && approval.requested_by && String(approval.requested_by) === String(myUserId));
    if (canApprove && askedByMe) {
      return result('warn', `You asked for approval${approval.requested_at ? ` on ${shortDate(approval.requested_at)}` : ''}, so someone else with final approval must approve it.`);
    }
    if (canApprove) {
      return result('warn', `Approval requested${asked ? ` ${asked}` : ''}. Check the ${flow.thing}, then approve it.`,
        { kind: 'approve', label: 'Approve' });
    }
    return result('warn', `Approval requested${asked ? ` ${asked}` : ''}. Waiting for a DPO or Organization Admin to approve.`);
  }

  // Approved, with something new to publish.
  const approvedLine = `Approved${approval.approved_by_name || approval.approved_at ? ` ${byWhomWhen(approval.approved_by_name, approval.approved_at)}` : ''}.`;
  if (languagesLeft > 0) return languagesStillToDo(`${approvedLine} `, 'publishing');
  if (canEdit) {
    return result('ok', `${approvedLine} Publish is unlocked — you can publish this ${flow.thing} now.`,
      { kind: 'publish', label: publishLabel });
  }
  return result('ok', `${approvedLine} An App Admin, DPO or Organization Admin can publish it now.`);
}
