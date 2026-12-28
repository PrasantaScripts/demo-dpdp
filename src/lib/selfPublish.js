// "Approve & publish" (2026-11-12): an Organization Admin or DPO approves
// and publishes their own change in one step. By role only — someone given
// "Final approval" as an extra permission still sends a request. The server
// checks the same (consent_screens / notices .self_publish).
const SELF_PUBLISH_ROLES = new Set(['OrgAdmin', 'DPO']);

export function canSelfPublish(user) {
  return (user?.roles || []).some((assignment) => SELF_PUBLISH_ROLES.has(assignment.role));
}
