// The consent designer and the application's policy documents (owner,
// 2026-12-22; docs/spec-deviations.md P-1..P-6): a legitimate use (S.7) is
// never offered as a switch; Branding says which documents the screens link
// to; the preview draws "More information" and "Uses without consent" as the
// SDK will. T-* IDs appear verbatim in test titles.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, within } from '@testing-library/react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../src/components/primitives/popover.jsx', () => import('./support/simplePopover.jsx'));

const { addCandidates } = await import('../src/features/consent/designer/screenModel.js');
const { previewPolicyOptions } = await import('../src/lib/policies.js');
const { PurposesStep } = await import('../src/features/consent/designer/steps/PurposesStep.jsx');
const { MoreInformationSummary } = await import('../src/features/consent/designer/steps/BrandingStep.jsx');
const { SdkPreview, previewCss } = await import('../src/features/consent/SdkPreview.jsx');
const { DEFAULT_DESIGN } = await import('../src/lib/screenDesign.js');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

afterEach(() => cleanup());

const purposes = [
  { id: 'p1', key: 'marketing', title: 'Marketing', status: 'active', lawful_basis: 'consent' },
  { id: 'p2', key: 'payroll', title: 'Payroll', status: 'active', lawful_basis: 'legitimate_use', legitimate_use_clause: '7(i)' },
  { id: 'p3', key: 'kyc', title: 'KYC', status: 'active' }
];
const noticeByPurpose = { marketing: { version: 1 }, payroll: { version: 1 }, kyc: { version: 0 } };

function documentFor(kind, fields = {}) {
  return {
    kind, enabled: false, source: 'text', url: null, title_by_language: {}, body_by_language: { en: '' },
    languages: ['en'], version: 0, ...fields
  };
}

describe('Legitimate uses in the designer', () => {
  it('T-LB-20 a legitimate use is not offered as a purpose to ask consent for', () => {
    const { candidates, withNotice, withoutNotice, legitimateUses } = addCandidates({ purposes, screenPurposes: [], noticeByPurpose });
    expect(candidates.map((c) => c.key)).toEqual(['marketing', 'kyc']);
    expect(withNotice.map((c) => c.key)).toEqual(['marketing']);
    expect(withoutNotice.map((c) => c.key)).toEqual(['kyc']);
    expect(legitimateUses.map((c) => c.key)).toEqual(['payroll']);
  });

  it('T-LB-21 Add purposes says which purposes are legitimate uses, and where they are listed', () => {
    const designer = {
      screen: { purposes: [] }, purposes, candidates: [], withNotice: [], withoutNotice: [], addKeys: [],
      legitimateUses: [{ key: 'payroll', title: 'Payroll' }],
      setAddChoices: () => {}, addPurposes: () => {}, removePurpose: () => {}, toggleItem: () => {}, addItem: () => {}
    };
    render(<MemoryRouter><TooltipProvider><PurposesStep designer={designer} /></TooltipProvider></MemoryRouter>);
    const note = screen.getByText(/Payroll is a legitimate use/);
    expect(note.textContent).toMatch(/not asked for on a consent screen/);
    expect(within(note.closest('p')).getByRole('link', { name: 'Policies & legal' }).getAttribute('href')).toBe('/notices/policies');
  });
});

describe('Policy documents in the designer', () => {
  it('T-POL-47 the preview shows the documents switched on, and the uses without consent once that list is on', async () => {
    const documents = [
      documentFor('privacy', { enabled: true, body_by_language: { en: 'Privacy policy\n\nWe keep it safe.', hi: 'गोपनीयता' }, languages: ['en', 'hi'], title_by_language: { en: 'Privacy policy', hi: 'गोपनीयता नीति' } }),
      documentFor('terms', { enabled: true, source: 'link', url: 'https://acme.in/terms' }),
      // Switched on but nothing written yet: there is nothing to open.
      documentFor('cookies', { enabled: true }),
      documentFor('legitimate_uses', { enabled: true, uses_now: [{ purpose_key: 'payroll', title: 'Payroll', clause: '7(i)', note: '', items: [], retention_text: '' }] })
    ];
    const { policies, legitimateUses, loadPolicy } = previewPolicyOptions(documents);
    expect(policies.map((p) => [p.kind, p.source])).toEqual([['privacy', 'text'], ['terms', 'link']]);
    expect(policies[0].title).toEqual({ en: 'Privacy policy', hi: 'गोपनीयता नीति' });
    expect(policies[1]).toMatchObject({ url: 'https://acme.in/terms', title: { en: 'Terms & conditions' } });
    expect(legitimateUses.map((use) => use.title)).toEqual(['Payroll']);
    await expect(loadPolicy('privacy', 'hi')).resolves.toMatchObject({ language: 'hi', body: 'गोपनीयता' });
    await expect(loadPolicy('privacy', 'bn')).resolves.toMatchObject({ language: 'en', title: 'Privacy policy' });

    const off = previewPolicyOptions([documentFor('legitimate_uses', { uses_now: [{ title: 'Payroll' }] })]);
    expect(off).toMatchObject({ policies: [], legitimateUses: [] });
  });

  it('T-POL-48 Branding lists what "More information" will link to', () => {
    const documents = [
      documentFor('privacy', { enabled: true, version: 2, published: { version: 2, enabled: true, source: 'text' } }),
      documentFor('terms'),
      documentFor('cookies', { enabled: true }),
      documentFor('legitimate_uses')
    ];
    render(<MemoryRouter><MoreInformationSummary documents={documents} /></MemoryRouter>);
    const list = screen.getByRole('list', { name: 'Documents on the consent screens' });
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Privacy policy · Published v2', 'Terms & conditions · Off', 'Cookie policy · Draft', 'Uses without consent · Off'
    ]);
    expect(screen.getByRole('link', { name: 'Open Policies & legal' }).getAttribute('href')).toBe('/notices/policies');
  });

  it('T-POL-48 the preview draws "More information" and "Uses without consent"', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const block = (key) => ({ purpose_key: key, title: `${key} title`, activity: '', items: ['Name'], retention_text: '', notice: null });
    const sdkScreen = {
      display_id: 'SCR-001', name: [{ en: 'Sign-up' }], widget_type: 'prefcenter', languages: { en: true }, languages_available: ['en'],
      item_labels: {}, branding: { accent_hex: '#e05a00', logo_url: null }, design: { ...DEFAULT_DESIGN, css: previewCss('desktop') },
      purpose_blocks: { en: [block('kyc')] }
    };
    const { policies, legitimateUses, loadPolicy } = previewPolicyOptions([
      documentFor('privacy', { enabled: true, body_by_language: { en: 'We keep it safe.' } }),
      documentFor('legitimate_uses', { enabled: true, uses_now: [{ purpose_key: 'payroll', title: 'Payroll', clause: '7(i)', note: '', items: [], retention_text: '' }] })
    ]);
    act(() => {
      root.render(<SdkPreview screen={sdkScreen} mode="prefcenter" language="en" applicationName="Acme" grievance={null}
        policies={policies} legitimateUses={legitimateUses} loadPolicy={loadPolicy} />);
    });
    const shadow = container.querySelector('[data-sdk-preview]').firstElementChild.shadowRoot;
    expect(shadow.querySelector('nav[data-more-info] [data-policy="privacy"]').textContent).toBe('Privacy policy');
    expect(shadow.querySelector('[data-legitimate-uses] [data-use="payroll"]')).not.toBeNull();
    act(() => root.unmount());
    container.remove();
  });
});
