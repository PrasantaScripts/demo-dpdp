// Turns graph identifiers into readable labels (docs/DESIGN.md §4):
// "CustomerAccountRegistration" → "Customer account registration",
// "kyc_verification" → "KYC verification". Acronyms stay upper case.

const ACRONYMS = new Set([
  'PII', 'OTP', 'IP', 'DPB', 'DPBI', 'DPIA', 'DPO', 'DSAR', 'API', 'CRM', 'SMS', 'URL', 'ID', 'KYC',
  'PAN', 'UPI', 'GST', 'SDK', 'RCA', 'ROPA', 'UI', 'URI', 'JSON', 'CSV', 'PDF', 'IVR', 'OAUTH', 'SSO', 'IFSC'
]);

/** Splits PascalCase, camelCase, snake_case and kebab-case into words. */
function splitIdentifier(rawIdentifier) {
  return rawIdentifier
    .replace(/[_\-.]+/g, ' ')
    // "PIIData" → "PII Data", "OTPCode" → "OTP Code"
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    // "accountRegistration" → "account Registration", "Order2" stays together
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])(\d)/g, '$1 $2')
    .replace(/(\d)([A-Za-z])/g, '$1 $2')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Sentence-case label for a raw identifier. Text that already contains spaces
 * (a human-written title) is returned unchanged, so it is safe to call on
 * anything that might be an identifier.
 * @param {string|null|undefined} rawIdentifier
 * @returns {string}
 */
export function formatIdentifierLabel(rawIdentifier) {
  if (rawIdentifier === null || rawIdentifier === undefined) return '';
  const text = String(rawIdentifier).trim();
  if (text === '' || /\s/.test(text)) return text;

  const words = splitIdentifier(text);
  const labelled = [];
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    const upper = word.toUpperCase();
    if (ACRONYMS.has(upper)) {
      labelled.push(upper === 'ROPA' ? 'RoPA' : upper);
    } else if (index === 0) {
      labelled.push(word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
    } else {
      labelled.push(word.toLowerCase());
    }
  }
  return labelled.join(' ');
}
