import { useCallback, useEffect, useState } from 'react';
import * as policiesApi from '@/api/policies.api.js';
import * as consentApi from '@/api/consent.api.js';
import { SCHEDULED_LANGUAGES } from '@/fixtures/languages.js';

// What the Policies & legal page shows for one application: its four
// documents, its purposes (for the uses without consent), and the languages
// its consent screens use — what Translate fills, so the documents read in
// the same languages as the screens that link to them.

/** The languages any of the screens offers, besides English, in the usual order. */
function screenLanguagesOf(screens) {
  const used = new Set();
  for (const screen of screens || []) {
    if (screen.status === 'archived') continue;
    for (const [code, on] of Object.entries(screen.languages || {})) if (on) used.add(code);
  }
  return SCHEDULED_LANGUAGES.map((language) => language.code).filter((code) => code !== 'en' && used.has(code));
}

export function usePoliciesData(applicationId) {
  const [state, setState] = useState({ status: 'loading', documents: {}, purposes: [], screenLanguages: [] });

  const load = useCallback(async () => {
    if (!applicationId) return;
    setState((current) => ({ ...current, status: 'loading' }));
    try {
      const [documents, purposes, screens] = await Promise.all([
        policiesApi.listPolicies(applicationId),
        consentApi.listPurposes({ application_id: applicationId }),
        consentApi.listScreens({ application_id: applicationId }).catch(() => [])
      ]);
      setState({
        status: 'ready',
        documents: Object.fromEntries(documents.map((document) => [document.kind, document])),
        purposes: purposes.filter((purpose) => purpose.status !== 'retired'),
        screenLanguages: screenLanguagesOf(screens)
      });
    } catch {
      setState((current) => ({ ...current, status: 'error' }));
    }
  }, [applicationId]);

  useEffect(() => { load(); }, [load]);

  // After a save: the server's answer is the document now.
  const replaceDocument = useCallback((document) => {
    setState((current) => ({ ...current, documents: { ...current.documents, [document.kind]: document } }));
  }, []);

  // A purpose changed or was added, so the list of uses without consent did
  // too: read that document again for its `uses_now`.
  const replacePurpose = useCallback(async (purpose) => {
    setState((current) => {
      const exists = current.purposes.some((entry) => entry.id === purpose.id);
      const purposes = exists
        ? current.purposes.map((entry) => (entry.id === purpose.id ? { ...entry, ...purpose } : entry))
        : [...current.purposes, purpose];
      return { ...current, purposes };
    });
    try {
      const documents = await policiesApi.listPolicies(applicationId);
      const uses = documents.find((document) => document.kind === 'legitimate_uses');
      if (uses) replaceDocument(uses);
    } catch {
      // The list catches up on the next visit.
    }
  }, [applicationId, replaceDocument]);

  return { ...state, reload: load, replaceDocument, replacePurpose };
}
