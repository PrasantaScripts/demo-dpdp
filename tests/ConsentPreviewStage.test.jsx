// The consent designer's preview stage (2026-11-29): the widget on a host
// page, in a desktop window or a phone, in the state chosen — drawn by the
// SDK, with nothing sent anywhere.
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { SdkPreview, previewCss } from '../src/features/consent/SdkPreview.jsx';
import { PreviewStage } from '../src/features/consent/designer/PreviewStage.jsx';
import { scenarioFor, scenarioSetup, scenariosFor } from '../src/features/consent/previewScenarios.js';
import { BrandingStep } from '../src/features/consent/designer/steps/BrandingStep.jsx';
import { DEFAULT_DESIGN } from '../src/lib/screenDesign.js';

function block(key) {
  return { purpose_key: key, title: `${key} title`, activity: `${key} activity`, items: ['Name'], retention_text: '', notice: null };
}

function previewScreen(widgetType, device = 'desktop') {
  return {
    display_id: 'SCR-001', name: [{ en: 'Sign-up consent' }], widget_type: widgetType,
    languages: { en: true }, languages_available: ['en'], item_labels: {},
    branding: { accent_hex: '#e05a00', logo_url: null },
    design: { ...DEFAULT_DESIGN, css: previewCss(device) },
    purpose_blocks: { en: [block('kyc'), block('offers')] }
  };
}

let container;
let root;
function render(element) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => { root.render(element); });
}
afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
});

const widget = () => container.querySelector('[data-sdk-preview]')?.firstElementChild?.shadowRoot;

describe('Preview states', () => {
  // Two widget types since 2026-12-22: the banner's states and the preference
  // centre's, each ending with the launcher (the page once people answered).
  it('offers the banner\'s states and the preference centre\'s, each with the launcher', () => {
    expect(scenariosFor('prefcenter').map((s) => s.label)).toEqual(['No answers yet', 'Consent given', 'Withdrawing', 'Launcher']);
    // A state that does not exist for the widget falls back to its first one.
    expect(scenarioFor('banner', 'withdrawing')).toBe('bar');
    expect(scenarioFor('prefcenter', 'given')).toBe('given');
  });

  it('"Consent given" starts every purpose accepted, dated today', () => {
    const setup = scenarioSetup('given', previewScreen('prefcenter'), 'en');
    expect(setup.accepted).toEqual({ kyc: true, offers: true });
    expect(setup.currentConsent.map((entry) => entry.status)).toEqual(['accepted', 'accepted']);
    expect(setup.failSave).toBeNull();
  });

  it('"Withdrawing" draws the preference centre with a given purpose switched off and the confirmation open', () => {
    render(<SdkPreview screen={previewScreen('prefcenter')} mode="prefcenter" scenario="withdrawing" language="en" applicationName="apnaMarket" grievance={null} />);
    const shadow = widget();
    expect(shadow.querySelector('input[data-purpose="kyc"]').checked).toBe(false);
    expect(shadow.querySelector('[data-purpose-card="kyc"]').dataset.change).toBe('withdraw');
    expect(shadow.querySelector('.status').textContent).toMatch(/^Consent given/);
    // Save was pressed: the confirmation asks first, naming the purpose.
    expect(shadow.querySelector('[role="alertdialog"] .confirm-title').textContent).toBe('Withdraw your consent?');
    expect([...shadow.querySelectorAll('.confirm-list li')].map((li) => li.textContent)).toEqual(['kyc title']);
  });

  it('a banner has its own states: the bar, and Manage preferences opened', () => {
    expect(scenariosFor('banner').map((s) => s.label)).toEqual(['Banner', 'Manage preferences', 'Save failed', 'Launcher']);
    render(<SdkPreview screen={previewScreen('banner')} mode="ask" scenario="bar" language="en" applicationName="apnaMarket" grievance={null} />);
    expect(widget().querySelector('.banner .banner-card')).not.toBeNull();
    expect([...widget().querySelectorAll('.pair button')].map((b) => b.textContent)).toEqual(['Reject all', 'Accept all']);
    act(() => root.unmount());

    render(<SdkPreview screen={previewScreen('banner')} mode="ask" scenario="manage" language="en" applicationName="apnaMarket" grievance={null} />);
    expect(widget().querySelector('.banner')).toBeNull();
    expect(widget().querySelectorAll('input[role="switch"]')).toHaveLength(2);
  });

  it('"Save failed" shows the error and keeps the widget open, retry included', async () => {
    render(<SdkPreview screen={previewScreen('modal')} mode="ask" scenario="failed" language="en" applicationName="apnaMarket" grievance={null} />);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
    const shadow = widget();
    expect(shadow.querySelector('.message.error').textContent).toBe('Could not save your choices. Please try again.');
    expect(shadow.querySelector('[data-action="submit"]').disabled).toBe(false);
  });
});

describe('The stage', () => {
  it('a phone frame adds the SDK sheet rules; a desktop window does not', () => {
    expect(previewCss('mobile')).toContain('.overlay { align-items: flex-end;');
    expect(previewCss('desktop')).not.toContain('align-items: flex-end');
  });

  it('draws the widget over the host page, in a phone or a desktop window', () => {
    render(<PreviewStage device="mobile" hostTheme="dark" appName="apnaMarket" widget={<span data-widget="" />} />);
    const frame = container.querySelector('[data-device-frame]');
    expect(frame.dataset.deviceFrame).toBe('mobile');
    expect(frame.dataset.hostTheme).toBe('dark');
    // No embedded form (retired 2026-12-22): nothing sits inside the page.
    expect(container.querySelector('[data-host-slot]')).toBeNull();
    expect(container.querySelector('[data-widget]')).not.toBeNull();
    act(() => root.unmount());

    render(<PreviewStage device="desktop" hostTheme="light" appName="apnaMarket" widget={<span data-widget="" />} />);
    expect(container.querySelector('[data-device-frame]').dataset.deviceFrame).toBe('desktop');
    expect(container.querySelector('[data-widget]')).not.toBeNull();
  });
});

describe('Branding: the accent stays legible', () => {
  function renderBranding(accent) {
    const designer = { screen: { accent_hex: accent, rowKey: 'r1', logo_url: null }, editScreen: () => {} };
    render(<BrandingStep designer={designer} brandAccents={['#2e6e60', '#e05a00']} />);
    return container.querySelector('[data-accent-check]');
  }

  it('says the buttons use white text on a dark accent', () => {
    const check = renderBranding('#2e6e60');
    expect(check.dataset.accentCheck).toBe('#ffffff');
    expect(check.textContent).toContain('white text');
  });

  it('says why a light accent gets near-black text', () => {
    const check = renderBranding('#e05a00');
    expect(check.dataset.accentCheck).not.toBe('#ffffff');
    expect(check.textContent).toContain('white would be 3.7:1, under the 4.5:1 minimum');
  });
});
