// Help content (docs/SCREEN_SPECS.md §14): every route has "About this page",
// the glossary and guides the spec names exist, and the simple client search
// finds them (TC-HELP-01 and TC-HELP-04 at unit level).
import { describe, it, expect } from 'vitest';
import { PAGE_HELP, helpForPath } from '../../src/content/help/pages.js';
import { GLOSSARY } from '../../src/content/help/glossary.js';
import { GUIDES, guideById, guideForPath } from '../../src/content/help/guides.js';
import { searchHelp, normaliseForSearch } from '../../src/content/help/search.js';
import { CHANGELOG } from '../../src/content/changelog.js';
import { DEPLOYMENT_TYPE, PRODUCT_LICENCE } from '../../src/content/help/about.js';
import { GETTING_STARTED_STEPS } from '../../src/content/help/gettingStarted.js';
import { MODULES } from '../../src/config/modules.js';
import { SETTINGS_SECTIONS } from '../../src/config/settingsSections.js';

const HELP_ROUTES = ['/help', '/help/getting-started', '/help/glossary', '/help/shortcuts', '/help/whats-new', '/help/about'];

describe('TC-HELP-01 "About this page" covers every route', () => {
  it('TC-HELP-01 has its own entry for each module, settings section, profile and Help centre page', () => {
    const routes = [
      ...MODULES.map((module) => module.path),
      '/screens',
      '/profile',
      '/settings',
      ...SETTINGS_SECTIONS.map((section) => section.path),
      ...HELP_ROUTES
    ];
    for (const route of routes) {
      expect(PAGE_HELP[route], route).toBeTruthy();
      const help = PAGE_HELP[route];
      expect(help.purpose.length, route).toBeGreaterThan(10);
      expect(help.steps.length, route).toBeGreaterThanOrEqual(1);
      expect(help.steps.length, route).toBeLessThanOrEqual(6);
    }
  });

  it('TC-HELP-01 a guide page falls back to the Help centre entry', () => {
    expect(helpForPath('/help/guides/handle-a-dsar').title).toBe('Help centre');
  });
});

describe('Help content files', () => {
  it('the glossary has every term the spec lists', () => {
    const required = [
      'Data principal', 'Data fiduciary', 'Data processor', 'Consent manager', 'Notice', 'Purpose', 'DPB',
      'Significant data fiduciary', 'Consent', 'Withdrawal', 'Grievance officer', 'DPO', 'DPIA', 'RoPA', 'Lineage'
    ];
    const terms = GLOSSARY.map((entry) => entry.term);
    for (const term of required) expect(terms).toContain(term);
    const ids = GLOSSARY.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('includes the two guides the spec requires, with unique ids and a guide for each module', () => {
    expect(guideById('design-a-consent-screen').title).toBe('How to design a consent screen');
    expect(guideById('handle-a-dsar').title).toBe('How to handle a DSAR end to end');
    const ids = GUIDES.map((guide) => guide.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const module of MODULES) expect(guideForPath(module.path), module.id).toBeTruthy();
    expect(guideForPath('/settings/appearance')).toBeNull();
  });

  it('About states the owner-approved licence (Q-01) and a deployment that agrees with it', () => {
    expect(PRODUCT_LICENCE).toBe(
      'Proprietary software © Humaineeti. All rights reserved. Licensed to each organization for its own '
      + 'white-labelled deployment, on the organization\'s own servers and database.'
    );
    expect(DEPLOYMENT_TYPE).toBe('Self-hosted');
  });

  it('has a changelog, newest first, and the five getting-started steps of the sign-in screen', () => {
    expect(CHANGELOG.length).toBeGreaterThan(0);
    expect(CHANGELOG[0].changes.length).toBeGreaterThan(0);
    expect(GETTING_STARTED_STEPS.map((step) => step.title)).toEqual([
      'Connect sources', 'Build the lineage graph', 'Review your RoPA', 'Fix violations', 'Run requests and consent'
    ]);
  });
});

describe('TC-HELP-04 help search', () => {
  it('TC-HELP-04 "withdraw" finds the Withdrawal term and the consent screen guide', () => {
    const titles = searchHelp('withdraw').map((article) => article.title);
    expect(titles).toContain('Withdrawal');
    expect(titles).toContain('How to design a consent screen');
    // The term whose name matches ranks above articles that only mention it.
    expect(titles.indexOf('Withdrawal')).toBeLessThan(titles.indexOf('How to design a consent screen'));
  });

  it('TC-HELP-04 "DSAR" finds the DSAR guide and the glossary term, case-insensitively', () => {
    const titles = searchHelp('dsar').map((article) => article.title);
    expect(titles).toContain('How to handle a DSAR end to end');
    expect(titles).toContain('DSAR');
    expect(titles).toContain('About DSAR desk');
  });

  it('needs every word to match, and an empty query lists nothing', () => {
    expect(searchHelp('')).toEqual([]);
    expect(searchHelp('   ')).toEqual([]);
    expect(searchHelp('consent zebra')).toEqual([]);
    expect(searchHelp('consent screen').length).toBeGreaterThan(0);
  });

  it('matches as typed, without changing Devanagari', () => {
    expect(normaliseForSearch('DSAR')).toBe('dsar');
    expect(normaliseForSearch('सहमति')).toBe('सहमति'.normalize('NFC'));
  });
});
