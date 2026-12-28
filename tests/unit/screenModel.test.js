// The consent designer's working copy and its save body
// (web/src/features/consent/designer/screenModel.js): how a purpose's
// retention goes in and comes back out (B-9, REDESIGN_NOTES §8.3).
import { describe, it, expect } from 'vitest';
import { apiBody, purposeBlockFrom, retentionLine } from '../../src/features/consent/designer/screenModel.js';

function screenWithPurposes(purposes) {
  return {
    application_id: 'app-e', name: 'Sign Up', translated_names: [], widget: 'Consent modal',
    accent_hex: '#e05a00', logo_url: null, template_key: 'default', languages: { en: true }, purposes
  };
}

describe('B-9 an empty purpose retention stays empty', () => {
  it('B-9 retentionLine keeps a set retention and leaves an empty one empty', () => {
    expect(retentionLine('8 years (RBI)')).toBe('Retention: 8 years (RBI)');
    expect(retentionLine('')).toBe('');
    expect(retentionLine(null)).toBe('');
    expect(retentionLine(undefined)).toBe('');
  });

  it('B-9 a catalogue purpose without retention is sent as retention_text "", one with it unchanged', () => {
    const withRetention = purposeBlockFrom({ key: 'kyc_verification', title: 'KYC', pii_types: ['PANNumber'], retention_text: '8 years (RBI)' }, {});
    const withoutRetention = purposeBlockFrom({ key: 'payment_processing', title: 'Payments', pii_types: [], retention_text: '' }, {});
    const body = apiBody(screenWithPurposes([withRetention, withoutRetention]));
    const sent = body.purpose_blocks.en.map((block) => block.retention_text);
    expect(sent).toEqual(['8 years (RBI)', '']);
  });

  it('B-9 a /ui/consent purpose with the "Retention:" prefix is sent without it', () => {
    const body = apiBody(screenWithPurposes([
      { key: 'marketing', title: 'Marketing', desc: '', items: [], retention: 'Retention: Until consent withdrawn' }
    ]));
    expect(body.purpose_blocks.en[0].retention_text).toBe('Until consent withdrawn');
  });
});
