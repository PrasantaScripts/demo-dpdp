// "New consent screen" starting points (owner decision D-08). Each fills in
// only the name and the languages: never purposes or data, which always come
// from the application's own purpose records. Every new screen is the consent
// banner and its preference centre (2026-12-22), so a starting point no
// longer picks a widget type, and "Preference centre" is no longer one: each
// screen comes with its own.

export const STARTING_POINTS = [
  {
    id: 'signup',
    title: 'Signup consent',
    description: 'Asked when someone creates an account.',
    name: 'Signup consent',
    languages: { en: true, hi: true }
  },
  {
    id: 'marketing',
    title: 'Marketing opt-in',
    description: 'For offers by email or SMS.',
    name: 'Marketing opt-in',
    languages: { en: true, hi: true }
  }
];

/**
 * The fields of an unsaved copy of a screen (D-08: duplicate is a copy made
 * here, saved later with the existing POST /consent-screens). The copy gets the
 * same languages, colour, launcher and purposes, and is the pair like every
 * new screen; translations, approval and versions stay with the original.
 */
export function duplicateFields(original) {
  const purposes = [];
  for (const purpose of original.purposes) {
    purposes.push({ ...purpose, items: purpose.items.map((item) => ({ ...item })) });
  }
  return {
    name: `${original.name} (copy)`,
    languages: { ...original.languages },
    purposes,
    extra: {
      accent_hex: original.accent_hex,
      logo_url: original.logo_url ?? null,
      launcher: { ...(original.launcher || { show: true, position: 'bottom-right' }) },
      template_key: original.template_key || 'default'
    }
  };
}
