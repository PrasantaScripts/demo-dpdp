import { describe, it, expect } from 'vitest';
import { formatIdentifierLabel } from '../../src/lib/formatIdentifierLabel.js';
import { severityTone, statusTone, statusLabel } from '../../src/lib/statusTone.js';

describe('TC-UNIT-01 formatIdentifierLabel', () => {
  it('turns PascalCase and camelCase into sentence case', () => {
    expect(formatIdentifierLabel('CustomerAccountRegistration')).toBe('Customer account registration');
    expect(formatIdentifierLabel('TransactionalOrderCommunication')).toBe('Transactional order communication');
    expect(formatIdentifierLabel('emailAddress')).toBe('Email address');
  });

  it('keeps acronyms upper case, including at the start and run together', () => {
    expect(formatIdentifierLabel('PIIDataExport')).toBe('PII data export');
    expect(formatIdentifierLabel('SendOTPCode')).toBe('Send OTP code');
    expect(formatIdentifierLabel('IPAddress')).toBe('IP address');
    expect(formatIdentifierLabel('kyc_verification')).toBe('KYC verification');
    expect(formatIdentifierLabel('DPIAReview')).toBe('DPIA review');
    expect(formatIdentifierLabel('ropa-entry')).toBe('RoPA entry');
  });

  it('separates digits and handles snake and kebab case', () => {
    expect(formatIdentifierLabel('Order2Delivery')).toBe('Order 2 delivery');
    expect(formatIdentifierLabel('marketing_emails')).toBe('Marketing emails');
    expect(formatIdentifierLabel('location-based-offers')).toBe('Location based offers');
  });

  it('leaves human text and empty values alone', () => {
    expect(formatIdentifierLabel('Already a title')).toBe('Already a title');
    expect(formatIdentifierLabel('')).toBe('');
    expect(formatIdentifierLabel(null)).toBe('');
    expect(formatIdentifierLabel(undefined)).toBe('');
    expect(formatIdentifierLabel('कमला')).toBe('कमला');
  });
});

describe('TC-UNIT-02 severity and status → tone', () => {
  it('maps every severity, critical solid and high soft', () => {
    expect(severityTone('critical')).toBe('critical-solid');
    expect(severityTone('High')).toBe('critical');
    expect(severityTone('medium')).toBe('warning');
    expect(severityTone('low')).toBe('neutral');
    expect(severityTone('unknown')).toBe('neutral');
  });

  it('maps statuses by meaning, whatever their spelling', () => {
    expect(statusTone('overdue')).toBe('critical');
    expect(statusTone('pending_approval')).toBe('warning');
    expect(statusTone('Needs rework')).toBe('warning');
    expect(statusTone('published')).toBe('success');
    expect(statusTone('In progress')).toBe('info');
    expect(statusTone('in_progress')).toBe('info');
    expect(statusTone('archived')).toBe('neutral');
    expect(statusTone(undefined)).toBe('neutral');
  });

  it('labels raw status values in sentence case', () => {
    expect(statusLabel('pending_approval')).toBe('Pending approval');
    expect(statusLabel('PUBLISHED')).toBe('Published');
    expect(statusLabel(null)).toBe('');
  });
});
