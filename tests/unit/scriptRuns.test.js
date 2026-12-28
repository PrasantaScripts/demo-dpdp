// scriptRuns (web/src/lib/scriptRuns.js): the Devanagari and Bengali parts of
// mixed text get their own lang (TC-I18N-01, docs/DESIGN.md §4).
import { describe, expect, it } from 'vitest';
import { scriptRuns } from '../../src/lib/scriptRuns.js';

describe('scriptRuns', () => {
  it('splits an English phrase around a Hindi language name', () => {
    expect(scriptRuns('In-app (हिन्दी)')).toEqual([
      { text: 'In-app (', lang: null },
      { text: 'हिन्दी', lang: 'hi' },
      { text: ')', lang: null }
    ]);
  });

  it('keeps spaces inside a run while the same script goes on', () => {
    expect(scriptRuns('कमला बाई')).toEqual([{ text: 'कमला बाई', lang: 'hi' }]);
    expect(scriptRuns('সুমিতা ঘোষ')).toEqual([{ text: 'সুমিতা ঘোষ', lang: 'bn' }]);
  });

  it('tells Hindi and Bengali apart in one string', () => {
    expect(scriptRuns('हिन्दी, বাংলা')).toEqual([
      { text: 'हिन्दी', lang: 'hi' },
      { text: ', ', lang: null },
      { text: 'বাংলা', lang: 'bn' }
    ]);
  });

  it('leaves Latin text, digits and empty input as one unmarked run', () => {
    expect(scriptRuns('via Web form 2')).toEqual([{ text: 'via Web form 2', lang: null }]);
    expect(scriptRuns('')).toEqual([]);
    expect(scriptRuns(null)).toEqual([]);
  });
});
