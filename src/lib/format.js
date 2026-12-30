/**
 * Display formatting helpers for Indian currency (INR), incorporation dates,
 * company age, and safe React text highlighting (no raw HTML injection).
 */

const MONTH_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Formats INR paid-up capital in concise Indian units (Crores / Lakhs).
 */
export function formatCapitalShort(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return '—';

  if (num >= 10000000) {
    const crores = num / 10000000;
    return `₹${crores.toFixed(crores >= 10 ? 1 : 2)} Cr`;
  }
  if (num >= 100000) {
    const lakhs = num / 100000;
    return `₹${lakhs.toFixed(lakhs >= 10 ? 1 : 2)} L`;
  }
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Formats exact INR value using Indian digit grouping (e.g. ₹4,29,00,000).
 */
export function formatCapitalExact(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '—';
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a readable Indian legal format.
 */
export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return MONTH_FORMATTER.format(parsed);
}

/**
 * Returns a concise age label relative to the current date (e.g. "12 yrs").
 */
export function formatCompanyAge(isoDate) {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return '';

  const now = new Date();
  let years = now.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - parsed.getUTCMonth();
  const dayDiff = now.getUTCDate() - parsed.getUTCDate();
  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) years -= 1;

  if (years < 1) return '< 1 yr';
  if (years === 1) return '1 yr';
  return `${years} yrs`;
}

/**
 * Safely splits text into highlightable segments for matched query terms.
 * Returns [{ text, highlight }] so React renders safe <mark> elements.
 */
export function getHighlightSegments(text = '', terms = []) {
  if (!text) return [];
  const validTerms = Array.from(
    new Set(
      terms
        .map((t) => String(t || '').trim())
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (validTerms.length === 0) {
    return [{ text, highlight: false }];
  }

  const escaped = validTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex).filter((part) => part.length > 0);
  const lowerTerms = new Set(validTerms.map((t) => t.toLowerCase()));

  return parts.map((part) => ({
    text: part,
    highlight: lowerTerms.has(part.toLowerCase()),
  }));
}

/**
 * Safely truncates a user query for headings/messages so long or unbroken
 * inputs never break mobile or desktop layouts.
 */
export function truncateDisplayText(value = '', maxLength = 56) {
  const trimmed = String(value || '').trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength).trimEnd()}…`;
}
