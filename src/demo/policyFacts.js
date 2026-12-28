// What a policy text may say, taken from the records. Kept apart from the
// database module, which uses it to write the first texts.

export function legitimateUsesIn(purposes, applicationId) {
  return purposes
    .filter((purpose) => purpose.application_id === applicationId && purpose.status !== 'retired' && purpose.lawful_basis === 'legitimate_use')
    .sort((first, second) => first.title.localeCompare(second.title))
    .map((purpose) => ({
      purpose_key: purpose.key, title: purpose.title, clause: purpose.legitimate_use_clause,
      note: purpose.legitimate_use_note || '', items: [...purpose.pii_types], retention_text: purpose.retention_text || ''
    }));
}

/** What a text may say: taken from the records as they are (`source` is the database). */
export function policyFacts(document, source) {
  const { application_id: applicationId } = document;
  const own = (record) => record.application_id === applicationId;
  return {
    applicationId,
    applicationName: source.applications.find((application) => application.id === applicationId)?.name || '',
    purposes: source.purposes.filter((purpose) => own(purpose) && purpose.status !== 'retired' && purpose.lawful_basis !== 'legitimate_use'),
    uses: legitimateUsesIn(source.purposes, applicationId),
    recipients: source.vendors.filter((vendor) => own(vendor) && vendor.contract_status !== 'archived').map((vendor) => vendor.name),
    cookieRows: document.cookie_rows,
    launcherShown: source.screens.some((screen) => own(screen) && screen.version > 0 && screen.branding.launcher.show)
  };
}
