// Adds an entry to Settings → Audit log for an action taken in the demo.
import { db, newId } from '../db.js';
import { DEMO_USER } from '../data/company.js';

export function recordAudit(action, collection, code, before, after) {
  const timestamp = new Date().toISOString();
  db.auditEntries.unshift({
    _id: newId('audit'),
    tenant_id: db.organization.id,
    actor: { user_id: DEMO_USER.id, api_key_id: null, system: false },
    action,
    target: { collection, id: code, code },
    before,
    after,
    timestamp,
    created_at: timestamp
  });
}
