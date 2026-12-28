// "Approve & publish" (product owner, 2026-11-12): an Organization Admin or DPO
// — by role — approves and publishes their own change in one step. A request
// someone else sent is still approved the usual way. The server side is
// T-SELF-01 .. T-SELF-05; the page buttons are in ConsentManagerPage.test.jsx
// and NoticesPage.test.jsx.
//
// T-SELF-10 .. T-SELF-15.
import { describe, it, expect } from 'vitest';
import { publishProgress } from '../src/features/consent/publishProgress.js';

const APPROVER = ['content_edit', 'final_approval'];
const ready = { approval: { status: 'none' }, languagesTotal: 2, languagesDone: 2 };

describe('Approve & publish — the step tracker', () => {
  it('T-SELF-10 an Org Admin or DPO with a change ready gets one button: Approve & publish', () => {
    for (const flow of ['screen', 'notice']) {
      const progress = publishProgress({ flow, permissions: APPROVER, canSelfPublish: true, ...ready });
      expect(progress.action).toMatchObject({ kind: 'self_publish', label: 'Approve & publish' });
      expect(progress.action.disabled).toBeFalsy();
      expect(progress.message.text).toBe(`Ready. You can approve and publish this ${flow} yourself.`);
    }
  });

  it('T-SELF-11 the design checks and translations still come first', () => {
    const blocked = publishProgress({ flow: 'screen', permissions: APPROVER, canSelfPublish: true, ...ready, lintBlockers: [{ id: 'C3', label: 'At least one purpose' }] });
    expect(blocked.action).toMatchObject({ kind: 'self_publish', disabled: true, title: 'Fix first: C3 At least one purpose' });
    expect(blocked.message.text).toBe('Fix the 1 design check marked ✕ above, then approve and publish it.');

    const untranslated = publishProgress({ flow: 'notice', permissions: APPROVER, canSelfPublish: true, approval: { status: 'none' }, languagesTotal: 2, languagesDone: 0 });
    expect(untranslated.action).toMatchObject({ kind: 'translate' });
    expect(untranslated.message.text).toBe('Translate the remaining 2 languages before approving and publishing.');
  });

  it('T-SELF-12 a request someone else sent: Approve, as before', () => {
    const pending = { status: 'pending', requested_by: 'ravi', requested_by_name: 'Ravi Kumar', requested_at: '2026-11-12T09:00:00Z' };
    const progress = publishProgress({ flow: 'screen', permissions: APPROVER, canSelfPublish: true, myUserId: 'ananya', ...ready, approval: pending });
    expect(progress.action).toMatchObject({ kind: 'approve', label: 'Approve' });
  });

  it('T-SELF-13 the record says it was their own change', () => {
    const own = { status: 'approved', self_approved: true, approved_by_name: 'Ananya Sen', approved_at: '2026-11-12T09:00:00Z' };
    const live = publishProgress({ flow: 'notice', permissions: APPROVER, canSelfPublish: true, ...ready, approval: own, nothingToPublish: true, version: 1 });
    const approvalStep = live.steps.find((step) => step.key === 'approval');
    expect(approvalStep).toMatchObject({ state: 'done', detail: 'By Ananya Sen (own change)' });
  });

  it('T-SELF-14 not for an App Admin, even one given final approval as an extra: they ask, as before', () => {
    const progress = publishProgress({ flow: 'screen', permissions: ['content_edit', 'request_approval', 'final_approval'], canSelfPublish: false, ...ready });
    expect(progress.action).toMatchObject({ kind: 'request', label: 'Request approval' });
  });

  it('T-SELF-15 approved by someone else after a request: Publish, as before', () => {
    const approved = { status: 'approved', requested_by_name: 'Ravi Kumar', approved_by_name: 'Ananya Sen' };
    const progress = publishProgress({ flow: 'screen', permissions: APPROVER, canSelfPublish: true, ...ready, approval: approved, publishLabel: 'Publish (v1)' });
    expect(progress.action).toMatchObject({ kind: 'publish', label: 'Publish (v1)' });
  });
});
