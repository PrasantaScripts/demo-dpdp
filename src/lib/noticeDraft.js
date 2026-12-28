// The starting text for a notice, built from what is known about its purpose.
// Shared by Notice design ("Generate draft notice") and the New notice dialog,
// so the two can never drift apart.
//
// Every S.5(1) element is present — the data and purpose (i), withdrawal and
// the Grievance Officer (ii), the DPBI complaint route (iii) — so a notice
// created from this passes those design checks from the start. It states only
// what is true: English is the one language that exists when it is created.

// The Grievance Officer line: the contact saved in Settings → Organization, or a
// clear gap that the notice checks (N5) flag until it is filled in.
export function grievanceLine(contact) {
  const parts = [contact?.name, contact?.email, contact?.phone].map((p) => (p || '').trim()).filter(Boolean);
  return parts.length ? parts.join(' · ') : '(add an email or phone in Settings → Organization)';
}

export function buildNoticeDraft({ key, title, pii = [], purposeText, recipients, retention, org, appName, grievance }) {
  // No "DRAFT" in the text: this becomes the published notice verbatim. The
  // screens that show it as a draft say so in their own headings.
  return `PRIVACY NOTICE — ${title || key}
Data Fiduciary: ${org || 'your organization'} (${appName || 'application'})

1. What we collect and why  [S.5(1)(i)]
   Personal data: ${pii.join(', ') || '—'}
   Purpose: ${purposeText || title || key}

2. Who receives it
   ${recipients && recipients !== '—' ? recipients : 'None identified'}

3. How long we keep it
   ${retention || 'As stated in our privacy policy.'}

4. Your rights  [S.11–S.14]
   Access a summary of your data; correct or erase it; withdraw consent at any time, as easily as you gave it.  [S.5(1)(ii)]

5. Grievance & complaints
   Grievance Officer: ${grievanceLine(grievance)}
   If unsatisfied, complain to the Data Protection Board of India (DPBI).  [S.5(1)(iii)]

6. Languages
   This notice is available in English. Translations into the languages of the Eighth Schedule are being prepared.  [S.5(3)]`;
}
