// "New consent screen" starting points (owner decision D-08). Each fills in
// only the name, the widget type and the languages: never purposes or data,
// which always come from the application's own purpose records. The banner
// (back since 2026-11-29) is ticked among the widget types on Basics.

export const STARTING_POINTS = [
  {
    id: 'signup',
    title: 'Signup consent',
    description: 'A pop-up when someone creates an account.',
    name: 'Signup consent',
    widgets: ['Consent modal'],
    languages: { en: true, hi: true }
  },
  {
    id: 'preference-centre',
    title: 'Preference centre',
    description: 'Where people see and withdraw what they agreed to.',
    name: 'Preference centre',
    widgets: ['Preference center'],
    languages: { en: true, hi: true }
  },
  {
    id: 'marketing',
    title: 'Marketing opt-in',
    description: 'A form inside a page, for offers by email or SMS.',
    name: 'Marketing opt-in',
    widgets: ['Embedded form'],
    languages: { en: true, hi: true }
  }
];

/**
 * The fields of an unsaved copy of a screen (D-08: duplicate is a copy made
 * here, saved later with the existing POST /consent-screens). The copy gets the
 * same widget types, languages, colour and purposes; translations, approval
 * and versions stay with the original.
 */
export function duplicateFields(original, members) {
  const purposes = [];
  for (const purpose of original.purposes) {
    purposes.push({ ...purpose, items: purpose.items.map((item) => ({ ...item })) });
  }
  return {
    name: `${original.name} (copy)`,
    widgets: members.map((member) => member.widget),
    languages: { ...original.languages },
    purposes,
    extra: { accent_hex: original.accent_hex, logo_url: original.logo_url ?? null, template_key: original.template_key || 'default' }
  };
}
