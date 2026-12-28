// The Consent vault page's figures and rows, from /consent/summary
// (docs/SCREEN_SPECS.md §16). Pure functions.
//
// T-VAULT-112.
import { describe, it, expect } from 'vitest';
import { vaultFigures, toPurposeRows, toPiiRows, drillTotal, pageRangeText } from '../../src/features/vault/vaultRows.js';

const SUMMARY = {
  total_consents: 5,
  purposes: [
    { purpose_key: 'kyc', title: 'KYC', count: 3, withdrawn: 1, pii_types: ['AadhaarNumber', 'PANNumber'], retention_text: '8 years' },
    { purpose_key: 'pay', title: '', count: 2, withdrawn: 0, pii_types: ['PANNumber'], retention_text: '' }
  ],
  pii_cloud: [
    { pii_type: 'AadhaarNumber', category: 'Government ID', count: 3 },
    { pii_type: 'PANNumber', category: 'Government ID', count: 5 }
  ]
};

describe('T-VAULT-112 vault figures and rows', () => {
  it('T-VAULT-112 counts accepted, withdrawn and the withdrawal rate over every answer', () => {
    expect(vaultFigures(SUMMARY)).toEqual({ active: 5, withdrawn: 1, withdrawalRate: (1 / 6) * 100, purposes: 2, piiTypes: 2 });
  });

  it('T-VAULT-112 an empty vault has no withdrawal rate rather than a division by zero', () => {
    expect(vaultFigures({ total_consents: 0, purposes: [], pii_cloud: [] }).withdrawalRate).toBeNull();
    expect(vaultFigures(null)).toEqual({ active: 0, withdrawn: 0, withdrawalRate: null, purposes: 0, piiTypes: 0 });
  });

  it('T-VAULT-112 a purpose row falls back to its key for a title, and carries its share of answers withdrawn', () => {
    const rows = toPurposeRows(SUMMARY);
    expect(rows[1].title).toBe('pay');
    expect(rows[0]).toMatchObject({ id: 'kyc', accepted: 3, withdrawn: 1, piiCount: 2, withdrawalRate: 25 });
  });

  it('T-VAULT-112 a PII row lists the purposes that collect it, by title', () => {
    const rows = toPiiRows(SUMMARY);
    expect(rows.find((row) => row.id === 'PANNumber').collectedBy).toEqual(['KYC', 'pay']);
    expect(rows.find((row) => row.id === 'AadhaarNumber').collectedBy).toEqual(['KYC']);
  });

  it('T-VAULT-112 the total people behind a drill-down and the range being shown', () => {
    expect(drillTotal({ kind: 'purpose', active: 60, withdrawn: 2 })).toBe(62);
    expect(drillTotal({ kind: 'pii', consents: 3, withdrawn: 1 })).toBe(4);
    expect(pageRangeText({ offset: 50, shown: 12, total: 62 })).toBe('51–62 of 62');
    expect(pageRangeText({ offset: 0, shown: 0, total: 0 })).toBe('0 of 0');
  });
});
