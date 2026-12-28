// Policy documents as the API returns them.
import { blanksIn, DOCUMENT_KINDS } from '@/lib/policies.js';
import { db } from '../db.js';
import { legitimateUsesIn, policyFacts as factsFrom } from '../policyFacts.js';
import { applicationNameOf } from './shared.js';

export const POLICY_KINDS = [...DOCUMENT_KINDS, 'legitimate_uses'];

export function policyOf(applicationId, kind) {
  return db.policies.find((document) => document.application_id === applicationId && document.kind === kind) || null;
}

/** The application's purposes that need no consent (Section 7), by title. */
export function legitimateUsesOf(applicationId) {
  return legitimateUsesIn(db.purposes, applicationId);
}

export function policyFacts(document) {
  return factsFrom(document, db);
}

export function publicPolicy(document) {
  const blanks = [];
  for (const body of Object.values(document.body_by_language)) {
    for (const blank of blanksIn(body)) if (!blanks.includes(blank)) blanks.push(blank);
  }
  const answer = {
    ...JSON.parse(JSON.stringify(document)),
    application_name: applicationNameOf(document.application_id),
    generated: document.generated
      ? { by: 'ai', model: document.generated.model, generated_at: document.generated.generated_at, has_original: Boolean(document.generated.original) }
      : null,
    blanks,
    status: document.version > 0 ? 'published' : 'draft',
    // The real app serves published texts on a public page. The demo has no
    // server, so the card opens `published` in a dialog instead.
    public_url: null
  };
  if (document.kind === 'legitimate_uses') {
    answer.uses_now = legitimateUsesOf(document.application_id);
    answer.published_uses = document.published?.uses || [];
  }
  return answer;
}
