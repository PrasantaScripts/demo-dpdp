// TC-UNIT-08: every token pair in docs/DESIGN.md §2.6 meets WCAG AA in both
// themes. Reads src/styles/tokens.css directly, so a token edit that breaks
// contrast fails here.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Vitest runs from web/ (jsdom has no file: import.meta.url).
const tokensCss = readFileSync(path.join(process.cwd(), 'src/styles/tokens.css'), 'utf8');

function readTokens(selector) {
  const start = tokensCss.indexOf(`${selector} {`);
  const block = tokensCss.slice(start, tokensCss.indexOf('\n}', start));
  const tokens = {};
  for (const match of block.matchAll(/--([a-z0-9-]+):\s*([0-9.]+)\s+([0-9.]+)\s+([0-9.]+);/g)) {
    tokens[match[1]] = [Number(match[2]), Number(match[3]), Number(match[4])];
  }
  for (const match of block.matchAll(/--([a-z0-9-]+-alpha):\s*([0-9.]+);/g)) {
    tokens[match[1]] = Number(match[2]);
  }
  return tokens;
}

const light = readTokens(':root');
const dark = { ...light, ...readTokens('.dark') };

function oklchToSrgb([lightness, chroma, hueDegrees]) {
  const hue = (hueDegrees * Math.PI) / 180;
  const labA = chroma * Math.cos(hue);
  const labB = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * labA + 0.2158037573 * labB) ** 3;
  const m = (lightness - 0.1055613458 * labA - 0.0638541728 * labB) ** 3;
  const s = (lightness - 0.0894841775 * labA - 1.291485548 * labB) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ];
  return linear.map((channel) => {
    const clamped = Math.min(1, Math.max(0, channel));
    return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
  });
}

function luminance(srgb) {
  const linear = srgb.map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** A token as sRGB over a surface, applying its -alpha when it has one. */
function colourOver(tokens, name, surface) {
  const base = oklchToSrgb(tokens[name]);
  const alpha = tokens[`${name}-alpha`] ?? 1;
  const under = oklchToSrgb(tokens[surface]);
  return base.map((channel, index) => alpha * channel + (1 - alpha) * under[index]);
}

const TEXT_PAIRS = [
  ['foreground', 'background'], ['foreground', 'card'], ['foreground', 'muted'], ['foreground', 'popover'],
  ['muted-foreground', 'background'], ['muted-foreground', 'card'], ['muted-foreground', 'muted'], ['muted-foreground', 'popover'],
  ['sidebar-foreground', 'sidebar'], ['sidebar-foreground', 'sidebar-accent'], ['muted-foreground', 'sidebar'],
  ['accent-foreground', 'accent'], ['primary-foreground', 'primary'], ['primary', 'card'],
  ['critical', 'card'], ['critical', 'critical-soft'], ['critical-on-solid', 'critical'],
  ['warning', 'card'], ['warning', 'warning-soft'],
  ['success', 'card'], ['success', 'success-soft'],
  ['info', 'card'], ['info', 'info-soft']
];
const UI_PAIRS = [
  ['input', 'card'], ['input', 'background'], ['ring', 'background'],
  ['chart-1', 'card'], ['chart-2', 'card'], ['chart-3', 'card'], ['chart-4', 'card'], ['chart-5', 'card']
];

for (const [themeName, tokens] of [['light', light], ['dark', dark]]) {
  describe(`TC-UNIT-08 contrast, ${themeName} theme`, () => {
    for (const [foregroundName, backgroundName] of TEXT_PAIRS) {
      it(`${foregroundName} on ${backgroundName} ≥ 4.5:1 (text)`, () => {
        const ratio = contrast(colourOver(tokens, foregroundName, backgroundName), oklchToSrgb(tokens[backgroundName]));
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const [foregroundName, backgroundName] of UI_PAIRS) {
      it(`${foregroundName} on ${backgroundName} ≥ 3:1 (UI boundary or graphic)`, () => {
        const ratio = contrast(colourOver(tokens, foregroundName, backgroundName), oklchToSrgb(tokens[backgroundName]));
        expect(ratio).toBeGreaterThanOrEqual(3);
      });
    }
  });
}
