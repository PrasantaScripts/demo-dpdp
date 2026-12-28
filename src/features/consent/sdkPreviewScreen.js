// The screen being edited, in the shape GET /sdk/v1/screens sends it to the
// SDK (server/src/controllers/sdkConsentController.js sdkScreen), so the SDK
// can draw the live preview exactly as it draws the published widget
// (SdkPreview.jsx, 2026-11-12).
import { itemLabels } from '../../lib/piiWords.js';
import { previewCss } from './SdkPreview.jsx';

const WIDGET_TYPES = { 'Consent modal': 'modal', 'Embedded form': 'form', 'Preference center': 'prefcenter', 'Consent banner': 'banner' };

/**
 * @param {object} input
 * @param {object} input.screen          the editor's working copy (designer/useConsentDesigner.js)
 * @param {object} input.design          its design document (normalizeDesign)
 * @param {string} input.accentHex       the chosen brand accent
 * @param {string|null} [input.logoUrl]  the screen's logo (Branding step)
 * @param {string} input.language        the language being previewed
 * @param {Function} input.noticeFor     purpose key → the notice published for it, or null
 * @param {'desktop'|'mobile'} [input.device]  the preview frame
 */
export function sdkPreviewScreen({ screen, design, accentHex, logoUrl = null, language, noticeFor, device = 'desktop' }) {
  const english = (screen.purposes || []).map((purpose) => {
    const notice = noticeFor(purpose.key);
    return {
      purpose_key: purpose.key,
      title: purpose.title || purpose.key,
      activity: purpose.desc || '',
      // Read-only screens from the analysis run carry their own item list.
      items: purpose.preview_items || (purpose.items || []).filter((item) => item.on).map((item) => item.label),
      retention_text: (purpose.retention || '').replace(/^Retention:\s*/, ''),
      notice: notice ? { id: notice.id, version: notice.version, title: notice.title, body: notice.body_by_language?.en || '' } : null
    };
  });

  const purposeBlocks = { en: english };
  const names = [{ en: screen.name }];
  if (language !== 'en') {
    // The translation, where there is one; the SDK falls back to English per field.
    const translated = screen.translated_blocks?.[language] || [];
    purposeBlocks[language] = english.map((block) => {
      const local = translated.find((entry) => entry.purpose_key === block.purpose_key) || {};
      const notice = noticeFor(block.purpose_key);
      return {
        purpose_key: block.purpose_key,
        title: local.title || '',
        activity: local.activity || '',
        items: block.items,
        retention_text: local.retention_text || '',
        notice: notice ? { id: notice.id, version: notice.version, title: notice.title, body: notice.body_by_language?.[language] || '' } : null
      };
    });
    // translated_names: [{ hi: '…' }, { ta: '…' }]
    const localName = (screen.translated_names || []).find((entry) => entry && language in entry)?.[language];
    if (localName) names.push({ [language]: localName });
  }

  const items = english.flatMap((block) => block.items);
  const labels = itemLabels(items, language);
  return {
    display_id: screen.id,
    name: names,
    widget_type: WIDGET_TYPES[screen.widget] || 'modal',
    languages: { en: true, [language]: true },
    languages_available: [language],
    item_labels: Object.keys(labels).length ? { [language]: labels } : {},
    branding: { accent_hex: accentHex || '#e05a00', logo_url: logoUrl || null },
    design: { ...design, css: `${design.css || ''}\n${previewCss(device)}` },
    purpose_blocks: purposeBlocks
  };
}
