// Colours the widget derives from the customer's accent, so any brand colour
// stays legible: the text on an accent button, the accent used as text, and
// the soft tint behind a purpose that is switched on.
//
// Worked out here rather than in CSS because relative colour syntax and
// color-mix() are missing from some of the browsers the SDK supports
// (Safari 15). Only hex colours can be read; anything else keeps the CSS
// fallbacks in styles.js.

const WHITE = { r: 255, g: 255, b: 255 };
const DARK_INK = { r: 22, g: 19, b: 15 };
const MINIMUM_TEXT_CONTRAST = 4.5; // WCAG AA, normal text

export function parseHex(value) {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(String(value || '').trim());
  if (!match) return null;
  let digits = match[1];
  if (digits.length === 3) digits = digits.split('').map((digit) => digit + digit).join('');
  return {
    r: parseInt(digits.slice(0, 2), 16),
    g: parseInt(digits.slice(2, 4), 16),
    b: parseInt(digits.slice(4, 6), 16)
  };
}

export function toHex({ r, g, b }) {
  const part = (channel) => Math.round(channel).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

// WCAG 2 relative luminance.
function luminance({ r, g, b }) {
  const linear = (channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function contrastRatio(first, second) {
  const lighter = Math.max(luminance(first), luminance(second));
  const darker = Math.min(luminance(first), luminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

// `weight` of `first`, the rest of `second`.
function mix(first, second, weight) {
  return {
    r: first.r * weight + second.r * (1 - weight),
    g: first.g * weight + second.g * (1 - weight),
    b: first.b * weight + second.b * (1 - weight)
  };
}

/** White on the accent when it reads at 4.5:1, otherwise near-black. */
export function textOnAccent(accentHex) {
  const accent = parseHex(accentHex);
  if (!accent) return '#ffffff';
  if (contrastRatio(accent, WHITE) >= MINIMUM_TEXT_CONTRAST) return '#ffffff';
  return contrastRatio(accent, DARK_INK) > contrastRatio(accent, WHITE) ? toHex(DARK_INK) : '#ffffff';
}

/**
 * The accent as a text colour on `backgroundHex`: the accent itself when it
 * already reads at 4.5:1, otherwise the accent darkened step by step until it
 * does (a pale brand colour still names its links and states in its own hue).
 */
export function accentInk(accentHex, backgroundHex = '#ffffff') {
  const accent = parseHex(accentHex);
  const background = parseHex(backgroundHex) || WHITE;
  if (!accent) return null;
  let candidate = accent;
  for (let step = 1; step <= 20 && contrastRatio(candidate, background) < MINIMUM_TEXT_CONTRAST; step += 1) {
    candidate = mix(DARK_INK, accent, step * 0.05);
  }
  return toHex(candidate);
}

// The accent the screen is drawn in: the screen's own branding wins over the
// design's accent, as in screen.js cssVariables().
function resolvedAccent(design, screen) {
  const branded = screen?.branding?.accent_hex;
  if (typeof branded === 'string' && parseHex(branded)) return branded;
  return design?.styles?.accent || '#e05a00';
}

/**
 * The derived colours as CSS variables, for the widget's frame element.
 * Empty when the accent is not a hex colour (the CSS fallbacks then apply).
 */
export function accentVariables(design, screen) {
  const accent = parseHex(resolvedAccent(design, screen));
  if (!accent) return '';
  const surface = parseHex(design?.styles?.surface) || WHITE;
  const soft = mix(accent, surface, 0.1);
  const line = mix(accent, surface, 0.42);
  // The switch's thumb stays white on any accent it stands out from (3:1,
  // WCAG 1.4.11); only a very pale accent gets a dark thumb.
  const thumb = contrastRatio(accent, WHITE) >= 3 ? '#ffffff' : toHex(DARK_INK);
  return [
    `--on-accent: ${textOnAccent(toHex(accent))}`,
    `--accent-thumb: ${thumb}`,
    // Measured on the soft tint, the darker of the two backgrounds it sits on.
    `--accent-ink: ${accentInk(toHex(accent), toHex(soft))}`,
    `--accent-soft: ${toHex(soft)}`,
    `--accent-line: ${toHex(line)}`
  ].join('; ');
}
