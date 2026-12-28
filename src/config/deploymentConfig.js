import { MODULE_IDS, moduleForPath } from './modules.js';

/**
 * Per-deployment settings (docs/ARCHITECTURE.md §8). Each self-hosted
 * deployment edits public/deployment-config.js, which sets
 * window.__DPDP_DEPLOYMENT__ before the app starts. Every key is optional;
 * anything missing or malformed falls back to the default, so a broken file
 * never breaks the app.
 *
 * @typedef {Object} SupportContact
 * @property {string|null} email
 * @property {string|null} url
 * @property {string|null} phone
 *
 * @typedef {Object} DeploymentConfig
 * @property {string|null} organisationName  shown as "Deployed for …"; null hides it
 * @property {string|null} organisationLogo  same-origin path only
 * @property {SupportContact} supportContact  Humaineeti access and support
 * @property {string[]} enabledModules        module ids (config/modules.js)
 * @property {string|null} environmentLabel  e.g. "Staging"; null hides the badge
 * @property {{ label: string, href: string }[]} externalLinks
 * @property {string|null} privacyUrl
 * @property {string|null} termsUrl
 */

/** @type {DeploymentConfig} */
export const DEFAULT_DEPLOYMENT_CONFIG = Object.freeze({
  organisationName: null,
  organisationLogo: null,
  supportContact: Object.freeze({ email: 'hello@humaineeti.ai', url: null, phone: null }),
  // Owner decision D-02 (2026-11-27): every module is enabled by default.
  enabledModules: Object.freeze([...MODULE_IDS]),
  environmentLabel: null,
  externalLinks: Object.freeze([]),
  privacyUrl: null,
  termsUrl: null
});

function cleanText(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed.slice(0, 120);
}

function isSafeLink(value) {
  return typeof value === 'string' && /^(https?:\/\/|mailto:|\/)/i.test(value.trim());
}

/** Only paths on this origin: a remote logo would be a request off the network. */
function isSameOriginPath(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//');
}

function readSupportContact(raw) {
  const fallback = DEFAULT_DEPLOYMENT_CONFIG.supportContact;
  if (!raw || typeof raw !== 'object') return fallback;
  const email = typeof raw.email === 'string' && /^[^\s@]+@[^\s@]+$/.test(raw.email.trim()) ? raw.email.trim() : null;
  const url = isSafeLink(raw.url) ? raw.url.trim() : null;
  const phone = cleanText(raw.phone);
  if (!email && !url && !phone) return fallback;
  return { email, url, phone };
}

function readEnabledModules(raw) {
  if (!Array.isArray(raw)) return DEFAULT_DEPLOYMENT_CONFIG.enabledModules;
  const known = [];
  for (const moduleId of raw) {
    if (MODULE_IDS.includes(moduleId) && !known.includes(moduleId)) known.push(moduleId);
  }
  return known;
}

function readExternalLinks(raw) {
  if (!Array.isArray(raw)) return DEFAULT_DEPLOYMENT_CONFIG.externalLinks;
  const links = [];
  for (const link of raw) {
    if (link && cleanText(link.label) && isSafeLink(link.href)) links.push({ label: cleanText(link.label), href: link.href.trim() });
  }
  return links.slice(0, 8);
}

/**
 * Builds a DeploymentConfig from raw (untrusted) input.
 * @param {unknown} raw
 * @returns {DeploymentConfig}
 */
export function readDeploymentConfig(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_DEPLOYMENT_CONFIG;
  return Object.freeze({
    organisationName: cleanText(raw.organisationName),
    organisationLogo: isSameOriginPath(raw.organisationLogo) ? raw.organisationLogo : null,
    supportContact: readSupportContact(raw.supportContact),
    enabledModules: readEnabledModules(raw.enabledModules),
    environmentLabel: cleanText(raw.environmentLabel),
    externalLinks: readExternalLinks(raw.externalLinks),
    privacyUrl: isSafeLink(raw.privacyUrl) ? raw.privacyUrl.trim() : null,
    termsUrl: isSafeLink(raw.termsUrl) ? raw.termsUrl.trim() : null
  });
}

let cachedConfig = null;

/** The config for this deployment, read once from window.__DPDP_DEPLOYMENT__. */
export function getDeploymentConfig() {
  if (!cachedConfig) {
    const raw = typeof window === 'undefined' ? undefined : window.__DPDP_DEPLOYMENT__;
    cachedConfig = readDeploymentConfig(raw);
  }
  return cachedConfig;
}

export function isModuleEnabled(moduleId) {
  return getDeploymentConfig().enabledModules.includes(moduleId);
}

/** The best way to reach Humaineeti: an href to open, or text to copy. */
export function supportContactAction() {
  const contact = getDeploymentConfig().supportContact;
  if (contact.email) return { kind: 'link', href: `mailto:${contact.email}?subject=${encodeURIComponent('DPDP Service Desk access')}`, label: contact.email };
  if (contact.url) return { kind: 'link', href: contact.url, label: contact.url };
  return { kind: 'copy', text: contact.phone, label: contact.phone };
}

/** For tests only: forget the cached config so a new window value is read. */
export function resetDeploymentConfigForTests() {
  cachedConfig = null;
}

/** Whether the module that owns `path` is enabled (paths outside modules always are). */
export function isPathEnabled(path) {
  const module = moduleForPath(path);
  return !module || isModuleEnabled(module.id);
}
