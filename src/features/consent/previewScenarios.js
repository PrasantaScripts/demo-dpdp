// The states the live preview can show the widget in. Each one is set up the
// way a real visitor would reach it — with the person's current consent, then
// switches moved or a button pressed — so the SDK draws it exactly as it would
// in the application. Nothing is saved: the preview's send() never calls the
// server.

const FIRST_VISIT = [
  { id: 'first', label: 'First visit' },
  { id: 'chosen', label: 'Purposes chosen' },
  { id: 'failed', label: 'Save failed' }
];

const PREFERENCE_CENTRE = [
  { id: 'none', label: 'No answers yet' },
  { id: 'given', label: 'Consent given' },
  { id: 'withdrawing', label: 'Withdrawing' }
];

const BANNER = [
  { id: 'bar', label: 'Banner' },
  { id: 'manage', label: 'Manage preferences' },
  { id: 'failed', label: 'Save failed' }
];

/** The states on offer for a widget drawn as `kind`: 'ask', 'prefcenter' or 'banner'. */
export function scenariosFor(kind) {
  if (kind === 'prefcenter') return PREFERENCE_CENTRE;
  if (kind === 'banner') return BANNER;
  return FIRST_VISIT;
}

/** A state that exists for `mode`: the one asked for, else the first. */
export function scenarioFor(mode, wanted) {
  const options = scenariosFor(mode);
  return options.some((option) => option.id === wanted) ? wanted : options[0].id;
}

function flip(input) {
  input.checked = !input.checked;
  input.dispatchEvent(new Event('change'));
}

/**
 * What renderScreen needs for one state: the consent the person holds, and
 * what to do once it is drawn.
 *
 * @param {string} scenario   an id from scenariosFor()
 * @param {object} screen     the screen in the shape GET /sdk/v1/screens sends
 * @param {string} language
 * @returns {{ accepted: object, currentConsent: Array, failSave: string|null, after: Function }}
 */
export function scenarioSetup(scenario, screen, language) {
  const keys = (screen.purpose_blocks?.en || []).map((block) => block.purpose_key);
  const given = scenario === 'given' || scenario === 'withdrawing';
  const accepted = {};
  const currentConsent = [];
  if (given) {
    const today = new Date().toISOString();
    for (const key of keys) {
      accepted[key] = true;
      currentConsent.push({ purpose_key: key, status: 'accepted', updated_at: today });
    }
  }
  const strings = screen.design?.strings || {};
  const failSave = scenario === 'failed'
    ? (strings[language]?.save_failed || strings.en?.save_failed || 'Could not save your choices. Please try again.')
    : null;

  function after(root) {
    // The banner: open the full view, or press Accept all on a save that fails.
    if (scenario === 'manage') root?.querySelector('[data-action="manage"]')?.click();
    if (scenario === 'failed' && root?.querySelector('.banner-card')) {
      root.querySelector('[data-action="accept-all"]')?.click();
      return;
    }
    const first = root?.querySelector('input[data-purpose]');
    if (!first) return;
    if (scenario === 'chosen' || scenario === 'failed' || scenario === 'withdrawing') flip(first);
    if (scenario === 'failed') root.querySelector('[data-action="submit"]')?.click();
    // Save after switching a given purpose off: the confirmation opens.
    if (scenario === 'withdrawing') root.querySelector('[data-action="save"]')?.click();
  }
  return { accepted, currentConsent, failSave, after };
}
