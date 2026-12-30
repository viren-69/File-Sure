/**
 * Text normalization helpers for company search.
 * Handles lowercasing, punctuation removal, legal suffix canonicalization
 * (e.g., "Pvt Ltd" -> "private limited"), boilerplate filtering, and compact
 * space-stripped forms for spacing-insensitive matching.
 */

const SUFFIX_ALIASES = {
  pvt: 'private',
  priv: 'private',
  pvte: 'private',
  privt: 'private',
  privte: 'private',
  prvate: 'private',
  pivate: 'private',
  ltd: 'limited',
  lmtd: 'limited',
  limtd: 'limited',
  limted: 'limited',
  lmitd: 'limited',
  limtied: 'limited',
  co: 'company',
  corp: 'corporation',
  ind: 'india',
  inda: 'india',
  indai: 'india',
};

export const BOILERPLATE_TOKENS = new Set([
  'private',
  'limited',
  'india',
  'company',
  'corporation',
  'the',
  'and',
  'of',
]);

/**
 * Normalizes free text: lowercases, removes punctuation, expands common
 * corporate abbreviations, and collapses repeated whitespace.
 */
export function normalizeText(value = '') {
  const cleaned = String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((token) => SUFFIX_ALIASES[token] || token)
    .join(' ');
}

/**
 * Splits normalized text into non-empty word tokens.
 */
export function tokenize(normalizedValue = '') {
  return normalizedValue ? normalizedValue.split(' ').filter(Boolean) : [];
}

/**
 * Removes generic corporate boilerplate words (private, limited, india, etc.)
 * so ranking focuses on distinguishing brand and sector tokens.
 */
export function extractCoreTokens(tokens = []) {
  return tokens.filter((token) => !BOILERPLATE_TOKENS.has(token));
}

/**
 * Strips all whitespace for space-insensitive matching
 * (e.g. "blue peak" <-> "bluepeak", "kaveriyatrading" <-> "kaveriya trading").
 */
export function compactText(value = '') {
  return normalizeText(value).replace(/\s+/g, '');
}

/**
 * Normalizes a CIN / company number query: uppercase with spaces & hyphens stripped.
 */
export function normalizeCin(value = '') {
  return String(value)
    .toUpperCase()
    .replace(/[\s-]+/g, '')
    .trim();
}
