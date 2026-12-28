import { describe, it, expect, afterEach } from 'vitest';
import {
  DEFAULT_DEPLOYMENT_CONFIG, readDeploymentConfig, getDeploymentConfig, isModuleEnabled,
  supportContactAction, resetDeploymentConfigForTests
} from '../../src/config/deploymentConfig.js';
import { MODULE_IDS } from '../../src/config/modules.js';

afterEach(() => {
  delete window.__DPDP_DEPLOYMENT__;
  resetDeploymentConfigForTests();
});

describe('TC-UNIT-05 deploymentConfig defaults and validation', () => {
  it('TC-CFG-01 with no config, uses safe defaults: no org name, no badge, no links, every module on', () => {
    const config = getDeploymentConfig();
    expect(config.organisationName).toBeNull();
    expect(config.organisationLogo).toBeNull();
    expect(config.environmentLabel).toBeNull();
    expect(config.externalLinks).toEqual([]);
    expect(config.enabledModules).toEqual(MODULE_IDS);
    expect(config.supportContact.email).toBe('hello@humaineeti.ai');
  });

  it('TC-LOCK-03 with the default config nothing is locked', () => {
    for (const moduleId of MODULE_IDS) expect(isModuleEnabled(moduleId)).toBe(true);
  });

  it('reads a full config from window.__DPDP_DEPLOYMENT__', () => {
    window.__DPDP_DEPLOYMENT__ = {
      organisationName: 'Example Retail Pvt Ltd',
      organisationLogo: '/branding/logo.svg',
      supportContact: { email: 'privacy-desk@example.in' },
      enabledModules: ['monitor', 'consent'],
      environmentLabel: 'Staging',
      externalLinks: [{ label: 'Wiki', href: 'https://wiki.example.in' }],
      privacyUrl: '/privacy'
    };
    const config = getDeploymentConfig();
    expect(config.organisationName).toBe('Example Retail Pvt Ltd');
    expect(config.organisationLogo).toBe('/branding/logo.svg');
    expect(config.enabledModules).toEqual(['monitor', 'consent']);
    expect(isModuleEnabled('dsar')).toBe(false);
    expect(config.environmentLabel).toBe('Staging');
    expect(config.externalLinks).toEqual([{ label: 'Wiki', href: 'https://wiki.example.in' }]);
    expect(config.privacyUrl).toBe('/privacy');
  });

  it('drops anything malformed or off-origin and never throws', () => {
    const config = readDeploymentConfig({
      organisationName: 42,
      organisationLogo: 'https://cdn.example.com/logo.png',
      supportContact: { email: 'not-an-email' },
      enabledModules: ['monitor', 'unknown-module', 'monitor'],
      externalLinks: [{ label: 'Bad', href: 'javascript:alert(1)' }, 'nonsense'],
      termsUrl: 'ftp://example.com'
    });
    expect(config.organisationName).toBeNull();
    expect(config.organisationLogo).toBeNull();
    expect(config.supportContact).toEqual(DEFAULT_DEPLOYMENT_CONFIG.supportContact);
    expect(config.enabledModules).toEqual(['monitor']);
    expect(config.externalLinks).toEqual([]);
    expect(config.termsUrl).toBeNull();
    expect(readDeploymentConfig('nonsense')).toBe(DEFAULT_DEPLOYMENT_CONFIG);
    expect(readDeploymentConfig(null)).toBe(DEFAULT_DEPLOYMENT_CONFIG);
  });

  it('TC-LOCK-02 "Request access" uses the support contact: email first, then URL, then phone to copy', () => {
    expect(supportContactAction()).toMatchObject({ kind: 'link', label: 'hello@humaineeti.ai' });
    expect(supportContactAction().href).toMatch(/^mailto:hello@humaineeti\.ai\?subject=/);

    window.__DPDP_DEPLOYMENT__ = { supportContact: { url: 'https://humaineeti.ai/access' } };
    resetDeploymentConfigForTests();
    expect(supportContactAction()).toEqual({ kind: 'link', href: 'https://humaineeti.ai/access', label: 'https://humaineeti.ai/access' });

    window.__DPDP_DEPLOYMENT__ = { supportContact: { phone: '+91 80 0000 0000' } };
    resetDeploymentConfigForTests();
    expect(supportContactAction()).toEqual({ kind: 'copy', text: '+91 80 0000 0000', label: '+91 80 0000 0000' });
  });
});
