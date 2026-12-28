import { describe, it, expect } from 'vitest';
import { decodeDisplayText } from '../../src/lib/decodeDisplayText.js';

describe('TC-UNIT-07 decodeDisplayText', () => {
  it('TC-UNIT-07 decodes the named entities seen in database content', () => {
    expect(decodeDisplayText('Privacy notice &mdash; v2')).toBe('Privacy notice — v2');
    expect(decodeDisplayText('2024&ndash;2026')).toBe('2024–2026');
    expect(decodeDisplayText('Terms &amp; conditions')).toBe('Terms & conditions');
    expect(decodeDisplayText('&lt;script&gt;')).toBe('<script>');
    expect(decodeDisplayText('&quot;Marketing&quot;')).toBe('"Marketing"');
  });

  it('TC-UNIT-07 decodes numeric entities, decimal and hex', () => {
    expect(decodeDisplayText('It&#39;s')).toBe("It's");
    expect(decodeDisplayText('It&#x27;s')).toBe("It's");
    expect(decodeDisplayText('A&#8212;B')).toBe('A—B');
    expect(decodeDisplayText('A&#x2014;B')).toBe('A—B');
  });

  it('TC-UNIT-07 removes escape backslashes before quotes', () => {
    expect(decodeDisplayText("Shown under \\'For You\\'")).toBe("Shown under 'For You'");
    expect(decodeDisplayText('Say \\"yes\\"')).toBe('Say "yes"');
  });

  it('TC-UNIT-07 leaves Devanagari, Bengali and normal text untouched', () => {
    expect(decodeDisplayText('सुनीता शर्मा')).toBe('सुनीता शर्मा');
    expect(decodeDisplayText('আমার তথ্য')).toBe('আমার তথ্য');
    expect(decodeDisplayText('Plain text, 100% fine & clear')).toBe('Plain text, 100% fine & clear');
    expect(decodeDisplayText('C:\\path\\to')).toBe('C:\\path\\to');
  });

  it('TC-UNIT-07 leaves unknown or invalid entities as they are', () => {
    expect(decodeDisplayText('&unknown; &#0; &#xD800;')).toBe('&unknown; &#0; &#xD800;');
  });

  it('TC-UNIT-07 decodes in a single pass', () => {
    expect(decodeDisplayText('&amp;mdash;')).toBe('&mdash;');
  });

  it('TC-UNIT-07 is null-safe and stringifies other values', () => {
    expect(decodeDisplayText(null)).toBe('');
    expect(decodeDisplayText(undefined)).toBe('');
    expect(decodeDisplayText('')).toBe('');
    expect(decodeDisplayText(42)).toBe('42');
  });
});
